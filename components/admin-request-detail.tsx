"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowLeft,
  Copy,
  ExternalLink,
  GraduationCap,
  LoaderCircle,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";
import { assignBooking, getBookingFileUrl, signOut, updateBookingStatus } from "@/app/actions";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatPriceRange } from "@/lib/services";
import type { AdminRole, Assignee, Booking, BookingStatus } from "@/lib/types";

const unassignedValue = "Unassigned";

const statusClass: Record<BookingStatus, string> = {
  pending: "bg-amber-50 text-amber-800",
  in_progress: "bg-indigo-50 text-indigo-800",
  completed: "bg-emerald-50 text-emerald-800",
  cancelled: "bg-slate-100 text-slate-600",
};

const requestDateFormatter = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Karachi",
});

function isHttpLink(value: string | null) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function AdminRequestDetail({
  initialBooking,
  assignees,
  role,
}: {
  initialBooking: Booking;
  assignees: Assignee[];
  role: AdminRole;
}) {
  const [booking, setBooking] = useState(initialBooking);
  const [busyStatus, setBusyStatus] = useState(false);
  const [busyAssignment, setBusyAssignment] = useState(false);
  const [busyFile, setBusyFile] = useState(false);
  const router = useRouter();

  const selectableAssignees = assignees.filter(
    (assignee) => assignee.is_active || assignee.id === booking.assigned_to,
  );
  const selectedAssignee = selectableAssignees.find(
    (assignee) => assignee.id === booking.assigned_to,
  );
  const adminAssignees = selectableAssignees.filter((assignee) => assignee.role === "admin");
  const teamAssignees = selectableAssignees.filter((assignee) => assignee.role === "team_member");

  async function changeStatus(value: string | null) {
    if (!value || !["pending", "in_progress", "completed", "cancelled"].includes(value)) return;
    const status = value as BookingStatus;
    setBusyStatus(true);
    const result = await updateBookingStatus(booking.id, status);
    setBusyStatus(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(result.success);
    setBooking((current) => ({ ...current, status }));
    router.refresh();
  }

  async function changeAssignee(value: string | null) {
    const assigneeId = !value || value === unassignedValue ? null : value;
    setBusyAssignment(true);
    const result = await assignBooking(booking.id, assigneeId);
    setBusyAssignment(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    if (result.warning) toast.warning(result.warning);
    else toast.success(result.success);
    const assignee = assignees.find((option) => option.id === assigneeId);
    setBooking((current) => ({
      ...current,
      assigned_to: assigneeId,
      assignee: assignee ? { email: assignee.email, role: assignee.role } : null,
    }));
    router.refresh();
  }

  async function openFile() {
    setBusyFile(true);
    const result = await getBookingFileUrl(booking.id);
    setBusyFile(false);
    if (result.error) toast.error(result.error);
    else if (result.url) window.location.assign(result.url);
  }

  async function copyRequestId() {
    try {
      await navigator.clipboard.writeText(booking.id);
      toast.success("Request ID copied.");
    } catch {
      toast.error("Could not copy the request ID. Please copy it manually.");
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8fc]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[72px] max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link href="/admin" className="flex items-center gap-2.5 text-[17px] font-extrabold tracking-tight text-slate-900">
            <span className="grid size-10 place-items-center rounded-xl bg-indigo-700 text-white shadow-sm shadow-indigo-200">
              <GraduationCap size={22} strokeWidth={2.2} />
            </span>
            <span>campusly<span className="text-indigo-600">.</span></span>
          </Link>
          <form action={signOut}>
            <button className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
              <LogOut size={15} /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-indigo-700">
          <ArrowLeft size={16} /> Back to requests
        </Link>

        <section className="mt-5 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <header className="flex flex-col gap-5 border-b border-slate-100 bg-slate-50/80 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-7">
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-[.14em] text-indigo-700">Booking request</p>
              <h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight text-slate-950">{booking.student_name}</h1>
              <p className="mt-1 text-sm text-slate-500">{requestDateFormatter.format(new Date(booking.created_at))}</p>
            </div>
            <div className="flex min-w-0 items-center gap-2 sm:max-w-[19rem]">
              <div className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Request ID</p>
                <p className="truncate font-mono text-xs text-slate-700" title={booking.id}>{booking.id}</p>
              </div>
              <button type="button" onClick={() => void copyRequestId()} className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700" aria-label="Copy request ID" title="Copy request ID">
                <Copy size={15} />
              </button>
            </div>
          </header>

          <div className="space-y-6 p-5 sm:p-7">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Service</p>
                <p className="mt-1 truncate font-bold text-slate-900">{booking.services?.title ?? "Student service"}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${statusClass[booking.status]}`}>
                {booking.status.replace("_", " ")}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="min-w-0 rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs font-bold text-slate-500">Email</p>
                <a className="mt-1.5 block break-all text-sm font-semibold text-indigo-700 hover:underline" href={`mailto:${booking.student_email}`}>{booking.student_email}</a>
              </div>
              <div className="min-w-0 rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs font-bold text-slate-500">Phone / WhatsApp</p>
                <a className="mt-1.5 block break-all text-sm font-semibold text-indigo-700 hover:underline" href={`tel:${booking.student_phone}`}>{booking.student_phone}</a>
              </div>
              <div className="min-w-0 rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs font-bold text-slate-500">University / department</p>
                <p className="mt-1.5 break-words text-sm font-semibold text-slate-800">{booking.university_or_department}</p>
              </div>
              <div className="min-w-0 rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs font-bold text-slate-500">Student budget</p>
                <p className="mt-1.5 text-sm font-semibold text-slate-800">{booking.services?.currency ?? "PKR"} {Number(booking.student_budget).toLocaleString("en-PK")}</p>
                <p className="mt-1 text-xs text-slate-500">Typical: {booking.services ? formatPriceRange(booking.services) : "Contact student"}</p>
              </div>
            </div>

            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Request details</h2>
              <p className="mt-2 whitespace-pre-wrap rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-6 text-slate-700">{booking.project_details}</p>
            </section>

            {(isHttpLink(booking.reference_link) || booking.file_url) && (
              <div className="flex flex-col gap-3 sm:flex-row">
                {isHttpLink(booking.reference_link) && (
                  <a href={booking.reference_link!} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 transition hover:border-indigo-200 hover:bg-indigo-50/50">
                    <ExternalLink size={17} className="shrink-0 text-indigo-700" />
                    <span className="min-w-0"><span className="block text-sm font-bold text-slate-800">Open reference link</span><span className="mt-0.5 block truncate text-xs text-slate-500">{booking.reference_link}</span></span>
                  </a>
                )}
                {booking.file_url && (
                  <button type="button" onClick={() => void openFile()} disabled={busyFile} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 text-sm font-bold text-indigo-800 transition hover:bg-indigo-100 disabled:opacity-60">
                    {busyFile ? <LoaderCircle size={17} className="animate-spin" /> : <ArrowDownToLine size={17} />}
                    View / download uploaded file
                  </button>
                )}
              </div>
            )}

            <div className={`grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 ${role === "admin" ? "sm:grid-cols-2" : ""}`}>
              {role === "admin" && (
                <label className="block text-xs font-bold text-slate-600">Assign to
                  <Select
                    value={booking.assigned_to ?? unassignedValue}
                    disabled={busyAssignment}
                    onValueChange={(value) => void changeAssignee(value)}
                  >
                    <SelectTrigger className="mt-2 h-11 w-full rounded-xl border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800">
                      <SelectValue>
                        {booking.assigned_to ? (
                          <>
                            <span className="min-w-0 flex-1 truncate">{selectedAssignee?.email ?? "Assignee unavailable"}</span>
                            {selectedAssignee && (
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${selectedAssignee.role === "admin" ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-600"}`}>
                                {selectedAssignee.role === "admin" ? "Admin" : "Team member"}
                              </span>
                            )}
                          </>
                        ) : "Unassigned"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent align="start" className="max-h-72">
                      <SelectItem value={unassignedValue}>Unassigned</SelectItem>
                      {adminAssignees.length > 0 && (
                        <SelectGroup>
                          <SelectLabel>Administrators</SelectLabel>
                          {adminAssignees.map((assignee) => (
                            <SelectItem key={assignee.id} value={assignee.id} className="min-h-10">
                              <span className="min-w-0 flex-1 truncate">{assignee.email}</span>
                              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">Admin</span>
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      )}
                      {teamAssignees.length > 0 && (
                        <SelectGroup>
                          <SelectLabel>Team members</SelectLabel>
                          {teamAssignees.map((assignee) => (
                            <SelectItem key={assignee.id} value={assignee.id} className="min-h-10">
                              <span className="min-w-0 flex-1 truncate">{assignee.email}</span>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">Team member</span>
                              {!assignee.is_active && <span className="text-[10px] font-semibold text-amber-700">Inactive</span>}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      )}
                    </SelectContent>
                  </Select>
                  {busyAssignment && <span className="mt-1 block text-xs font-normal text-slate-500">Updating assignment…</span>}
                </label>
              )}
              <label className="block text-xs font-bold text-slate-600">Update request status
                <Select value={booking.status} disabled={busyStatus} onValueChange={(value) => void changeStatus(value)}>
                  <SelectTrigger className="mt-2 h-11 w-full rounded-xl border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="start">
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
                {busyStatus && <span className="mt-1 block text-xs font-normal text-slate-500">Updating status…</span>}
              </label>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
