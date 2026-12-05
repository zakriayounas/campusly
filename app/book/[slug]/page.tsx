import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BookOpen, Code2, FileCheck2, Sparkles } from "lucide-react";
import { BookingForm } from "@/components/booking-form";
import { SiteHeader } from "@/components/site-header";
import { formatPriceRange, getServiceBySlug } from "@/lib/services";

export default function BookServicePage({ params }: PageProps<"/book/[slug]">) {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<div className="min-h-[70vh] animate-pulse bg-[#f7f8fc]" />}>
        <BookServiceContent params={params} />
      </Suspense>
    </>
  );
}

async function BookServiceContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  if (!service) notFound();

  const icon = service.icon_name === "book-open"
    ? <BookOpen size={24} />
    : service.icon_name === "code-2"
      ? <Code2 size={24} />
      : service.icon_name === "file-check-2"
        ? <FileCheck2 size={24} />
        : <Sparkles size={24} />;

  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#f7f8fc] px-5 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-5xl">
          <Link href="/#services" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-indigo-700"><ArrowLeft size={16} /> All services</Link>
          <div className="mt-4 grid gap-8 lg:grid-cols-[.72fr_1.28fr] lg:items-start">
            <aside className="rounded-3xl bg-indigo-950 p-6 text-white shadow-xl shadow-indigo-950/10 sm:p-7 lg:sticky lg:top-28">
              <span className="grid size-12 place-items-center rounded-2xl bg-white/10 text-indigo-200">{icon}</span>
              <p className="mt-7 text-xs font-bold uppercase tracking-[.15em] text-indigo-300">Let’s get started</p>
              <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight">{service.title}</h1>
              <p className="mt-4 text-sm leading-6 text-indigo-100/80">{service.description}</p>
              <div className="mt-7 border-t border-white/15 pt-5">
                <p className="text-xs font-semibold text-indigo-200">Typical price range</p>
                <p className="mt-1.5 text-xl font-extrabold">{formatPriceRange(service)}</p>
                <p className="mt-2 text-xs leading-5 text-indigo-200/75">Share your budget and requirements. We’ll confirm your exact quote before getting started.</p>
              </div>
              <div className="mt-6 rounded-xl bg-white/10 p-4 text-xs leading-5 text-indigo-100">
                {service.requires_file_upload ? "Have your final PDF or Word document handy. Your file is stored privately and only our team can access it." : "We’ll review your project requirements and get back to you with the best next steps."}
              </div>
            </aside>
            <div>
              <div className="mb-5">
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-950">Tell us what you need</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">A few details are all we need to point you in the right direction.</p>
              </div>
              <BookingForm service={service} />
            </div>
          </div>
        </div>
    </main>
  );
}
