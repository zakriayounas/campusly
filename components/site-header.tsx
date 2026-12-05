"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { GraduationCap } from "lucide-react";

export function SiteHeader() {
  return (
    <Suspense fallback={<HeaderContent pathname="" />}>
      <ActiveSiteHeader />
    </Suspense>
  );
}

function ActiveSiteHeader() {
  const pathname = usePathname();
  return <HeaderContent pathname={pathname} />;
}

function HeaderContent({ pathname }: { pathname: string }) {
  const servicesActive = pathname === "/" || pathname === "/services";
  const trackActive = pathname === "/track";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Campusly home">
          <span className="grid size-10 place-items-center rounded-xl bg-indigo-700 text-white shadow-sm shadow-indigo-200">
            <GraduationCap size={22} strokeWidth={2.2} />
          </span>
          <span className="text-[17px] font-extrabold tracking-tight text-slate-900">
            campusly<span className="text-indigo-600">.</span>
          </span>
        </Link>
        <nav className="flex items-center gap-5 text-sm font-semibold text-slate-600 sm:gap-9">
          <Link
            href="/services"
            aria-current={servicesActive ? "page" : undefined}
            className={`rounded-lg px-2.5 py-2 transition ${servicesActive ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:text-indigo-700"}`}
          >
            Services
          </Link>
          <Link
            href="/track"
            aria-current={trackActive ? "page" : undefined}
            className={`rounded-lg px-2.5 py-2 transition ${trackActive ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:text-indigo-700"}`}
          >
            Track request
          </Link>
        </nav>
      </div>
    </header>
  );
}
