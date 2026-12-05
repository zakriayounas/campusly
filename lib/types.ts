export type Service = {
  id: string;
  title: string;
  slug: string;
  description: string;
  icon_name: string;
  min_price: number;
  max_price: number;
  currency: string;
  requires_file_upload: boolean;
  is_active: boolean;
  created_at?: string;
};

export type BookingStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "cancelled";

export type Booking = {
  id: string;
  assigned_to?: string | null;
  assignee?: Pick<Assignee, "email" | "role"> | null;
  service_id: string;
  student_name: string;
  student_email: string;
  student_phone: string;
  university_or_department: string;
  project_details: string;
  reference_link: string | null;
  student_budget: number;
  file_url: string | null;
  status: BookingStatus;
  created_at: string;
  services?: Pick<Service, "title" | "min_price" | "max_price" | "currency"> | null;
};

export type AdminRole = "admin" | "team_member";

export type Assignee = {
  id: string;
  email: string;
  role: AdminRole;
  is_active: boolean;
};

export type TeamMember = {
  id: string;
  email: string;
  is_active: boolean;
  created_at: string;
};

export type BookingTrackingSummary = Pick<Booking, "id" | "status" | "created_at"> & {
  services?: Pick<Service, "title"> | null;
};

export type BookingRequest = Omit<
  Booking,
  "id" | "status" | "created_at" | "services"
>;
