import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { ServiceList } from "@/components/service-list";

export default function ServicesPage() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-[calc(100vh-72px)] bg-[#f7f8fc] px-5 py-8 sm:px-8 sm:py-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[.16em] text-indigo-700">Made for campus life</p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-[-.04em] text-slate-950 sm:text-4xl">Choose a service</h1>
              <p className="mt-2 max-w-xl text-base leading-7 text-slate-600">Find the support you need, see the typical price range, and send us a few details to get started.</p>
            </div>
            <Link href="/track" className="inline-flex items-center gap-2 text-sm font-bold text-indigo-700 hover:text-indigo-900">Already booked? Track request <ArrowRight size={16} /></Link>
          </div>
          <Suspense fallback={<div className="mt-8 grid gap-5 md:grid-cols-2"><div className="h-[310px] animate-pulse rounded-3xl bg-slate-200/70" /><div className="h-[310px] animate-pulse rounded-3xl bg-slate-200/70" /></div>}>
            <ServiceList />
          </Suspense>
        </div>
      </main>
    </>
  );
}
