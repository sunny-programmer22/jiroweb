import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { buildProjectUrl } from "@/lib/types";

interface SmsPayload {
  provider?: "bKash" | "Nagad" | "Rocket" | "Unknown";
  sender?: string;
  rawMessage?: string;
  transactionId?: string;
  amount?: number | null;
}

/**
 * Android Companion App — Google Messages SMS Verification Webhook
 *
 * Receives parsed bKash / Nagad / Rocket confirmation SMS messages from the
 * Jiroweb SMS Verifier Android app, logs them into `public.payment_sms_logs`,
 * and automatically matches & publishes any unpaid project with the same TrxID.
 *
 * Required env vars:
 * - NEXT_PUBLIC_SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 * - SMS_WEBHOOK_SECRET
 */
export async function POST(req: NextRequest) {
  const configuredSecret = process.env.SMS_WEBHOOK_SECRET;
  if (!configuredSecret) {
    return NextResponse.json(
      {
        status: "not_configured",
        phase: "android-sms-verification",
        message:
          "SMS_WEBHOOK_SECRET is not set on the server yet. Add it to .env / Vercel env vars and apply migration 20261224000001_complete_features.sql.",
      },
      { status: 501 }
    );
  }

  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${configuredSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: SmsPayload;
  try {
    body = (await req.json()) as SmsPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawMessage = body.rawMessage?.trim() || "";
  const transactionId = body.transactionId?.trim().toUpperCase() || "";
  const provider =
    body.provider === "bKash" ||
    body.provider === "Nagad" ||
    body.provider === "Rocket"
      ? body.provider
      : "Unknown";
  const amount =
    typeof body.amount === "number" && Number.isFinite(body.amount)
      ? body.amount
      : null;

  if (!rawMessage || !transactionId) {
    return NextResponse.json(
      { error: "rawMessage and transactionId are required." },
      { status: 400 }
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      {
        status: "not_configured",
        message:
          "NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.",
      },
      { status: 501 }
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Find any unpaid project matching this transaction ID (case-insensitive)
  const { data: matchedProject } = await supabaseAdmin
    .from("projects")
    .select("*")
    .ilike("transaction_id", transactionId)
    .eq("payment_status", "unpaid")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // 2. Log SMS event into payment_sms_logs (gracefully handle if migration not applied yet)
  const { error: logError } = await supabaseAdmin
    .from("payment_sms_logs")
    .insert({
      provider,
      sender: body.sender || provider,
      raw_message: rawMessage,
      transaction_id: transactionId,
      amount,
      matched_project_id: matchedProject?.id || null,
    });

  // 3. If matched, auto-verify payment, generate live URL, and publish!
  if (matchedProject) {
    const finalUrl =
      matchedProject.final_url || buildProjectUrl(matchedProject.project_name);
    const amountLabel = amount !== null ? ` (৳${amount.toLocaleString()})` : "";
    const congrats = `Congratulations! Your ${provider} payment${amountLabel} (TrxID: ${transactionId}) has been automatically verified via SMS. Your website is now live at ${finalUrl}`;

    const { error: updateError } = await supabaseAdmin
      .from("projects")
      .update({
        payment_status: "verified",
        payment_method: matchedProject.payment_method || provider,
        status: "published",
        final_url: finalUrl,
        admin_reply: congrats,
        updated_at: new Date().toISOString(),
      })
      .eq("id", matchedProject.id);

    if (updateError) {
      return NextResponse.json(
        { error: `Failed to verify project: ${updateError.message}` },
        { status: 500 }
      );
    }

    // Post congratulation message in project chat (attributed to first admin profile if present)
    const { data: adminProfile } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("role", "admin")
      .limit(1)
      .maybeSingle();

    await supabaseAdmin.from("messages").insert({
      project_id: matchedProject.id,
      sender_id: adminProfile?.id || matchedProject.user_id,
      message: congrats,
    });

    return NextResponse.json({
      status: "verified",
      provider,
      transactionId,
      amount,
      projectId: matchedProject.id,
      projectName: matchedProject.project_name,
      finalUrl,
      smsLogged: !logError,
    });
  }

  return NextResponse.json({
    status: "logged_unmatched",
    provider,
    transactionId,
    amount,
    smsLogged: !logError,
    note: logError
      ? `Project not matched and payment_sms_logs returned: ${logError.message}`
      : "SMS logged cleanly. Waiting for a matching client TrxID submission.",
  });
}

export async function GET() {
  return NextResponse.json({
    endpoint: "/api/payments/sms-verify",
    status: process.env.SMS_WEBHOOK_SECRET ? "active" : "needs_secret",
    phase: "android-sms-verification",
    providers: ["bKash", "Nagad", "Rocket"],
  });
}
