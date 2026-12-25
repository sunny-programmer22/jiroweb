"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { consumePendingRequestDraft, ensureProfile } from "@/lib/data";
import { CyberShell } from "@/components/cyber-shell";
import { LoaderCircle } from "lucide-react";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState("Completing sign in...");

  useEffect(() => {
    let active = true;

    async function completeAuth() {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error || !session?.user) {
        // Attempt short wait for URL hash/code exchange
        await new Promise((r) => setTimeout(r, 800));
        const retry = await supabase.auth.getSession();
        if (!retry.data.session?.user) {
          if (active) {
            setStatus("Sign-in session not found. Redirecting to login...");
            setTimeout(() => router.replace("/auth?mode=login"), 1200);
          }
          return;
        }
        await handleUser(retry.data.session.user);
        return;
      }

      await handleUser(session.user);
    }

    async function handleUser(user: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }) {
      await ensureProfile(user);
      const draft = consumePendingRequestDraft();
      if (draft?.projectName && draft?.description) {
        setStatus("Submitting your saved project request...");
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

    completeAuth();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <CyberShell title="Authenticating">
      <div className="submitted-card" style={{ textAlign: "center" }}>
        <LoaderCircle
          size={32}
          className="spin-icon"
          style={{ margin: "0 auto 18px", color: "#8be15b" }}
        />
        <p className="section-kicker">Jiroweb Auth</p>
        <p>{status}</p>
      </div>
    </CyberShell>
  );
}
