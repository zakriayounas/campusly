import Link from "next/link";
import { ArrowLeft, ArrowRight, Compass, GraduationCap } from "lucide-react";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#f7f8fc] px-5 py-16 sm:px-8">
        <div className="pointer-events-none absolute -right-36 -top-40 size-[520px] rounded-full border border-indigo-100/80" />
        <div className="pointer-events-none absolute -right-12 -top-16 size-[300px] rounded-full border border-indigo-100/80" />
        <section className="relative w-full max-w-2xl rounded-[30px] border border-white bg-white p-7 text-center shadow-[0_35px_80px_-38px_rgba(49,46,129,.28)] sm:p-12">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-indigo-50 text-indigo-700">
            <Compass size={29} strokeWidth={1.8} />
          </div>
          <p className="mt-7 text-xs font-extrabold uppercase tracking-[.18em] text-indigo-700">404 · Page not found</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-[-.045em] text-slate-950 sm:text-4xl">
            Looks like you took a wrong turn.
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-base leading-7 text-slate-600">
            This page may have moved or the link may be incorrect. Let’s get you back to the right place.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 text-sm font-bold text-white transition hover:bg-indigo-800">
              <ArrowLeft size={16} /> Back to Campusly
            </Link>
            <Link href="/services" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-700">
              Explore services <ArrowRight size={16} />
            </Link>
          </div>
          <div className="mt-9 flex items-center justify-center gap-2 text-xs font-semibold text-slate-400">
            <GraduationCap size={15} /> A little help goes a long way.
          </div>
        </section>
      </main>
    </>
  );
}
