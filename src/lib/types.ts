export type UserRole = "client" | "admin";

export type ProjectStatus =
  | "pending"
  | "in-progress"
  | "question"
  | "completed"
  | "published";

export type PaymentStatus = "unpaid" | "verified";
export type PaymentMethod = "bKash" | "Nagad" | "Rocket";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
}

export interface SiteConfig {
  id: number;
  slogan: string;
  short_description: string;
  whatsapp: string;
  telegram: string;
  phone: string;
  bkash_number: string;
  nagad_number: string;
  rocket_number: string;
  is_maintenance: boolean;
  reopen_date: string | null;
  updated_at?: string | null;
  // Optional extended fields (if second migration is applied)
  facebook?: string | null;
  email?: string | null;
  publishing_amount?: number | null;
}

export interface Project {
  id: string;
  user_id: string;
  project_name: string;
  description: string;
  status: ProjectStatus;
  admin_reply: string | null;
  admin_question: string | null;
  client_answer: string | null;
  screenshots: string[] | null;
  final_url: string | null;
  payment_status: PaymentStatus;
  transaction_id: string | null;
  payment_method: string | null;
  created_at: string;
  updated_at: string;
  // Joined profile info (admin view)
  profiles?: Pick<Profile, "full_name" | "email"> | null;
}

export interface Message {
  id: string;
  project_id: string;
  sender_id: string;
  message: string;
  created_at: string;
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  id: 1,
  slogan: "যাত্রা শুরু হোক শূন্য থেকেই",
  short_description:
    "Websites with a point of view, built for people who care about the details.",
  whatsapp: "+8801700000000",
  telegram: "@jiroweb",
  phone: "+8801700000000",
  bkash_number: "01700000000",
  nagad_number: "01700000000",
  rocket_number: "01700000000",
  is_maintenance: false,
  reopen_date: null,
  facebook: "https://facebook.com/jiroweb",
  email: "hello@jiroweb.online",
  publishing_amount: 8500,
};

export function buildProjectSlug(projectName: string): string {
  const cleaned = projectName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "my-project";
}

export function buildProjectUrl(projectName: string): string {
  return `https://${buildProjectSlug(projectName)}.jiroweb.online`;
}

export function buildDisplayHost(projectName: string): string {
  return `${buildProjectSlug(projectName)}.jiroweb.online`;
}

export function isSiteInMaintenance(config: SiteConfig): boolean {
  if (!config.is_maintenance) return false;
  if (!config.reopen_date) return true;
  const reopenTime = new Date(config.reopen_date).getTime();
  if (Number.isNaN(reopenTime)) return true;
  // Auto-reopen when the scheduled reopen_date has passed
  return reopenTime > Date.now();
}

export function formatPhoneLink(phone: string): string {
  const digits = phone.replace(/[^+\d]/g, "");
  return `tel:${digits}`;
}

export function formatWhatsappLink(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}`;
}

export function formatTelegramLink(handle: string): string {
  const trimmed = handle.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://t.me/${trimmed.replace(/^@/, "")}`;
}

export function formatRelativeDate(
  iso: string | null | undefined,
  lang: "EN" | "BN" = "EN"
): string {
  if (!iso) return lang === "BN" ? "এখনই" : "Just now";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return lang === "BN" ? "এইমাত্র" : "Just now";
  if (diffMin < 60)
    return lang === "BN" ? `${diffMin} মিনিট আগে` : `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24)
    return lang === "BN" ? `${diffHr} ঘণ্টা আগে` : `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return lang === "BN" ? "গতকাল" : "Yesterday";
  if (diffDay < 7)
    return lang === "BN" ? `${diffDay} দিন আগে` : `${diffDay} days ago`;
  return date.toLocaleDateString(lang === "BN" ? "bn-BD" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDisplayDateTime(
  iso: string | null | undefined,
  lang: "EN" | "BN" = "EN"
): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(lang === "BN" ? "bn-BD" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getPublishingAmount(config: SiteConfig): number {
  const val = Number(config.publishing_amount);
  return Number.isFinite(val) && val > 0 ? val : 8500;
}

export function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}
