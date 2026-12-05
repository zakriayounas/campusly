import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SiteHeader } from "@/components/site-header";
import { AdminLoginForm } from "@/components/admin-login-form";
import { requireAdmin } from "@/app/actions";

export default function AdminLoginPage() {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<div className="grid min-h-[80vh] place-items-center bg-[#f7f8fc]"><div className="h-80 w-full max-w-md animate-pulse rounded-3xl bg-white" /></div>}>
        <AdminLoginContent />
      </Suspense>
    </>
  );
}

async function AdminLoginContent() {
  await connection();
  if (await requireAdmin()) redirect("/admin");
  return (
    <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#f7f8fc] px-5 py-12 sm:px-8">
      <div className="w-full max-w-md"><AdminLoginForm /></div>
    </main>
  );
}
