"use client";

import { useState, type FormEvent } from "react";
import { CalendarDays, CheckCircle2, Clock3, Search, SearchCheck, XCircle } from "lucide-react";
import { trackBooking, type TrackingLookupResult } from "@/app/actions";
import type { BookingStatus } from "@/lib/types";

const statusLabels: Record<BookingStatus, string> = {
  pending: "Pending review",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

const statusStyles: Record<BookingStatus, string> = {
  pending: "bg-amber-50 text-amber-800",
  in_progress: "bg-indigo-50 text-indigo-800",
  completed: "bg-emerald-50 text-emerald-800",
  cancelled: "bg-slate-100 text-slate-600",
};

const submittedFormatter = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Karachi",
});

function formatSubmittedAt(value: string) {
  return submittedFormatter.format(new Date(value));
}

function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${statusStyles[status]}`}>
      {status === "completed" ? <CheckCircle2 size={14} /> : status === "cancelled" ? <XCircle size={14} /> : <Clock3 size={14} />}
      {statusLabels[status]}
    </span>
  );
}

export function TrackForm() {
  const [result, setResult] = useState<Exclude<TrackingLookupResult, { error: string }> | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(null);
    setError("");
    const formData = new FormData(event.currentTarget);
    const bookingId = String(formData.get("bookingId") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    if (!bookingId && !email) {
      setError("Enter either your booking ID or email address to find your request.");
      return;
    }

    setPending(true);
    try {
      const lookup = await trackBooking({ bookingId, email });
      if ("error" in lookup) setError(lookup.error);
      else setResult(lookup);
    } catch {
      setError("We couldn't look up your request right now. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={`mx-auto flex w-full flex-col gap-5 transition-[max-width] duration-500 ease-in-out lg:flex-row lg:items-start ${result ? "max-w-6xl" : "max-w-xl"}`}>
      <div className={`w-full space-y-5 transition-[width] duration-500 ease-in-out ${result ? "lg:w-1/2" : ""}`}>
        <header className="text-left transition-all duration-500 ease-in-out">
          <div className="flex items-center justify-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-indigo-100 text-indigo-700"><SearchCheck size={24} /></span>
            <div className="text-left">
              <p className="text-xs font-extrabold uppercase tracking-[.16em] text-indigo-700">Your request, at a glance</p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">Track a request</h1>
            </div>
          </div>
          <p className="mt-3 text-base leading-7 text-slate-600">Use your booking ID to see request details, or your email address to see the status of all matching requests.</p>
        </header>
        <form onSubmit={submit} className="rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm sm:p-6">
          <label className="block text-sm font-bold text-slate-800">Booking ID
            <input name="bookingId" autoComplete="off" className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-normal outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" placeholder="Enter your booking reference" />
          </label>
          <label className="mt-4 block text-sm font-bold text-slate-800">Email address
            <input name="email" type="email" autoComplete="email" className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-normal outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" placeholder="Enter the email used for the request" />
          </label>
          <p className="mt-2 text-xs leading-5 text-slate-500">Enter either your booking ID or email address; you only need one. If both are filled in, the booking ID is used.</p>
          <button disabled={pending} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 text-sm font-bold text-white transition hover:bg-indigo-800 disabled:opacity-60">
            <Search size={16} /> {pending ? "Looking up requests…" : "Find my request"}
          </button>
          {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        </form>
      </div>

      {result && (
        <section aria-live="polite" className="w-full space-y-4 animate-in fade-in slide-in-from-right-4 duration-500 lg:w-1/2">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {result.mode === "email" ? "Matching requests" : "Request status"}
            </p>
            <h2 className="mt-2 text-xl font-extrabold text-slate-950">
              {result.mode === "email"
                ? `${result.bookings.length} ${result.bookings.length === 1 ? "request" : "requests"} found`
                : result.bookings[0].services?.title ?? "Student service"}
            </h2>
          </div>

          {result.mode === "email" ? (
            result.bookings.map((booking) => (
              <article key={booking.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Service</p>
                    <h3 className="mt-1 font-bold text-slate-900">{booking.services?.title ?? "Student service"}</h3>
                  </div>
                  <StatusBadge status={booking.status} />
                </div>
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="text-xs font-semibold text-slate-500">Submitted</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800"><CalendarDays size={14} /> {formatSubmittedAt(booking.created_at)}</p>
                </div>
              </article>
            ))
          ) : (
            result.bookings.map((booking) => (
              <article key={booking.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Service</p>
                    <h3 className="mt-1 text-xl font-extrabold text-slate-950">{booking.services?.title ?? "Student service"}</h3>
                  </div>
                  <StatusBadge status={booking.status} />
                </div>
                <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                  <div><p className="text-xs font-semibold text-slate-500">Submitted</p><p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800"><CalendarDays size={14} /> {formatSubmittedAt(booking.created_at)}</p></div>
                  <div><p className="text-xs font-semibold text-slate-500">Budget</p><p className="mt-1 text-sm font-semibold text-slate-800">{booking.services?.currency ?? "PKR"} {Number(booking.student_budget).toLocaleString("en-PK")}</p></div>
                </div>
                <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">{booking.project_details}</p>
              </article>
            ))
          )}
        </section>
      )}
    </div>
  );
}
