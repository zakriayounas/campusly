import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Check,
  Clock3,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { ServiceList } from "@/components/service-list";

export default function HomePage() {

  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-[#f7f8fc]">
          <div className="pointer-events-none absolute -right-36 -top-44 size-[560px] rounded-full border border-indigo-100/80" />
          <div className="pointer-events-none absolute -right-14 -top-24 size-[320px] rounded-full border border-indigo-100/80" />
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-14 pt-12 sm:px-8 sm:pb-12 sm:pt-12 lg:grid-cols-[1.05fr_.95fr] lg:gap-20 lg:py-14">
            <div className="relative z-10">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-3.5 py-2 text-xs font-bold text-indigo-800 shadow-sm">
                <Sparkles size={14} className="text-amber-500" />
                A little help goes a long way
              </span>
              <h1 className="mt-7 max-w-[680px] text-[clamp(2.6rem,5.3vw,4.35rem)] font-extrabold leading-[1.08] tracking-[-.055em] text-slate-950">
                Get your projects built &amp; thesis printed{" "}
                <span className="text-indigo-700">without the stress.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
                University life is busy enough. Get friendly, reliable support for your software projects and thesis printing, all in one place.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link href="/services" className="inline-flex h-13 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-6 text-sm font-bold text-white shadow-lg shadow-indigo-200/70 transition hover:bg-indigo-800">
                  Explore services <ArrowRight size={17} />
                </Link>
                <Link href="/track" className="inline-flex h-13 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-bold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-700">
                  Track a request <ArrowDown size={16} />
                </Link>
              </div>
              <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-slate-600">
                <span className="inline-flex items-center gap-2"><Check size={16} className="text-emerald-600" /> Student-first support</span>
                <span className="inline-flex items-center gap-2"><Check size={16} className="text-emerald-600" /> Clear upfront pricing</span>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-[510px]">
              <div className="absolute -left-7 top-16 size-20 rounded-3xl bg-amber-200/60 blur-2xl" />
              <div className="absolute -right-4 bottom-12 size-32 rounded-full bg-indigo-200/70 blur-3xl" />
              <div className="relative rounded-[30px] border border-white bg-white p-3 shadow-[0_35px_80px_-38px_rgba(49,46,129,.45)]">
                <div className="overflow-hidden rounded-[23px] bg-[#eff0fa] p-6 sm:p-8">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-800">Your semester, simplified</span>
                    <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-emerald-700">We’ve got you</span>
                  </div>
                  <div className="mt-8 rounded-2xl bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-3">
                      <span className="grid size-11 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><GraduationCap size={22} /></span>
                      <div><p className="text-sm font-bold text-slate-900">Final year project</p><p className="mt-1 text-xs text-slate-500">One step closer to done</p></div>
                      <span className="ml-auto rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">In progress</span>
                    </div>
                    <div className="mt-5 h-2 rounded-full bg-slate-100"><div className="h-full w-2/3 rounded-full bg-indigo-600" /></div>
                    <div className="mt-2 flex justify-between text-[11px] text-slate-400"><span>Project brief</span><span>2 of 3 steps</span></div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-white p-4"><span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ShieldCheck size={18} /></span><p className="mt-3 text-xs font-bold text-slate-800">Handled with care</p><p className="mt-1 text-[11px] text-slate-500">Your work stays yours</p></div>
                    <div className="rounded-2xl bg-white p-4"><span className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-700"><Clock3 size={18} /></span><p className="mt-3 text-xs font-bold text-slate-800">Quick to get started</p><p className="mt-1 text-[11px] text-slate-500">Share a few details</p></div>
                  </div>
                  <div className="mt-4 flex items-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/80 px-4 py-3.5">
                    <span className="grid size-8 place-items-center rounded-full bg-white text-indigo-700"><Check size={16} /></span>
                    <p className="text-xs font-semibold leading-5 text-indigo-950">Good work, without the last-minute scramble.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="services" className="scroll-mt-24 px-5 py-14 sm:px-8 sm:py-12">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-[.16em] text-indigo-700">Made for campus life</span>
                <h2 className="mt-3 text-3xl font-extrabold tracking-[-.04em] text-slate-950 sm:text-4xl">A hand with the hard parts.</h2>
                <p className="mt-3 max-w-xl text-base leading-7 text-slate-600">Pick what you need, tell us a little about it, and we’ll take it from there.</p>
              </div>
              <Link href="/track" className="inline-flex items-center gap-2 text-sm font-bold text-indigo-700 hover:text-indigo-900">Already booked? Track it <ArrowRight size={16} /></Link>
            </div>
            <Suspense fallback={<div className="mt-10 grid gap-5 md:grid-cols-2"><div className="h-[310px] animate-pulse rounded-3xl bg-slate-100" /><div className="h-[310px] animate-pulse rounded-3xl bg-slate-100" /></div>}>
              <ServiceList />
            </Suspense>
          </div>
        </section>
      </main>
      <footer className="border-t border-slate-200 bg-white px-5 py-7 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="font-bold text-slate-800">campusly<span className="text-indigo-600">.</span></Link>
          <span>Thoughtful support for your next big step.</span>
          <span>Built for university life.</span>
        </div>
      </footer>
    </>
  );
}

