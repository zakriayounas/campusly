"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, GraduationCap, RotateCcw } from "lucide-react";
import { SiteHeader } from "@/components/site-header";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Campusly page error:", error);
  }, [error]);

  return (
    <>
      <SiteHeader />
      <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#f7f8fc] px-5 py-16 sm:px-8">
        <div className="pointer-events-none absolute -left-40 -top-36 size-[500px] rounded-full border border-indigo-100/80" />
        <section className="relative w-full max-w-2xl rounded-[30px] border border-white bg-white p-7 text-center shadow-[0_35px_80px_-38px_rgba(49,46,129,.28)] sm:p-12">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-amber-50 text-amber-700">
            <AlertTriangle size={28} strokeWidth={1.8} />
          </div>
          <p className="mt-7 text-xs font-extrabold uppercase tracking-[.18em] text-indigo-700">A brief interruption</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-[-.045em] text-slate-950 sm:text-4xl">
            We hit a small hiccup.
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-base leading-7 text-slate-600">
            Your page didn’t load as expected. You can try again, or head back to Campusly and continue from there.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" onClick={retry} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 text-sm font-bold text-white transition hover:bg-indigo-800">
              <RotateCcw size={16} /> Try again
            </button>
            <Link href="/" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-700">
              Go to Campusly <ArrowRight size={16} />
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
