"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  areEmailsEnabled,
  sendCancelledEmail,
  sendCompletedEmail,
  sendNewBookingEmails,
  sendRequestAssignedEmail,
  sendTeamMemberWelcomeEmail,
} from "@/lib/email";
import { getServiceBySlug } from "@/lib/services";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import type {
  Booking,
  BookingRequest,
  BookingStatus,
  BookingTrackingSummary,
  AdminRole,
  Service,
} from "@/lib/types";

export type ActionState = { error?: string; success?: string; warning?: string };

function configuredAdminEmails() {
  const emails = process.env.ADMIN_EMAIL
    ?.split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  if (!emails?.length) throw new Error("ADMIN_EMAIL is not configured.");
  return [...new Set(emails)];
}

export async function requireAdmin(): Promise<{ id: string; email: string; role: AdminRole } | null> {
  const supabase = await getSupabaseServer();
  if (!supabase) return null;

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user?.email) return null;
  const email = user.email.toLowerCase();
  if (configuredAdminEmails().includes(email)) {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) return null;
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("users")
      .select("role,is_active")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) throw new Error(`Could not verify administrator access: ${profileError.message}`);
    if (profile?.role !== "admin" || !profile.is_active) {
      const { error: saveError } = await supabaseAdmin.from("users").upsert(
        { id: user.id, email, role: "admin", is_active: true },
        { onConflict: "id" },
      );
      if (saveError) throw new Error(`Could not save administrator profile: ${saveError.message}`);
    }
    return { id: user.id, email, role: "admin" };
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;
  const { data: profile, error: profileError } = await supabaseAdmin
    .from("users")
    .select("role,is_active")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Could not verify team member access: ${profileError.message}`);
  if (profile?.role !== "team_member" || !profile.is_active) return null;
  return { id: user.id, email, role: "team_member" };
}

export async function signIn(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const requestedNext = String(formData.get("next") ?? "");
  const redirectTo = /^\/admin\/requests\/[0-9a-f-]{36}$/i.test(requestedNext)
    ? requestedNext
    : "/admin";
  const supabase = await getSupabaseServer();
  if (!supabase) return { error: "Supabase is not configured yet." };
  if (!email || !password) return { error: "Enter your email and password." };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error("Supabase sign-in failed:", { code: error.code, status: error.status });
    if (error.code === "email_not_confirmed") {
      return { error: "This account needs email confirmation in Supabase Auth. Ask an administrator to confirm it." };
    }
    return { error: `Sign in failed (${error.code ?? `HTTP ${error.status}`}). Check the email and password, and confirm the account exists in this Supabase project.` };
  }
  if (!(await requireAdmin())) {
    await supabase.auth.signOut();
    return { error: "This account is not authorized for the admin dashboard." };
  }
  redirect(redirectTo);
}

export async function signOut() {
  const supabase = await getSupabaseServer();
  if (supabase) await supabase.auth.signOut();
  redirect("/admin/login");
}

async function requireAdministrator() {
  const actor = await requireAdmin();
  return actor?.role === "admin" ? actor : null;
}

export async function createBooking(input: Omit<BookingRequest, "service_id"> & { service_slug: string }): Promise<{
  booking?: Booking;
  emailWarning?: string;
  error?: string;
}> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { error: "Booking is temporarily unavailable. Please try again later." };

  const service = await getServiceBySlug(input.service_slug);
  if (!service) return { error: "This service is not available for booking." };

  const requiredText = [
    input.student_name,
    input.student_email,
    input.student_phone,
    input.university_or_department,
    input.project_details,
  ];
  if (requiredText.some((value) => typeof value !== "string" || !value.trim())) {
    return { error: "Please complete all required fields." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.student_email)) {
    return { error: "Enter a valid email address." };
  }
  if (!Number.isFinite(Number(input.student_budget)) || Number(input.student_budget) <= 0) {
    return { error: "Enter a valid budget greater than zero." };
  }
  if (input.project_details.length > 5000) {
    return { error: "Please keep project details under 5,000 characters." };
  }
  const rawReferenceLink = input.reference_link;
  if (rawReferenceLink !== null && typeof rawReferenceLink !== "string") {
    return { error: "Enter a valid reference link." };
  }
  const referenceLink = typeof rawReferenceLink === "string" ? rawReferenceLink.trim() || null : null;
  if (referenceLink) {
    if (referenceLink.length > 2048) return { error: "Reference links must be 2,048 characters or fewer." };
    try {
      const url = new URL(referenceLink);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return { error: "Reference links must start with http:// or https://." };
      }
    } catch {
      return { error: "Enter a valid reference link starting with http:// or https://." };
    }
  }

  const filePath = input.file_url?.trim() || null;
  if (service.requires_file_upload && !filePath) {
    return { error: "Please upload your thesis document before submitting." };
  }
  if (filePath) {
    const extension = filePath.split(".").pop()?.toLowerCase();
    const expectedPrefix = `${service.id}/`;
    if (
      !filePath.startsWith(expectedPrefix)
      || !/^[0-9a-f-]{36}\.(pdf|doc|docx)$/i.test(filePath.slice(expectedPrefix.length))
      || !["pdf", "doc", "docx"].includes(extension ?? "")
    ) {
      return { error: "The uploaded file reference is invalid. Please upload the file again." };
    }

    const filename = filePath.slice(expectedPrefix.length);
    const { data: files, error: storageError } = await supabase.storage
      .from("service-uploads")
      .list(service.id, { search: filename, limit: 1 });
    if (storageError || !files?.some((file) => file.name === filename)) {
      return { error: "We could not verify your uploaded document. Please upload it again." };
    }
  }

  const { data, error } = await supabase
    .from("bookings")
    .insert({
      service_id: service.id,
      student_name: input.student_name.trim(),
      student_email: input.student_email.trim().toLowerCase(),
      student_phone: input.student_phone.trim(),
      university_or_department: input.university_or_department.trim(),
      project_details: input.project_details.trim(),
      reference_link: referenceLink,
      student_budget: Number(input.student_budget),
      file_url: filePath,
    })
    .select("*")
    .single();

  if (error) return { error: `Could not save your request: ${error.message}` };

  let emailWarning: string | undefined;
  if (areEmailsEnabled()) {
    try {
      let signedLink: string | null = null;
      if (filePath) {
        const { data: signedFile, error: signedError } = await supabase.storage
          .from("service-uploads")
          .createSignedUrl(filePath, 60 * 60 * 24 * 7);
        if (signedError) throw new Error(signedError.message);
        signedLink = signedFile.signedUrl;
      }
      await sendNewBookingEmails(data as Booking, service, signedLink);
    } catch (error) {
      emailWarning = error instanceof Error ? error.message : "Email delivery failed.";
      console.error("Booking email notification failed:", emailWarning);
    }
  }

  revalidatePath("/admin");
  return { booking: data as Booking, emailWarning };
}

export type TrackingLookupResult =
  | { mode: "booking_id"; bookings: Booking[] }
  | { mode: "email"; bookings: BookingTrackingSummary[] }
  | { error: string };

export async function trackBooking(input: { bookingId: string; email: string }): Promise<TrackingLookupResult> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { error: "Request tracking is not available right now." };
  const bookingId = input.bookingId.trim();
  const email = input.email.trim();

  if (!bookingId && !email) {
    return { error: "Enter either your booking ID or email address to find your request." };
  }

  if (bookingId) {
    if (!/^[0-9a-f-]{36}$/i.test(bookingId)) {
      return { error: "Enter a valid booking ID." };
    }

    const { data, error } = await supabase
      .from("bookings")
      .select("id,service_id,student_name,student_email,student_phone,university_or_department,project_details,reference_link,student_budget,file_url,status,created_at,services(title,min_price,max_price,currency)")
      .eq("id", bookingId)
      .maybeSingle();

    if (error) return { error: "We couldn't look up your request right now." };
    if (!data) return { error: "No request matched that booking ID." };
    return { mode: "booking_id", bookings: [data as unknown as Booking] };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }

  const { data, error } = await supabase
    .from("bookings")
    .select("id,status,created_at,services(title)")
    .eq("student_email", email.toLowerCase())
    .order("created_at", { ascending: false });

  if (error) return { error: "We couldn't look up your requests right now." };
  if (!data?.length) return { error: "No requests matched that email address." };
  return { mode: "email", bookings: data as unknown as BookingTrackingSummary[] };
}

export async function updateBookingStatus(
  bookingId: string,
  status: BookingStatus,
): Promise<ActionState> {
  const actor = await requireAdmin();
  if (!actor) return { error: "You must be signed in to manage requests." };
  if (!/^[0-9a-f-]{36}$/i.test(bookingId)) return { error: "Invalid booking." };
  if (!["pending", "in_progress", "completed", "cancelled"].includes(status)) {
    return { error: "Invalid booking status." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return { error: "Supabase is not configured." };
  const { data: currentBooking, error: lookupError } = await supabase
    .from("bookings")
    .select("status,assigned_to")
    .eq("id", bookingId)
    .maybeSingle();
  if (lookupError || !currentBooking) return { error: "Booking not found." };
  if (actor.role === "team_member" && currentBooking.assigned_to !== actor.id) {
    return { error: "You can only manage requests assigned to you." };
  }
  if (currentBooking.status === status) return { success: "Booking status is unchanged." };

  let bookingUpdate = supabase
    .from("bookings")
    .update({ status })
    .eq("id", bookingId);
  if (actor.role === "team_member") {
    bookingUpdate = bookingUpdate.eq("assigned_to", actor.id);
  }
  const { data: booking, error } = await bookingUpdate
    .select("*, services(title)")
    .maybeSingle();
  if (error) return { error: `Could not update booking: ${error.message}` };
  if (!booking) return { error: "This request is no longer assigned to you." };

  let success = "Booking status updated.";
  if (status === "completed") {
    try {
      const emailSent = await sendCompletedEmail(booking as Booking, booking.services?.title ?? "student service");
      success = emailSent ? "Booking completed and the student has been emailed." : "Booking completed.";
    } catch (emailError) {
      const message = emailError instanceof Error ? emailError.message : "Email delivery failed.";
      console.error("Completion email notification failed:", message);
      success = `Booking completed, but the email could not be sent: ${message}`;
    }
  } else if (status === "cancelled") {
    try {
      const emailSent = await sendCancelledEmail(booking as Booking, booking.services?.title ?? "student service");
      success = emailSent ? "Booking cancelled and the student has been emailed." : "Booking cancelled.";
    } catch (emailError) {
      const message = emailError instanceof Error ? emailError.message : "Email delivery failed.";
      console.error("Cancellation email notification failed:", message);
      success = `Booking cancelled, but the email could not be sent: ${message}`;
    }
  }
  revalidatePath("/admin");
  return { success };
}

export async function createTeamMember(emailInput: string, password: string): Promise<ActionState> {
  const admin = await requireAdministrator();
  if (!admin) return { error: "Only an administrator can add team members." };
  if (typeof emailInput !== "string" || typeof password !== "string") {
    return { error: "Enter a valid email address and password." };
  }

  const email = emailInput.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }
  if (configuredAdminEmails().includes(email)) {
    return { error: "The administrator account cannot be added as a team member." };
  }
  if (password.length < 8) return { error: "Use a password with at least 8 characters." };
  if (password.length > 128) return { error: "Password must be 128 characters or fewer." };

  const supabase = getSupabaseAdmin();
  if (!supabase) return { error: "Supabase is not configured." };
  const { data, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (authError || !data.user) {
    return { error: `Could not create team member: ${authError?.message ?? "No user was returned."}` };
  }

  const { error: profileError } = await supabase.from("users").insert({
    id: data.user.id,
    email,
    role: "team_member",
  });
  if (profileError) {
    const { error: rollbackError } = await supabase.auth.admin.deleteUser(data.user.id);
    if (rollbackError) {
      console.error("Could not roll back team member Auth user:", rollbackError.message);
      return { error: `Could not save the team member profile: ${profileError.message}. Contact support to clean up the new login.` };
    }
    return { error: `Could not save the team member profile: ${profileError.message}. The new login was removed.` };
  }

  revalidatePath("/admin");
  try {
    const emailSent = await sendTeamMemberWelcomeEmail(email);
    return {
      success: emailSent ? "Team member added and welcome email sent." : "Team member added.",
    };
  } catch (emailError) {
    const message = emailError instanceof Error ? emailError.message : "Email delivery failed.";
    console.error("Team member welcome email failed:", message);
    return {
      success: "Team member added.",
      warning: `The account was created, but the welcome email could not be sent: ${message}`,
    };
  }
}

export async function updateTeamMember(
  teamMemberId: string,
  input: { email: string; password: string; is_active: boolean },
): Promise<ActionState> {
  const admin = await requireAdministrator();
  if (!admin) return { error: "Only an administrator can edit team members." };
  if (!/^[0-9a-f-]{36}$/i.test(teamMemberId)) return { error: "Invalid team member." };
  if (
    !input
    || typeof input.email !== "string"
    || typeof input.password !== "string"
    || typeof input.is_active !== "boolean"
  ) {
    return { error: "Enter valid team member details." };
  }
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (configuredAdminEmails().includes(email)) {
    return { error: "An administrator account cannot be changed into a team member." };
  }
  if (input.password && input.password.length < 8) {
    return { error: "Use a password with at least 8 characters." };
  }
  if (input.password.length > 128) return { error: "Password must be 128 characters or fewer." };

  const supabase = getSupabaseAdmin();
  if (!supabase) return { error: "Supabase is not configured." };
  const { data: member, error: memberError } = await supabase
    .from("users")
    .select("email,is_active")
    .eq("id", teamMemberId)
    .eq("role", "team_member")
    .maybeSingle();
  if (memberError || !member) return { error: "Team member not found." };

  if (email !== member.email) {
    const { data: emailOwner, error: emailLookupError } = await supabase
      .from("users")
      .select("id")
      .eq("email", email)
      .neq("id", teamMemberId)
      .maybeSingle();
    if (emailLookupError) return { error: `Could not verify email address: ${emailLookupError.message}` };
    if (emailOwner) return { error: "That email address is already used by another account." };
  }

  const { error: profileUpdateError } = await supabase
    .from("users")
    .update({ email, is_active: input.is_active })
    .eq("id", teamMemberId)
    .eq("role", "team_member");
  if (profileUpdateError) return { error: `Could not update team member: ${profileUpdateError.message}` };

  const authChanges: { email?: string; email_confirm?: boolean; password?: string } = {};
  if (email !== member.email) {
    authChanges.email = email;
    authChanges.email_confirm = true;
  }
  if (input.password) {
    authChanges.password = input.password;
    authChanges.email_confirm = true;
  }
  if (Object.keys(authChanges).length) {
    const { error: authUpdateError } = await supabase.auth.admin.updateUserById(teamMemberId, authChanges);
    if (authUpdateError) {
      const { error: rollbackError } = await supabase
        .from("users")
        .update({ email: member.email, is_active: member.is_active })
        .eq("id", teamMemberId);
      if (rollbackError) {
        console.error("Could not roll back team member profile:", rollbackError.message);
        return { error: `Could not update the Supabase Auth account: ${authUpdateError.message}. The profile rollback also failed.` };
      }
      return { error: `Could not update the Supabase Auth account: ${authUpdateError.message}. Profile changes were reverted.` };
    }
  }

  revalidatePath("/admin");
  return { success: "Team member updated." };
}

export async function assignBooking(
  bookingId: string,
  assigneeId: string | null,
): Promise<ActionState> {
  const admin = await requireAdministrator();
  if (!admin) return { error: "Only an administrator can assign requests." };
  if (!/^[0-9a-f-]{36}$/i.test(bookingId)) return { error: "Invalid booking." };
  if (assigneeId !== null && !/^[0-9a-f-]{36}$/i.test(assigneeId)) {
    return { error: "Invalid assignee." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return { error: "Supabase is not configured." };

  const { data: booking, error: bookingError } = await supabase
    .from("bookings")
    .select("id,assigned_to,student_name,student_email,student_phone,project_details,reference_link,services(title)")
    .eq("id", bookingId)
    .maybeSingle();
  if (bookingError || !booking) return { error: "Booking not found." };
  if (booking.assigned_to === assigneeId) {
    return { success: "This request is already assigned to that assignee." };
  }

  let assignee: { email: string; role: string } | null = null;
  if (assigneeId) {
    const { data, error } = await supabase
      .from("users")
      .select("email,role")
      .eq("id", assigneeId)
      .in("role", ["admin", "team_member"])
      .eq("is_active", true)
      .maybeSingle();
    if (error || !data) return { error: "That assignee is not available." };
    assignee = data;
  }

  const { error: updateError } = await supabase
    .from("bookings")
    .update({ assigned_to: assigneeId })
    .eq("id", bookingId);
  if (updateError) return { error: `Could not assign request: ${updateError.message}` };

  revalidatePath("/admin");
  if (!assignee) return { success: "Request unassigned." };

  try {
    const emailSent = await sendRequestAssignedEmail(
      booking,
      booking.services?.[0]?.title ?? "student service",
      assignee.email,
    );
    return {
      success: emailSent ? "Request assigned and assignee notified." : "Request assigned.",
    };
  } catch (emailError) {
    const message = emailError instanceof Error ? emailError.message : "Email delivery failed.";
    console.error("Team member assignment email failed:", message);
    return {
      success: "Request assigned.",
      warning: `The assignment email could not be sent: ${message}`,
    };
  }
}

export async function saveService(
  serviceId: string | null,
  input: Omit<Service, "id" | "created_at">,
): Promise<ActionState> {
  const admin = await requireAdministrator();
  if (!admin) return { error: "Only an administrator can manage services." };
  const supabase = getSupabaseAdmin();
  if (!supabase) return { error: "Supabase is not configured." };

  const title = input.title.trim();
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!title || !input.description.trim() || !slug) return { error: "Title and description are required." };
  if (input.min_price < 0 || input.max_price < input.min_price) {
    return { error: "Enter a valid price range." };
  }
  const values = {
    title,
    slug,
    description: input.description.trim(),
    icon_name: input.icon_name || "sparkles",
    min_price: input.min_price,
    max_price: input.max_price,
    currency: "PKR",
    requires_file_upload: input.requires_file_upload,
    is_active: input.is_active,
  };
  const query = serviceId
    ? supabase.from("services").update(values).eq("id", serviceId)
    : supabase.from("services").insert(values);
  const { error } = await query;
  if (error) return { error: `Could not save service: ${error.message}` };

  revalidatePath("/");
  revalidatePath("/admin");
  return { success: "Service saved." };
}

export async function removeService(serviceId: string): Promise<ActionState> {
  const admin = await requireAdministrator();
  if (!admin) return { error: "Only an administrator can manage services." };
  if (!/^[0-9a-f-]{36}$/i.test(serviceId)) return { error: "Invalid service." };
  const supabase = getSupabaseAdmin();
  if (!supabase) return { error: "Supabase is not configured." };
  const { error } = await supabase.from("services").delete().eq("id", serviceId);
  if (error) return { error: `Could not delete service: ${error.message}` };
  revalidatePath("/");
  revalidatePath("/admin");
  return { success: "Service deleted." };
}

export async function getBookingFileUrl(bookingId: string): Promise<{ url?: string; error?: string }> {
  const actor = await requireAdmin();
  if (!actor) return { error: "You must be signed in to view request files." };
  const supabase = getSupabaseAdmin();
  if (!supabase) return { error: "Supabase is not configured." };
  const { data: booking, error } = await supabase
    .from("bookings")
    .select("file_url,assigned_to")
    .eq("id", bookingId)
    .maybeSingle();
  if (error || !booking?.file_url) return { error: "No uploaded document is available." };
  if (actor.role === "team_member" && booking.assigned_to !== actor.id) {
    return { error: "You can only access files for requests assigned to you." };
  }
  const { data, error: signedError } = await supabase.storage
    .from("service-uploads")
    .createSignedUrl(booking.file_url, 60 * 10);
  if (signedError) return { error: `Could not create download link: ${signedError.message}` };
  return { url: data.signedUrl };
}

