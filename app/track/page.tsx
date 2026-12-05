import { SiteHeader } from "@/components/site-header";
import { TrackForm } from "@/components/track-form";

export default function TrackPage() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-[calc(100vh-72px)] bg-[#f7f8fc] px-5 py-8 sm:px-8 sm:py-10">
        <TrackForm />
      </main>
    </>
  );
}
