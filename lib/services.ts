import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Service } from "@/lib/types";

export const fallbackServices: Service[] = [
  {
    id: "software",
    title: "Software & Web Development",
    slug: "software-web-development",
    description:
      "From polished websites to complete university software projects, get thoughtful help from idea to final demo.",
    icon_name: "code-2",
    min_price: 5000,
    max_price: 25000,
    currency: "PKR",
    requires_file_upload: false,
    is_active: true,
  },
  {
    id: "thesis",
    title: "Thesis Printing & Binding",
    slug: "thesis-printing-binding",
    description:
      "Print-ready theses, dissertations, lecture notes, class notes, handouts, and other study materials with crisp pages, careful finishing, and professional binding.",
    icon_name: "book-open",
    min_price: 1500,
    max_price: 8000,
    currency: "PKR",
    requires_file_upload: true,
    is_active: true,
  },
];

export async function getActiveServices(): Promise<Service[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return fallbackServices;

  const { data, error } = await supabase
    .from("services")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Could not load services: ${error.message}`);
  return data ?? [];
}

export async function getServiceBySlug(slug: string): Promise<Service | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return fallbackServices.find((service) => service.slug === slug) ?? null;
  }

  const { data, error } = await supabase
    .from("services")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw new Error(`Could not load service: ${error.message}`);
  return data;
}

export function formatPriceRange(service: Pick<Service, "min_price" | "max_price" | "currency">) {
  const format = (amount: number) =>
    new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(amount);

  return `${service.currency} ${format(service.min_price)} - ${format(service.max_price)}`;
}
