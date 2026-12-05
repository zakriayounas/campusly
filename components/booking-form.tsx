"use client";

import { useRef, useState, type FormEvent, type DragEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  FileText,
  LoaderCircle,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { createBooking } from "@/app/actions";
import { formatPriceRange } from "@/lib/services";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import type { Service } from "@/lib/types";

const fieldClass = "mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100";

export function BookingForm({ service }: { service: Service }) {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState<Awaited<ReturnType<typeof createBooking>>["booking"]>();
  const [emailWarning, setEmailWarning] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);
  const router = useRouter();

  function chooseFile(candidate?: File) {
    if (!candidate) return;
    const extension = candidate.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "doc", "docx"].includes(extension ?? "")) {
      toast.error("Choose a PDF, DOC, or DOCX file.");
      return;
    }
    if (candidate.size > 25 * 1024 * 1024) {
      toast.error("Your file must be 25 MB or smaller.");
      return;
    }
    setFile(candidate);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  }

  async function copyReference(reference: string) {
    try {
      await navigator.clipboard.writeText(reference);
      toast.success("Booking reference copied.");
    } catch {
      toast.error("Could not copy. Select and copy the reference manually.");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (service.requires_file_upload && !file) {
      toast.error("Please upload your thesis document.");
      return;
    }
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    let filePath: string | null = null;
    try {
      if (file) {
        const extension = file.name.split(".").pop()!.toLowerCase();
        filePath = `${service.id}/${crypto.randomUUID()}.${extension}`;
        const supabase = getSupabaseBrowser();
        const { error } = await supabase.storage
          .from("service-uploads")
          .upload(filePath, file, { contentType: file.type, upsert: false });
        if (error) throw new Error(`Upload failed: ${error.message}`);
      }

      const result = await createBooking({
        service_slug: service.slug,
        student_name: String(formData.get("student_name") ?? ""),
        student_email: String(formData.get("student_email") ?? ""),
        student_phone: String(formData.get("student_phone") ?? ""),
        university_or_department: String(formData.get("university_or_department") ?? ""),
        project_details: String(formData.get("project_details") ?? ""),
        reference_link: String(formData.get("reference_link") ?? ""),
        student_budget: Number(formData.get("student_budget")),
        file_url: filePath,
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setBooking(result.booking);
      setEmailWarning(result.emailWarning);
      if (result.emailWarning) toast.warning("Your request is saved, but we couldn't send the confirmation email.");
      else toast.success("Your request is on its way!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (booking) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <div className="mx-auto max-w-lg text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 size={32} /></span>
          <p className="mt-6 text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">Request received</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950">You’re one step closer.</h2>
          <p className="mt-4 leading-7 text-slate-600">Thanks, {booking.student_name}. Our team has your request for <strong>{service.title}</strong> and will be in touch shortly.</p>
          <div className="mt-7 rounded-2xl bg-slate-50 p-5 text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Your booking reference</p>
            <div className="mt-2 flex items-center gap-2">
              <p className="min-w-0 flex-1 break-all font-mono text-sm font-bold text-indigo-800">{booking.id}</p>
              <button type="button" onClick={() => void copyReference(booking.id)} className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700" aria-label="Copy booking reference" title="Copy booking reference">
                <Copy size={16} />
              </button>
            </div>
            <p className="mt-4 text-xs leading-5 text-slate-500">Save this ID and your email address to check your request status later.</p>
          </div>
          {emailWarning && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-left text-sm text-amber-900">Your request was saved, but we could not send the confirmation email. Keep your booking ID for tracking.</p>}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href="/track" className="inline-flex h-12 items-center justify-center rounded-xl bg-indigo-700 px-5 text-sm font-bold text-white hover:bg-indigo-800">Track this request</Link>
            <button type="button" onClick={() => router.push("/")} className="h-12 rounded-xl border border-slate-200 px-5 text-sm font-bold text-slate-700 hover:bg-slate-50">Back to services</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_12px_42px_-30px_rgba(15,23,42,.35)] sm:p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-bold text-slate-800">Full name
          <input className={fieldClass} name="student_name" autoComplete="name" placeholder="Your name" required maxLength={120} />
        </label>
        <label className="text-sm font-bold text-slate-800">Email address
          <input className={fieldClass} name="student_email" type="email" autoComplete="email" placeholder="you@university.edu" required maxLength={254} />
        </label>
        <label className="text-sm font-bold text-slate-800">Phone / WhatsApp
          <input className={fieldClass} name="student_phone" type="tel" autoComplete="tel" placeholder="+92 300 1234567" required maxLength={40} />
        </label>
        <label className="text-sm font-bold text-slate-800">University / department
          <input className={fieldClass} name="university_or_department" placeholder="e.g. NUST, Computer Science" required maxLength={180} />
        </label>
        <label className="text-sm font-bold text-slate-800 sm:col-span-2">Your budget
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">{service.currency}</span>
            <input className={`${fieldClass} pl-14`} name="student_budget" type="number" min="1" step="1" placeholder="Enter your budget" required />
          </div>
          <span className="mt-2 block text-xs font-medium text-slate-500">Typical range: {formatPriceRange(service)}. We’ll confirm a final quote with you.</span>
        </label>
        <label className="text-sm font-bold text-slate-800 sm:col-span-2">Details
          <textarea className="mt-2 min-h-36 w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-[15px] leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" name="project_details" placeholder={service.requires_file_upload ? "Number of copies, binding style, paper preferences, deadline…" : "What are you building? Share your requirements, features, preferred timeline…"} required maxLength={5000} />
        </label>
        <label className="text-sm font-bold text-slate-800 sm:col-span-2">Reference link (optional)
          <input className={fieldClass} name="reference_link" type="url" placeholder="https://example.com/your-reference" maxLength={2048} />
          <span className="mt-2 block text-xs font-medium text-slate-500">Share a project, design, or reference-material link. Include https:// or http://.</span>
        </label>
        {service.requires_file_upload && (
          <div className="sm:col-span-2">
            <span className="text-sm font-bold text-slate-800">Thesis document <span className="text-rose-600">*</span></span>
            <div
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => fileInput.current?.click()}
              className={`mt-2 cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${dragging ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-slate-50/70 hover:border-indigo-300 hover:bg-indigo-50/40"}`}
            >
              <input ref={fileInput} className="sr-only" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => chooseFile(event.target.files?.[0])} />
              {file ? (
                <div className="flex items-center justify-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-indigo-100 text-indigo-700"><FileText size={19} /></span>
                  <span className="max-w-[220px] truncate text-sm font-bold text-slate-800">{file.name}<span className="mt-1 block text-xs font-normal text-slate-500">{(file.size / 1024 / 1024).toFixed(1)} MB</span></span>
                  <button type="button" onClick={(event) => { event.stopPropagation(); setFile(null); if (fileInput.current) fileInput.current.value = ""; }} className="grid size-8 place-items-center rounded-full text-slate-500 hover:bg-white hover:text-rose-600" aria-label="Remove file"><X size={17} /></button>
                </div>
              ) : (
                <>
                  <span className="mx-auto grid size-11 place-items-center rounded-xl bg-white text-indigo-700 shadow-sm"><UploadCloud size={21} /></span>
                  <p className="mt-3 text-sm font-bold text-slate-800">Drop your document here, or browse</p>
                  <p className="mt-1.5 text-xs text-slate-500">PDF, DOC, or DOCX · up to 25 MB</p>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="mt-5 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50"><ArrowLeft size={16} /> Back to services</Link>
        <button disabled={submitting} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-7 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60">
          {submitting && <LoaderCircle size={17} className="animate-spin" />} {submitting ? "Sending request…" : "Send booking request"}
        </button>
      </div>
    </form>
  );
}
