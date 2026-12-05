import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { requireAdmin } from "@/app/actions";
import { AdminRequestDetail } from "@/components/admin-request-detail";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Assignee, Booking } from "@/lib/types";

function RequestPageFallback() {
  return <main className="min-h-screen animate-pulse bg-[#f7f8fc]" />;
}

export default function AdminRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RequestPageFallback />}>
      <AdminRequestContent params={params} />
    </Suspense>
  );
}

async function AdminRequestContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const nextPath = `/admin/requests/${id}`;
  const actor = await requireAdmin();
  if (!actor) redirect(`/admin/login?next=${encodeURIComponent(nextPath)}`);

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border bg-white p-8 text-center">
          <h1 className="text-xl font-bold">Supabase configuration needed</h1>
          <p className="mt-2 text-sm text-slate-600">Add your service role key to load this request.</p>
        </div>
      </main>
    );
  }

  const { data, error } = await supabase
    .from("bookings")
    .select("*, services(title,min_price,max_price,currency)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load booking: ${error.message}`);
  if (!data || (actor.role === "team_member" && data.assigned_to !== actor.id)) notFound();

  let assignees: Assignee[] = [];
  if (actor.role === "admin") {
    const { data: assigneeData, error: assigneeError } = await supabase
      .from("users")
      .select("id,email,role,is_active")
      .in("role", ["admin", "team_member"]);
    if (assigneeError) throw new Error(`Could not load assignees: ${assigneeError.message}`);
    assignees = (assigneeData ?? []) as Assignee[];
  }

  const assignee = assignees.find((option) => option.id === data.assigned_to)
    ?? (data.assigned_to === actor.id
      ? { id: actor.id, email: actor.email, role: actor.role, is_active: true }
      : undefined);
  const booking = {
    ...data,
    assignee: assignee ? { email: assignee.email, role: assignee.role } : null,
  } as Booking;

  return <AdminRequestDetail initialBooking={booking} assignees={assignees} role={actor.role} />;
}
