import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminDashboard } from "@/components/admin-dashboard";
import { requireAdmin } from "@/app/actions";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Assignee, Booking, Service, TeamMember } from "@/lib/types";

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen animate-pulse bg-[#f7f8fc]" />}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  await connection();
  const actor = await requireAdmin();
  if (!actor) redirect("/admin/login");
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return <main className="grid min-h-screen place-items-center bg-slate-50 p-6"><div className="max-w-md rounded-2xl border bg-white p-8 text-center"><h1 className="text-xl font-bold">Supabase configuration needed</h1><p className="mt-2 text-sm text-slate-600">Add your service role key to load the administrator dashboard.</p></div></main>;
  }

  let bookingQuery = supabase
    .from("bookings")
    .select("*, services(title,min_price,max_price,currency)")
    .order("created_at", { ascending: false });
  if (actor.role === "team_member") {
    bookingQuery = bookingQuery.eq("assigned_to", actor.id);
  }
  const bookingResult = await bookingQuery;
  if (bookingResult.error) throw new Error(`Could not load bookings: ${bookingResult.error.message}`);
  let services: Service[] = [];
  let teamMembers: TeamMember[] = [];
  let assignees: Assignee[] = [];
  if (actor.role === "admin") {
    const [serviceResult, assigneeResult] = await Promise.all([
      supabase.from("services").select("*").order("created_at", { ascending: true }),
      supabase.from("users").select("id,email,role,is_active,created_at").in("role", ["admin", "team_member"]).order("created_at", { ascending: true }),
    ]);
    if (serviceResult.error) throw new Error(`Could not load services: ${serviceResult.error.message}`);
    if (assigneeResult.error) throw new Error(`Could not load assignees: ${assigneeResult.error.message}`);
    services = (serviceResult.data ?? []) as Service[];
    const users = (assigneeResult.data ?? []) as (Assignee & { created_at: string })[];
    assignees = users;
    teamMembers = users
      .filter((user) => user.role === "team_member")
      .map(({ id, email, is_active, created_at }) => ({ id, email, is_active, created_at }));
  }
  const assigneesById = new Map(assignees.map((assignee) => [assignee.id, assignee]));
  const bookings = (bookingResult.data ?? []).map((booking) => {
    const assignee = booking.assigned_to
      ? assigneesById.get(booking.assigned_to)
        ?? (booking.assigned_to === actor.id
          ? { id: actor.id, email: actor.email, role: actor.role, is_active: true }
          : undefined)
      : undefined;
    return {
      ...booking,
      assignee: assignee ? { email: assignee.email, role: assignee.role } : null,
    };
  });
  return (
    <AdminDashboard
      bookings={bookings as Booking[]}
      services={services}
      teamMembers={teamMembers}
      assignees={assignees}
      role={actor.role}
    />
  );
}
