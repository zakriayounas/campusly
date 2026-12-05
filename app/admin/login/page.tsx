import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SiteHeader } from "@/components/site-header";
import { AdminLoginForm } from "@/components/admin-login-form";
import { requireAdmin } from "@/app/actions";

type LoginSearchParams = Promise<{ next?: string | string[] }>;

function getSafeNextPath(value: string | string[] | undefined) {
  return typeof value === "string" && /^\/admin\/requests\/[0-9a-f-]{36}$/i.test(value)
    ? value
    : undefined;
}

export default function AdminLoginPage({ searchParams }: { searchParams: LoginSearchParams }) {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<div className="grid min-h-[80vh] place-items-center bg-[#f7f8fc]"><div className="h-80 w-full max-w-md animate-pulse rounded-3xl bg-white" /></div>}>
        <AdminLoginContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AdminLoginContent({ searchParams }: { searchParams: LoginSearchParams }) {
  await connection();
  const next = getSafeNextPath((await searchParams).next);
  if (await requireAdmin()) redirect(next ?? "/admin");
  return (
    <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#f7f8fc] px-5 py-12 sm:px-8">
      <div className="w-full max-w-md"><AdminLoginForm next={next} /></div>
    </main>
  );
}
