import nodemailer, { type Transporter } from "nodemailer";
import type { Booking, Service } from "@/lib/types";

type EmailMessage = {
  to: string;
  subject: string;
  html: string;
};

let transporter: Transporter | undefined;

export function areEmailsEnabled() {
  const environment = process.env.NODE_ENV?.trim().toLowerCase();
  return ["prod", "production"].includes(environment ?? "");
}

function getTransporter(user: string, password: string) {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user,
        pass: password,
      },
    });
  }
  return transporter;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

async function sendEmails(messages: EmailMessage[]) {
  if (!areEmailsEnabled()) return false;

  const user = process.env.GMAIL_USER?.trim();
  const password = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!user || !password) {
    throw new Error("GMAIL_USER and GMAIL_APP_PASSWORD must be configured.");
  }

  const mailer = getTransporter(user, password);
  const from = `Campusly Student Services Hub <${user}>`;
  const results = await Promise.allSettled(
    messages.map((message) => mailer.sendMail({ from, ...message })),
  );
  const failures = results.flatMap((result, index) =>
    result.status === "rejected"
      ? [`${messages[index].to}: ${getErrorMessage(result.reason)}`]
      : [],
  );
  if (failures.length) {
    throw new Error(`Gmail SMTP delivery failed: ${failures.join("; ")}`);
  }
  return true;
}

function emailShell(title: string, content: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4f6fb;padding:32px 16px;font-family:Arial,sans-serif;color:#172033"><div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e8ebf2;border-radius:20px;overflow:hidden"><div style="padding:28px 32px;background:#312e81;color:white"><div style="font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.8">Campusly Student Services Hub</div><h1 style="font-size:24px;margin:14px 0 0">${title}</h1></div><div style="padding:32px">${content}<p style="font-size:14px;line-height:1.6;color:#667085;margin:28px 0 0">Questions? Reply to this email and our student services team will be happy to help.</p></div></div></body></html>`;
}

function detail(label: string, value: string) {
  return `<tr><td style="padding:10px 0;color:#667085;vertical-align:top">${label}</td><td style="padding:10px 0;color:#172033;font-weight:600">${value}</td></tr>`;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export async function sendNewBookingEmails(
  booking: Booking,
  service: Service,
  fileLink: string | null,
) {
  if (!areEmailsEnabled()) return false;

  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) throw new Error("ADMIN_EMAIL is not configured.");

  const name = escapeHtml(booking.student_name);
  const email = escapeHtml(booking.student_email);
  const phone = escapeHtml(booking.student_phone);
  const university = escapeHtml(booking.university_or_department);
  const details = escapeHtml(booking.project_details).replace(/\n/g, "<br>");
  const budget = `${escapeHtml(service.currency)} ${Number(booking.student_budget).toLocaleString("en-PK")}`;
  const serviceName = escapeHtml(service.title);
  const attachment = fileLink
    ? `<p><a href="${escapeHtml(fileLink)}" style="color:#4338ca">Open uploaded document</a></p>`
    : "";
  const referenceLink = booking.reference_link
    ? `<p><strong>Reference link:</strong> <a href="${escapeHtml(booking.reference_link)}" style="color:#4338ca">${escapeHtml(booking.reference_link)}</a></p>`
    : "";
  const rows = [
    detail("Student", name),
    detail("Email", email),
    detail("Phone", phone),
    detail("University / department", university),
    detail("Stated budget", budget),
  ].join("");

  return sendEmails([
    {
      to: adminEmail,
      subject: `New booking: ${booking.student_name} — ${service.title}`,
      html: emailShell(
        "A new booking just arrived",
        `<p style="line-height:1.6">A student submitted a request for <strong>${serviceName}</strong>.</p><table style="width:100%;border-collapse:collapse">${rows}</table>${referenceLink}<h2 style="font-size:16px;margin:24px 0 8px">Details</h2><p style="line-height:1.7">${details}</p>${attachment}`,
      ),
    },
    {
      to: booking.student_email,
      subject: `We received your ${service.title} request`,
      html: emailShell(
        "We have your request",
        `<p style="line-height:1.7">Hi ${name}, thanks for booking <strong>${serviceName}</strong>. Your request is safely with our team, and we will reach out shortly to confirm the details.</p><table style="width:100%;border-collapse:collapse">${detail("Service", serviceName)}${detail("Your budget", budget)}${detail("University / department", university)}</table>${referenceLink}<p style="margin-top:24px"><strong>Your request:</strong><br>${details}</p>`,
      ),
    },
  ]);
}

