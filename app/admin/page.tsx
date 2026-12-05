import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminDashboard } from "@/components/admin-dashboard";
import { requireAdmin } from "@/app/actions";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Booking, Service, TeamMember } from "@/lib/types";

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
  if (actor.role === "admin") {
    const [serviceResult, memberResult] = await Promise.all([
      supabase.from("services").select("*").order("created_at", { ascending: true }),
      supabase.from("users").select("id,email,is_active,created_at").eq("role", "team_member").order("created_at", { ascending: true }),
    ]);
    if (serviceResult.error) throw new Error(`Could not load services: ${serviceResult.error.message}`);
    if (memberResult.error) throw new Error(`Could not load team members: ${memberResult.error.message}`);
    services = (serviceResult.data ?? []) as Service[];
    teamMembers = (memberResult.data ?? []) as TeamMember[];
  }
  return (
    <AdminDashboard
      bookings={(bookingResult.data ?? []) as Booking[]}
      services={services}
      teamMembers={teamMembers}
      role={actor.role}
    />
  );
}
