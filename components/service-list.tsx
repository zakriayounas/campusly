import { getActiveServices } from "@/lib/services";
import { ServiceCard } from "@/components/service-card";

export async function ServiceList() {
  const services = await getActiveServices();
  if (!services.length) {
    return <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-600">There are no services available right now. Please check back soon.</div>;
  }
  return (
    <div className="mt-8 grid gap-5 md:grid-cols-2">
      {services.map((service, index) => <ServiceCard key={service.id} service={service} index={index} />)}
    </div>
  );
}