export async function sendCompletedEmail(booking: Booking, serviceTitle: string) {
  return sendEmails([
    {
      to: booking.student_email,
      subject: `Your ${serviceTitle} request is complete`,
      html: emailShell(
        "Your service is complete",
        `<p style="line-height:1.7">Hi ${escapeHtml(booking.student_name)}, your <strong>${escapeHtml(serviceTitle)}</strong> request is complete. Thank you for trusting us with your work!</p><p style="line-height:1.7">Please reply to this email if you have any questions or need help with next steps.</p>`,
      ),
    },
  ]);
}

export async function sendCancelledEmail(booking: Booking, serviceTitle: string) {
  return sendEmails([
    {
      to: booking.student_email,
      subject: `Your ${serviceTitle} request was cancelled`,
      html: emailShell(
        "Your request was cancelled",
        `<p style="line-height:1.7">Hi ${escapeHtml(booking.student_name)}, your <strong>${escapeHtml(serviceTitle)}</strong> request has been cancelled.</p><p style="line-height:1.7">If you have questions or believe this was a mistake, reply to this email and our team will be happy to help.</p>`,
      ),
    },
  ]);
}

export async function sendTeamMemberWelcomeEmail(teamMemberEmail: string) {
  if (!areEmailsEnabled()) return false;

  const appUrl = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (!appUrl) throw new Error("APP_URL is not configured.");

  return sendEmails([
    {
      to: teamMemberEmail,
      subject: "Your Campusly Student Services Hub account is ready",
      html: emailShell(
        "Welcome to the team",
        `<p style="line-height:1.7">Your team account is ready. Sign in with the email address this message was sent to and the password provided separately by your administrator.</p><p style="line-height:1.7">For security, your password is not included in this email. Your account can view and manage requests assigned to you.</p><p style="margin-top:24px"><a href="${escapeHtml(`${appUrl}/admin/login`)}" style="color:#4338ca;font-weight:700">Sign in to Campusly Student Services Hub</a></p>`,
      ),
    },
  ]);
}

export async function sendRequestAssignedEmail(
  booking: Pick<Booking, "id" | "student_name" | "student_email" | "student_phone" | "project_details" | "reference_link">,
  serviceTitle: string,
  teamMemberEmail: string,
) {
  if (!areEmailsEnabled()) return false;

  const appUrl = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (!appUrl) throw new Error("APP_URL is not configured.");

  return sendEmails([
    {
      to: teamMemberEmail,
      subject: `Request assigned: ${serviceTitle}`,
      html: emailShell(
        "A request was assigned to you",
        `<p style="line-height:1.7">A student service request has been assigned to you.</p><table style="width:100%;border-collapse:collapse">${detail("Request ID", escapeHtml(booking.id))}${detail("Service", escapeHtml(serviceTitle))}${detail("Student", escapeHtml(booking.student_name))}${detail("Student email", escapeHtml(booking.student_email))}${detail("Phone", escapeHtml(booking.student_phone))}</table>${booking.reference_link ? `<p><strong>Reference link:</strong> <a href="${escapeHtml(booking.reference_link)}" style="color:#4338ca">${escapeHtml(booking.reference_link)}</a></p>` : ""}<h2 style="font-size:16px;margin:24px 0 8px">Details</h2><p style="line-height:1.7">${escapeHtml(booking.project_details).replace(/\n/g, "<br>")}</p><p style="margin-top:24px"><a href="${escapeHtml(`${appUrl}/admin/requests/${booking.id}`)}" style="color:#4338ca;font-weight:700">Open this request</a></p>`,
      ),
    },
  ]);
}
