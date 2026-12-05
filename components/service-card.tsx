import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Code2,
  FileCheck2,
  Sparkles,
} from "lucide-react";
import { formatPriceRange } from "@/lib/services";
import type { Service } from "@/lib/types";

const icons = {
  "code-2": Code2,
  "book-open": BookOpen,
  "file-check-2": FileCheck2,
  sparkles: Sparkles,
};

export function ServiceCard({ service, index }: { service: Service; index: number }) {
  const Icon = icons[service.icon_name as keyof typeof icons] ?? Sparkles;
  return (
    <article className="group flex min-h-[310px] flex-col rounded-3xl border border-slate-200 bg-white p-7 shadow-[0_8px_30px_-20px_rgba(15,23,42,.22)] transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-[0_22px_48px_-25px_rgba(49,46,129,.28)] sm:p-8">
      <div className="flex items-start justify-between">
        <span className={`grid size-14 place-items-center rounded-2xl ${index % 2 === 0 ? "bg-indigo-50 text-indigo-700" : "bg-amber-50 text-amber-700"}`}>
          <Icon size={25} strokeWidth={1.8} />
        </span>
        <span className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold tracking-wide text-slate-500">
          {formatPriceRange(service)}
        </span>
      </div>
      <h3 className="mt-7 text-xl font-bold tracking-tight text-slate-900">{service.title}</h3>
      <p className="mt-3 flex-1 text-[15px] leading-7 text-slate-600">{service.description}</p>
      <Link
        href={`/book/${service.slug}`}
        className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-bold text-white transition hover:bg-indigo-700"
      >
        Book this service <ArrowUpRight size={16} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </Link>
    </article>
  );
}
