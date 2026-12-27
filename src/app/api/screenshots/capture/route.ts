import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function isDisallowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }
  // Basic private IPv4 SSRF protection
  if (/^127\./.test(host)) return true;
  if (/^10\./.test(host)) return true;
  if (/^192\.168\./.test(host)) return true;
  if (/^169\.254\./.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return true;
  return false;
}

function normalizeLiveUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (isDisallowedHost(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

async function fetchMicrolinkScreenshotUrl(
  targetUrl: string,
  device: "desktop" | "mobile"
): Promise<string | null> {
  const params = new URLSearchParams({
    url: targetUrl,
    screenshot: "true",
    meta: "false",
    "viewport.width": device === "desktop" ? "1440" : "390",
    "viewport.height": device === "desktop" ? "900" : "844",
    "viewport.isMobile": device === "mobile" ? "true" : "false",
    "viewport.deviceScaleFactor": device === "mobile" ? "2" : "1",
    waitForTimeout: "1500",
  });

  try {
    const res = await fetch(`https://api.microlink.io/?${params.toString()}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      status?: string;
      data?: { screenshot?: { url?: string } };
    };
    return json?.data?.screenshot?.url || null;
  } catch {
    return null;
  }
}

function buildThumIoFallback(
  targetUrl: string,
  device: "desktop" | "mobile"
): string {
  const encoded = targetUrl.replace(/ /g, "%20");
  return device === "desktop"
    ? `https://image.thum.io/get/width/1280/crop/800/noanimate/${encoded}`
    : `https://image.thum.io/get/width/390/crop/844/noanimate/${encoded}`;
}

async function uploadToSupabaseStorage(
  supabaseAdmin: SupabaseClient,
  projectId: string,
  device: "desktop" | "mobile",
  sourceImageUrl: string
): Promise<string | null> {
  try {
    const imgRes = await fetch(sourceImageUrl, {
      signal: AbortSignal.timeout(15_000),
    });
    if (!imgRes.ok) return null;
    const contentType = imgRes.headers.get("content-type") || "image/png";
    if (!contentType.startsWith("image/")) return null;
    const buffer = Buffer.from(await imgRes.arrayBuffer());
    if (buffer.byteLength < 1000) return null;

    const ext = contentType.includes("jpeg")
      ? "jpg"
      : contentType.includes("webp")
      ? "webp"
      : "png";
    const filePath = `${projectId}/${device}-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from("screenshots")
      .upload(filePath, buffer, {
        contentType,
        upsert: true,
      });

    if (uploadError) return null;

    const { data: pubData } = supabaseAdmin.storage
      .from("screenshots")
      .getPublicUrl(filePath);
    return pubData?.publicUrl || null;
  } catch {
    return null;
  }
}

/**
 * Admin-only Backend Auto-Screenshot Capture
 *
 * Accepts { projectId, url }, captures both Desktop (1440x900) and Mobile
 * (390x844) screenshots on the backend, stores them in Supabase Storage when
 * available (or uses the captured public HTTPS URL as fallback), and saves
 * `projects.screenshots` + `projects.final_url`.
 */
export async function POST(req: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !anonKey) {
    return NextResponse.json(
      { error: "Supabase environment variables are missing." },
      { status: 500 }
    );
  }

  // Verify caller is an authenticated admin
  const authHeader = req.headers.get("authorization") || "";
  const accessToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabaseUserClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });

  const {
    data: { user },
    error: userError,
  } = await supabaseUserClient.auth.getUser(accessToken);

  if (userError || !user) {
    return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  }

  const db = createClient(supabaseUrl, serviceRoleKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: serviceRoleKey
      ? undefined
      : { headers: { Authorization: `Bearer ${accessToken}` } },
  });

  const { data: profile } = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return NextResponse.json(
      { error: "Admin role required to capture screenshots." },
      { status: 403 }
    );
  }

  let body: { projectId?: string; url?: string };
  try {
    body = (await req.json()) as { projectId?: string; url?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const projectId = body.projectId?.trim() || "";
  const normalizedUrl = normalizeLiveUrl(body.url || "");

  if (!projectId || !normalizedUrl) {
    return NextResponse.json(
      { error: "Valid projectId and public http(s) URL are required." },
      { status: 400 }
    );
  }

  // Capture desktop & mobile screenshots in parallel
  const [rawDesktop, rawMobile] = await Promise.all([
    fetchMicrolinkScreenshotUrl(normalizedUrl, "desktop"),
    fetchMicrolinkScreenshotUrl(normalizedUrl, "mobile"),
  ]);

  const desktopSource = rawDesktop || buildThumIoFallback(normalizedUrl, "desktop");
  const mobileSource = rawMobile || buildThumIoFallback(normalizedUrl, "mobile");

  // Upload captured images into Supabase Storage if service role key & bucket exist
  let storedDesktop: string | null = null;
  let storedMobile: string | null = null;
  if (serviceRoleKey) {
    [storedDesktop, storedMobile] = await Promise.all([
      uploadToSupabaseStorage(db, projectId, "desktop", desktopSource),
      uploadToSupabaseStorage(db, projectId, "mobile", mobileSource),
    ]);
  }

  const desktopUrl = storedDesktop || desktopSource;
  const mobileUrl = storedMobile || mobileSource;
  const screenshots = [desktopUrl, mobileUrl];

  const { error: updateError } = await db
    .from("projects")
    .update({
      final_url: normalizedUrl,
      screenshots,
      updated_at: new Date().toISOString(),
    })
    .eq("id", projectId);

  if (updateError) {
    return NextResponse.json(
      { error: `Captured screenshots but failed to save: ${updateError.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    finalUrl: normalizedUrl,
    desktopUrl,
    mobileUrl,
    screenshots,
    storedInSupabase: Boolean(storedDesktop || storedMobile),
    source: rawDesktop || rawMobile ? "microlink" : "thum.io",
  });
}
