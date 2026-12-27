import { supabase } from "@/lib/supabase/client";
import {
  DEFAULT_SITE_CONFIG,
  type Message,
  type Profile,
  type Project,
  type SiteConfig,
} from "@/lib/types";

export const PENDING_REQUEST_KEY = "jiroweb_pending_request";

export interface PendingRequestDraft {
  projectName: string;
  description: string;
  name?: string;
  email?: string;
}

export async function fetchSiteConfig(): Promise<SiteConfig> {
  const { data, error } = await supabase
    .from("site_config")
    .select("*")
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    return { ...DEFAULT_SITE_CONFIG };
  }

  return {
    ...DEFAULT_SITE_CONFIG,
    ...data,
  };
}

export async function saveSiteConfig(
  config: Partial<SiteConfig>
): Promise<{ data: SiteConfig | null; error: string | null }> {
  // Always keep core schema columns; only send extended columns if present
  const corePayload: Record<string, unknown> = {
    slogan: config.slogan,
    short_description: config.short_description,
    whatsapp: config.whatsapp,
    telegram: config.telegram,
    phone: config.phone,
    bkash_number: config.bkash_number,
    nagad_number: config.nagad_number,
    rocket_number: config.rocket_number,
    is_maintenance: Boolean(config.is_maintenance),
    reopen_date: config.reopen_date || null,
    updated_at: new Date().toISOString(),
  };

  // Attempt with extended columns first if provided
  const extendedPayload: Record<string, unknown> = { ...corePayload };
  if (config.facebook !== undefined) extendedPayload.facebook = config.facebook;
  if (config.email !== undefined) extendedPayload.email = config.email;
  if (config.publishing_amount !== undefined) {
    extendedPayload.publishing_amount = Number(config.publishing_amount) || 8500;
  }

  const targetId = config.id ?? 1;

  // Check if row exists
  const { data: existing } = await supabase
    .from("site_config")
    .select("id")
    .eq("id", targetId)
    .maybeSingle();

  let attempt = existing
    ? await supabase
        .from("site_config")
        .update(extendedPayload)
        .eq("id", targetId)
        .select("*")
        .maybeSingle()
    : await supabase
        .from("site_config")
        .insert({ id: targetId, ...extendedPayload })
        .select("*")
        .maybeSingle();

  // Fallback to core columns if extended migration hasn't been applied
  if (attempt.error && /column .* does not exist/i.test(attempt.error.message)) {
    attempt = existing
      ? await supabase
          .from("site_config")
          .update(corePayload)
          .eq("id", targetId)
          .select("*")
          .maybeSingle()
      : await supabase
          .from("site_config")
          .insert({ id: targetId, ...corePayload })
          .select("*")
          .maybeSingle();
  }

  if (attempt.error) {
    return { data: null, error: attempt.error.message };
  }

  return {
    data: attempt.data ? { ...DEFAULT_SITE_CONFIG, ...attempt.data } : null,
    error: null,
  };
}

export async function ensureProfile(user: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): Promise<Profile | null> {
  const { data: existing } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (existing) {
    return existing as Profile;
  }

  const fullName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Client";

  const { data: inserted, error } = await supabase
    .from("profiles")
    .insert({
      id: user.id,
      email: user.email || "",
      full_name: fullName,
      role: "client",
    })
    .select("*")
    .maybeSingle();

  if (error) {
    return null;
  }

  return inserted as Profile;
}

export async function getCurrentUserAndProfile(): Promise<{
  userId: string | null;
  email: string | null;
  profile: Profile | null;
}> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    return { userId: null, email: null, profile: null };
  }

  const profile = await ensureProfile(session.user);
  return {
    userId: session.user.id,
    email: session.user.email ?? null,
    profile,
  };
}

export async function fetchUserProjects(userId: string): Promise<Project[]> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error || !data) return [];
  return data as Project[];
}

export async function fetchAllProjectsForAdmin(): Promise<{
  data: Project[];
  error: string | null;
}> {
  const { data, error } = await supabase
    .from("projects")
    .select("*, profiles(full_name, email)")
    .order("updated_at", { ascending: false });

  if (!error && data) {
    return { data: data as Project[], error: null };
  }

  // Fallback without embedded profile relation if RLS blocks join
  const fallback = await supabase
    .from("projects")
    .select("*")
    .order("updated_at", { ascending: false });

  if (fallback.error) {
    return { data: [], error: fallback.error.message };
  }

  return { data: (fallback.data || []) as Project[], error: null };
}

export async function fetchProjectById(id: string): Promise<Project | null> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;
  return data as Project;
}

export async function fetchProjectMessages(projectId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });

  if (error || !data) return [];
  return data as Message[];
}

export async function sendProjectMessage(
  projectId: string,
  senderId: string,
  message: string
): Promise<{ data: Message | null; error: string | null }> {
  const trimmed = message.trim();
  if (!trimmed) return { data: null, error: "Message cannot be empty." };

  const { data, error } = await supabase
    .from("messages")
    .insert({
      project_id: projectId,
      sender_id: senderId,
      message: trimmed,
    })
    .select("*")
    .maybeSingle();

  if (error) return { data: null, error: error.message };
  return { data: data as Message, error: null };
}

export function savePendingRequestDraft(draft: PendingRequestDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PENDING_REQUEST_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage quota errors
  }
}

export function consumePendingRequestDraft(): PendingRequestDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_REQUEST_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(PENDING_REQUEST_KEY);
    return JSON.parse(raw) as PendingRequestDraft;
  } catch {
    return null;
  }
}

export function peekPendingRequestDraft(): PendingRequestDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_REQUEST_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingRequestDraft;
  } catch {
    return null;
  }
}

export async function captureProjectScreenshots(
  projectId: string,
  liveUrl: string
): Promise<{
  screenshots: string[];
  finalUrl: string;
  storedInSupabase: boolean;
  error: string | null;
}> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    return {
      screenshots: [],
      finalUrl: liveUrl,
      storedInSupabase: false,
      error: "Admin session expired. Please log in again.",
    };
  }

  try {
    const res = await fetch("/api/screenshots/capture", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ projectId, url: liveUrl }),
    });
    const json = (await res.json()) as {
      screenshots?: string[];
      finalUrl?: string;
      storedInSupabase?: boolean;
      error?: string;
    };
    if (!res.ok || !json.screenshots?.length) {
      return {
        screenshots: [],
        finalUrl: liveUrl,
        storedInSupabase: false,
        error: json.error || `Capture failed (HTTP ${res.status})`,
      };
    }
    return {
      screenshots: json.screenshots,
      finalUrl: json.finalUrl || liveUrl,
      storedInSupabase: Boolean(json.storedInSupabase),
      error: null,
    };
  } catch (err) {
    return {
      screenshots: [],
      finalUrl: liveUrl,
      storedInSupabase: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}
