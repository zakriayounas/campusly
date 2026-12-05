"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDownToLine,
  BookOpen,
  Code2,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Plus,
  Search,
  Settings2,
  Trash2,
  Users,
  Pencil,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  getBookingFileUrl,
  assignBooking,
  createTeamMember,
  removeService,
  saveService,
  signOut,
  updateTeamMember,
  updateBookingStatus,
} from "@/app/actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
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
import type { AdminRole, Assignee, Booking, BookingStatus, Service, TeamMember } from "@/lib/types";

const filters: Array<{ value: "all" | BookingStatus; label: string }> = [
  { value: "all", label: "All requests" },
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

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

const unassignedValue = "Unassigned";

function formatRequestDate(date: string) {
  return requestDateFormatter.format(new Date(date));
}

function isHttpLink(value: string | null) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const emptyService: Omit<Service, "id" | "created_at"> = {
  title: "",
  slug: "",
  description: "",
  icon_name: "sparkles",
  min_price: 0,
  max_price: 0,
  currency: "PKR",
  requires_file_upload: false,
  is_active: true,
};

function AdminServiceForm({
  existing,
  onCancel,
  onSaved,
}: {
  existing: Service | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [values, setValues] = useState<Omit<Service, "id" | "created_at">>(
    existing ? { ...existing } : { ...emptyService },
  );
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const result = await saveService(existing?.id ?? null, values);
    setPending(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(result.success);
    onSaved();
  }

  function update<K extends keyof typeof values>(key: K, value: (typeof values)[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="font-bold text-slate-900">{existing ? "Edit service" : "Add a service"}</h3>
        <button type="button" onClick={onCancel} className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-white" aria-label="Close form"><X size={17} /></button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-bold text-slate-700 sm:col-span-2">Service title
          <input value={values.title} onChange={(event) => update("title", event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-indigo-400" required maxLength={120} />
        </label>
        <label className="text-xs font-bold text-slate-700 sm:col-span-2">Description
          <textarea value={values.description} onChange={(event) => update("description", event.target.value)} className="mt-1.5 min-h-20 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm font-normal outline-none focus:border-indigo-400" required maxLength={1000} />
        </label>
        <label className="text-xs font-bold text-slate-700">Minimum price (PKR)
          <input type="number" min="0" value={values.min_price} onChange={(event) => update("min_price", Number(event.target.value))} className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-indigo-400" required />
        </label>
        <label className="text-xs font-bold text-slate-700">Maximum price (PKR)
          <input type="number" min={values.min_price} value={values.max_price} onChange={(event) => update("max_price", Number(event.target.value))} className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-indigo-400" required />
        </label>
        <label className="text-xs font-bold text-slate-700">Icon
          <Select value={values.icon_name} onValueChange={(value) => { if (value) update("icon_name", value); }}>
            <SelectTrigger className="mt-1.5 h-11 w-full border-slate-200 bg-white px-3 text-sm font-normal">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start">
              <SelectItem value="sparkles">Sparkles</SelectItem>
              <SelectItem value="code-2">Development</SelectItem>
              <SelectItem value="book-open">Printing</SelectItem>
              <SelectItem value="file-check-2">Document</SelectItem>
            </SelectContent>
          </Select>
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
          <input type="checkbox" checked={values.requires_file_upload} onChange={(event) => update("requires_file_upload", event.target.checked)} className="size-4 accent-indigo-700" />
          Requires a student file upload
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
          <input type="checkbox" checked={values.is_active} onChange={(event) => update("is_active", event.target.checked)} className="size-4 accent-indigo-700" />
          Visible in the services catalog
        </label>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="h-10 rounded-lg px-4 text-sm font-semibold text-slate-600 hover:bg-white">Cancel</button>
        <button disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-700 px-4 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-60">
          {pending && <LoaderCircle size={15} className="animate-spin" />} Save service
        </button>
      </div>
    </form>
  );
}

function TeamMemberForm({
  existing,
  onCancel,
  onSaved,
}: {
  existing: TeamMember | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [email, setEmail] = useState(existing?.email ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isActive, setIsActive] = useState(existing?.is_active ?? true);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const result = existing
      ? await updateTeamMember(existing.id, { email, password, is_active: isActive })
      : await createTeamMember(email, password);
    setPending(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    if (result.warning) toast.warning(result.warning);
    else toast.success(result.success);
    onSaved();
  }

  return (
    <form onSubmit={submit}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <DialogTitle className="text-xl font-extrabold text-slate-950">{existing ? "Edit team member" : "Add a team member"}</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-slate-500">{existing ? "Update this team member’s login and account status." : "Create a login for someone who will manage assigned requests."}</DialogDescription>
        </div>
        <button type="button" onClick={onCancel} className="grid size-9 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50" aria-label="Close team member form"><X size={17} /></button>
      </div>
      <div className="mt-6 grid gap-4">
        <label className="block text-xs font-bold text-slate-700">Email address
          <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-indigo-400" required />
        </label>
        <div>
          <label htmlFor="team-member-password" className="block text-xs font-bold text-slate-700">{existing ? "New password (optional)" : "Password"}</label>
          <span className="relative mt-1.5 block">
            <input id="team-member-password" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 pr-11 text-sm font-normal outline-none focus:border-indigo-400" required={!existing} />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-slate-500 transition hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" aria-label={showPassword ? "Hide team member password" : "Show team member password"} aria-controls="team-member-password" aria-pressed={showPassword}>
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-500">{existing ? "Leave blank to keep the current password." : "Use at least 8 characters."} Passwords are securely managed by Supabase Auth.</p>
      {existing && (
        <label className="mt-5 flex items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} className="size-4 accent-indigo-700" />
          Active — can sign in and be assigned requests
        </label>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="h-10 rounded-lg px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
        <button disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-700 px-4 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-60">
          {pending && <LoaderCircle size={15} className="animate-spin" />} {existing ? "Save changes" : "Add team member"}
        </button>
      </div>
    </form>
  );
}

export function AdminDashboard({
  bookings,
  services,
  teamMembers,
  assignees,
  role,
}: {
  bookings: Booking[];
  services: Service[];
  teamMembers: TeamMember[];
  assignees: Assignee[];
  role: AdminRole;
}) {
  const [tab, setTab] = useState<"bookings" | "services" | "team">("bookings");
  const [filter, setFilter] = useState<(typeof filters)[number]["value"]>("all");
  const [selected, setSelected] = useState<Booking | null>(null);
  const [teamMemberEditor, setTeamMemberEditor] = useState<TeamMember | null | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [serviceEditor, setServiceEditor] = useState<Service | null | undefined>(undefined);
  const [busyBooking, setBusyBooking] = useState("");
  const [busyAssignment, setBusyAssignment] = useState("");
  const router = useRouter();

  const visibleBookings = bookings.filter((booking) => {
    const matchesStatus = filter === "all" || booking.status === filter;
    const searchText = `${booking.student_name} ${booking.student_email} ${booking.services?.title ?? ""} ${booking.assignee?.email ?? ""}`.toLowerCase();
    return matchesStatus && searchText.includes(search.toLowerCase());
  });

  async function changeStatus(booking: Booking, status: BookingStatus) {
    setBusyBooking(booking.id);
    const result = await updateBookingStatus(booking.id, status);
    setBusyBooking("");
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(result.success);
    setSelected((current) => current?.id === booking.id ? { ...current, status } : current);
    router.refresh();
  }

  async function changeAssignment(booking: Booking, assigneeId: string | null) {
    setBusyAssignment(booking.id);
    const result = await assignBooking(booking.id, assigneeId);
    setBusyAssignment("");
    if (result.error) {
      toast.error(result.error);
      return;
    }
    if (result.warning) toast.warning(result.warning);
    else toast.success(result.success);
    const assignee = assignees.find((option) => option.id === assigneeId);
    setSelected({
      ...booking,
      assigned_to: assigneeId,
      assignee: assignee ? { email: assignee.email, role: assignee.role } : null,
    });
    router.refresh();
  }

  async function openFile(booking: Booking) {
    const result = await getBookingFileUrl(booking.id);
    if (result.error) toast.error(result.error);
    else if (result.url) window.location.assign(result.url);
  }

  async function copyRequestId(requestId: string) {
    try {
      await navigator.clipboard.writeText(requestId);
      toast.success("Request ID copied.");
    } catch {
      toast.error("Could not copy the request ID. Please copy it manually.");
    }
  }

  async function deleteService(service: Service) {
    if (!window.confirm(`Delete "${service.title}"? Services used by bookings cannot be deleted.`)) return;
    const result = await removeService(service.id);
    if (result.error) toast.error(result.error);
    else {
      toast.success(result.success);
      router.refresh();
    }
  }

  const pendingCount = bookings.filter((booking) => booking.status === "pending").length;
  const selectableAssignees = selected
    ? assignees.filter((assignee) => assignee.is_active || assignee.id === selected.assigned_to)
    : [];
  const selectedAssignee = selected
    ? selectableAssignees.find((assignee) => assignee.id === selected.assigned_to)
    : undefined;
  const adminAssignees = selectableAssignees.filter((assignee) => assignee.role === "admin");
  const teamAssignees = selectableAssignees.filter((assignee) => assignee.role === "team_member");

  return (
    <main className="min-h-screen bg-[#f7f8fc]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 text-[17px] font-extrabold tracking-tight text-slate-900">
            <span className="grid size-10 place-items-center rounded-xl bg-indigo-700 text-white shadow-sm shadow-indigo-200">
              <GraduationCap size={22} strokeWidth={2.2} />
            </span>
            <span>campusly<span className="text-indigo-600">.</span></span>
            <span className="ml-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">{role === "admin" ? "Admin" : "Team"}</span>
          </Link>
          <form action={signOut}><button className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"><LogOut size={15} /> <span className="hidden sm:inline">Sign out</span></button></form>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-indigo-700">Workspace</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">Good work starts here.</h1><p className="mt-2 text-sm text-slate-500">{role === "admin" ? "Keep student requests moving and services up to date." : "Manage the student requests assigned to you."}</p></div>
          {tab === "bookings" && <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"><span className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-700"><LayoutDashboard size={18} /></span><div><p className="text-lg font-extrabold leading-none text-slate-900">{pendingCount}</p><p className="mt-1 text-[11px] font-semibold text-slate-500">Pending requests</p></div></div>}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-slate-200">
          <button onClick={() => setTab("bookings")} className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold ${tab === "bookings" ? "border-indigo-700 text-indigo-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}><LayoutDashboard size={16} /> Booking requests</button>
          {role === "admin" && <button onClick={() => setTab("services")} className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold ${tab === "services" ? "border-indigo-700 text-indigo-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}><Settings2 size={16} /> Manage services</button>}
          {role === "admin" && <button onClick={() => setTab("team")} className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold ${tab === "team" ? "border-indigo-700 text-indigo-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}><Users size={16} /> Manage team</button>}
          {tab === "services" && serviceEditor === undefined && (
            <button onClick={() => setServiceEditor(null)} className="ml-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-indigo-700 px-4 text-sm font-bold text-white hover:bg-indigo-800"><Plus size={17} /> Add a service</button>
          )}
          {role === "admin" && tab === "team" && teamMemberEditor === undefined && (
            <button onClick={() => setTeamMemberEditor(null)} className="ml-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-indigo-700 px-4 text-sm font-bold text-white hover:bg-indigo-800"><Plus size={17} /> Add team member</button>
          )}
        </div>

        {tab === "bookings" ? (
          <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {filters.map((item) => <button key={item.value} onClick={() => setFilter(item.value)} className={`rounded-lg px-3 py-2 text-xs font-bold transition ${filter === item.value ? "bg-indigo-700 text-white" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"}`}>{item.label}</button>)}
              </div>
              <label className="relative block w-full lg:max-w-xs"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search students or services" className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-indigo-400" /></label>
            </div>
            {visibleBookings.length ? (
              <div className="divide-y divide-slate-100">
                {visibleBookings.map((booking) => (
                  <article key={booking.id} className="flex flex-col gap-4 p-4 transition hover:bg-slate-50/80 sm:flex-row sm:items-center sm:px-5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5"><h2 className="font-bold text-slate-900">{booking.student_name}</h2><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusClass[booking.status]}`}>{booking.status.replace("_", " ")}</span></div>
                      <p className="mt-1 truncate text-sm text-slate-500">{booking.services?.title ?? "Student service"} · {booking.student_email}</p>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        Assigned to:{" "}
                        {booking.assignee ? (
                          <span className="font-semibold text-slate-700">
                            {booking.assignee.email} · {booking.assignee.role === "admin" ? "Admin" : "Team member"}
                          </span>
                        ) : (
                          <span className="font-medium text-slate-400">{booking.assigned_to ? "Assignee unavailable" : "Unassigned"}</span>
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-5">
                      <div className="text-left sm:text-right"><p className="text-xs font-semibold text-slate-800">{booking.services?.currency ?? "PKR"} {Number(booking.student_budget).toLocaleString("en-PK")}</p><p className="mt-1 text-[11px] text-slate-400">{formatRequestDate(booking.created_at)}</p></div>
                      <button type="button" onClick={() => setSelected(booking)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-800"><Eye size={14} /> View</button>
                      <button type="button" onClick={() => void copyRequestId(booking.id)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-800" aria-label={`Copy request ID for ${booking.student_name}`} title="Copy request ID"><Copy size={14} /> Copy ID</button>
                      <div className="flex items-center gap-2">
                        {busyBooking === booking.id && <LoaderCircle size={14} className="animate-spin text-slate-400" />}
                        <Select
                          value={booking.status}
                          disabled={busyBooking === booking.id}
                          onValueChange={(value) => {
                            if (value) void changeStatus(booking, value as BookingStatus);
                          }}
                        >
                          <SelectTrigger aria-label={`Update status for ${booking.student_name}`} className="h-9 w-36 border-slate-200 bg-white text-xs font-semibold text-slate-700">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent align="end">
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="in_progress">In progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : <div className="p-12 text-center"><p className="font-bold text-slate-800">No requests found</p><p className="mt-1 text-sm text-slate-500">Try another status or search term.</p></div>}
          </section>
        ) : tab === "services" ? (
          <section className="mt-6 space-y-5">
            {serviceEditor !== undefined && (
              <AdminServiceForm existing={serviceEditor} onCancel={() => setServiceEditor(undefined)} onSaved={() => { setServiceEditor(undefined); router.refresh(); }} />
            )}
            <div className="grid gap-4 md:grid-cols-2">
              {services.map((service) => (
                <article key={service.id} className={`rounded-2xl border bg-white p-5 shadow-sm ${service.is_active ? "border-slate-200" : "border-dashed border-slate-300 opacity-75"}`}>
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700">{service.icon_name === "book-open" ? <BookOpen size={19} /> : service.icon_name === "code-2" ? <Code2 size={19} /> : <FileText size={19} />}</span>
                    <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-slate-900">{service.title}</h3><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${service.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{service.is_active ? "Active" : "Hidden"}</span></div><p className="mt-1.5 text-sm leading-6 text-slate-500">{service.description}</p></div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <div><p className="text-sm font-bold text-slate-800">{formatPriceRange(service)}</p></div>
                    <div className="flex gap-2">
                      <button onClick={() => setServiceEditor(service)} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50">Edit</button>
                      <button onClick={() => void deleteService(service)} className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600" aria-label={`Delete ${service.title}`}><Trash2 size={15} /></button>
                    </div>
                  </div>
                </article>
              ))}
              {!services.length && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No services yet. Add one to get started.</div>}
            </div>
          </section>
        ) : role === "admin" ? (
          <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {teamMembers.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[36rem] text-left">
                  <thead className="border-b border-slate-100 bg-slate-50/70">
                    <tr>
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Team member</th>
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Status</th>
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Assigned requests</th>
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {teamMembers.map((member) => {
                      const assignedCount = bookings.filter((booking) => booking.assigned_to === member.id).length;
                      return (
                        <tr key={member.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-4 text-sm font-semibold text-slate-900">{member.email}</td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${member.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                              {member.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-600">{assignedCount}</td>
                          <td className="px-5 py-4 text-right">
                            <button type="button" onClick={() => setTeamMemberEditor(member)} className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-800" aria-label={`Edit team member ${member.email}`} title="Edit team member"><Pencil size={15} /></button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-8 text-center text-sm text-slate-500">No team members have been added yet.</p>
            )}
          </section>
        ) : null}
      </div>

      <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        {selected && (
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-0 sm:max-w-4xl" showCloseButton={false}>
            <header className="border-b border-slate-100 bg-slate-50/80 p-5 sm:p-7">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-[.14em] text-indigo-700">Booking request</p>
                  <DialogTitle className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">{selected.student_name}</DialogTitle>
                  <DialogDescription className="mt-1 text-sm text-slate-500">{formatRequestDate(selected.created_at)}</DialogDescription>
                </div>
                <div className="flex items-start gap-2 sm:max-w-[19rem]">
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Request ID</p>
                      <p className="truncate font-mono text-xs text-slate-700" title={selected.id}>{selected.id}</p>
                    </div>
                    <button type="button" onClick={() => void copyRequestId(selected.id)} className="grid size-8 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700" aria-label="Copy request ID" title="Copy request ID"><Copy size={14} /></button>
                  </div>
                  <button type="button" onClick={() => setSelected(null)} className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100" aria-label="Close details"><X size={17} /></button>
                </div>
              </div>
            </header>
            <div className="space-y-6 p-5 sm:p-7">
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
                <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Service</p><p className="mt-1 truncate font-bold text-slate-900">{selected.services?.title ?? "Student service"}</p></div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${statusClass[selected.status]}`}>{selected.status.replace("_", " ")}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="min-w-0 rounded-xl border border-slate-200 p-3.5"><p className="text-xs font-bold text-slate-500">Email</p><a className="mt-1.5 block break-all text-sm font-semibold text-indigo-700 hover:underline" href={`mailto:${selected.student_email}`}>{selected.student_email}</a></div>
                <div className="min-w-0 rounded-xl border border-slate-200 p-3.5"><p className="text-xs font-bold text-slate-500">Phone / WhatsApp</p><a className="mt-1.5 block break-all text-sm font-semibold text-indigo-700 hover:underline" href={`tel:${selected.student_phone}`}>{selected.student_phone}</a></div>
                <div className="min-w-0 rounded-xl border border-slate-200 p-3.5"><p className="text-xs font-bold text-slate-500">University / department</p><p className="mt-1.5 break-words text-sm font-semibold text-slate-800">{selected.university_or_department}</p></div>
                <div className="min-w-0 rounded-xl border border-slate-200 p-3.5"><p className="text-xs font-bold text-slate-500">Student budget</p><p className="mt-1.5 text-sm font-semibold text-slate-800">{selected.services?.currency ?? "PKR"} {Number(selected.student_budget).toLocaleString("en-PK")}</p><p className="mt-1 text-xs text-slate-500">Typical: {selected.services ? formatPriceRange(selected.services) : "Contact student"}</p></div>
              </div>
              <section>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Request details</h3>
                <p className="mt-2 whitespace-pre-wrap rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-6 text-slate-700">{selected.project_details}</p>
              </section>
              {(isHttpLink(selected.reference_link) || selected.file_url) && (
                <div className="flex flex-col gap-3 sm:flex-row">
                  {isHttpLink(selected.reference_link) && (
                    <a href={selected.reference_link!} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 transition hover:border-indigo-200 hover:bg-indigo-50/50">
                      <ExternalLink size={17} className="shrink-0 text-indigo-700" />
                      <span className="min-w-0"><span className="block text-sm font-bold text-slate-800">Open reference link</span><span className="mt-0.5 block truncate text-xs text-slate-500">{selected.reference_link}</span></span>
                    </a>
                  )}
                  {selected.file_url && <button type="button" onClick={() => void openFile(selected)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 text-sm font-bold text-indigo-800 transition hover:bg-indigo-100"><ArrowDownToLine size={17} /> View / download uploaded file</button>}
                </div>
              )}
              <div className={`grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 ${role === "admin" ? "sm:grid-cols-2" : ""}`}>
                {role === "admin" && (
                  <label className="block text-xs font-bold text-slate-600">Assign to
                    <Select
                      value={selected.assigned_to ?? unassignedValue}
                      disabled={busyAssignment === selected.id}
                      onValueChange={(value) => void changeAssignment(selected, value === unassignedValue ? null : value)}
                    >
                      <SelectTrigger className="mt-2 h-11 w-full rounded-xl border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800">
                        <SelectValue>
                          {selected.assigned_to ? (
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
                    {busyAssignment === selected.id && <span className="mt-1 block text-xs font-normal text-slate-500">Updating assignment…</span>}
                  </label>
                )}
                <label className="block text-xs font-bold text-slate-600">Update request status
                  <Select
                    value={selected.status}
                    disabled={busyBooking === selected.id}
                    onValueChange={(value) => {
                      if (value) void changeStatus(selected, value as BookingStatus);
                    }}
                  >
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
                </label>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
      <Dialog open={teamMemberEditor !== undefined} onOpenChange={(open) => { if (!open) setTeamMemberEditor(undefined); }}>
        {teamMemberEditor !== undefined && (
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:max-w-lg sm:p-7" showCloseButton={false}>
            <TeamMemberForm
              key={teamMemberEditor?.id ?? "new-team-member"}
              existing={teamMemberEditor}
              onCancel={() => setTeamMemberEditor(undefined)}
              onSaved={() => {
                setTeamMemberEditor(undefined);
                router.refresh();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </main>
  );
}
