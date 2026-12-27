"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { consumePendingRequestDraft, ensureProfile } from "@/lib/data";
import { CyberShell } from "@/components/cyber-shell";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState("Completing sign in...");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    async function handleUser(user: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }) {
      await ensureProfile(user);
      const draft = consumePendingRequestDraft();
      if (draft?.projectName && draft?.description) {
        if (active) setStatus("Submitting your saved project request...");
        const { data: project } = await supabase
          .from("projects")
          .insert({
            user_id: user.id,
            project_name: draft.projectName,
            description: draft.description,
            status: "pending",
          })
          .select("id")
          .maybeSingle();

        if (project?.id) {
          router.replace(`/dashboard/projects/${project.id}`);
          return;
        }
      }
      router.replace("/dashboard");
    }

    async function completeAuth() {
      const url = new URL(window.location.href);
      const oauthError =
        url.searchParams.get("error_description") ||
        url.searchParams.get("error");
      if (oauthError) {
        if (active) {
          setErrorMsg(oauthError);
          setStatus("Google sign-in failed.");
        }
        return;
      }

      // Support PKCE (?code=...) explicitly
      const code = url.searchParams.get("code");
      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          if (active) {
            setErrorMsg(error.message);
            setStatus("Google sign-in failed.");
          }
          return;
        }
        if (data.session?.user) {
          await handleUser(data.session.user);
          return;
        }
      }

      // Support implicit (#access_token=...) or already-hydrated session
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        await handleUser(session.user);
        return;
      }

      // Wait briefly for detectSessionInUrl hash processing
      await new Promise((r) => setTimeout(r, 900));
      const retry = await supabase.auth.getSession();
      if (retry.data.session?.user) {
        await handleUser(retry.data.session.user);
        return;
      }

      if (active) {
        setErrorMsg("Sign-in session was not returned by Supabase.");
        setStatus("Could not complete Google sign-in.");
      }
    }

    void completeAuth();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <CyberShell title="Authenticating">
      <div className="submitted-card" style={{ textAlign: "center" }}>
        {!errorMsg && (
          <LoaderCircle
            size={32}
            className="spin-icon"
            style={{ margin: "0 auto 18px", color: "#8be15b" }}
          />
        )}
        <p className="section-kicker">Jiroweb Auth</p>
        <p>{status}</p>
        {errorMsg && (
          <>
            <p className="form-error" style={{ marginTop: 12 }}>
              {errorMsg}
            </p>
            <Link
              href="/auth?mode=login"
              className="green-action"
              style={{ marginTop: 18 }}
            >
              Back to Login
            </Link>
          </>
        )}
      </div>
    </CyberShell>
  );
}
