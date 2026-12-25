"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { CyberShell } from "@/components/cyber-shell";
import { useLanguage } from "@/components/language-provider";
import {
  consumePendingRequestDraft,
  ensureProfile,
  peekPendingRequestDraft,
} from "@/lib/data";
import { supabase } from "@/lib/supabase/client";

function AuthContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useLanguage();
  const [mode, setMode] = useState<"signup" | "login">(
    params.get("mode") === "login" ? "login" : "signup"
  );
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingName, setPendingName] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      if (session?.user) {
        router.replace("/dashboard");
        return;
      }
      const draft = peekPendingRequestDraft();
      if (draft) {
        setHasDraft(true);
        if (draft.name) setPendingName(draft.name);
        if (draft.email) setPendingEmail(draft.email);
      }
    });
    return () => {
      active = false;
    };
  }, [router]);

  async function finalizeAfterLogin(user: {
    id: string;
    email?: string;
    user_metadata?: Record<string, unknown>;
  }) {
    await ensureProfile(user);
    const draft = consumePendingRequestDraft();
    if (draft?.projectName && draft?.description) {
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
        router.push(`/dashboard/projects/${project.id}`);
        return;
      }
    }
    router.push("/dashboard");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const confirmPassword = String(form.get("confirmPassword") || "");

    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data.session?.user) {
          await finalizeAfterLogin(data.session.user);
          return;
        }

        // Email confirmation may be enabled on Supabase
        setNotice(
          "Account created! Please verify your email address from your inbox, then log in."
        );
        setMode("login");
      } else {
        const { data, error: signInError } =
          await supabase.auth.signInWithPassword({
            email,
            password,
          });

        if (signInError) {
          setError(signInError.message);
          return;
        }

        if (data.user) {
          await finalizeAfterLogin(data.user);
        }
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleLogin() {
    setError("");
    setBusy(true);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (oauthError) {
      setError(oauthError.message);
      setBusy(false);
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-intro">
        <Link className="back-link" href="/">
          <ArrowLeft size={15} /> {t.backHome}
        </Link>
        <p className="section-kicker">{t.authKicker}</p>
        <h1>
          {mode === "signup" ? (
            <>
              Build your
              <br />
              <em>first project.</em>
            </>
          ) : (
            <>
              Welcome
              <br />
              <em>back.</em>
            </>
          )}
        </h1>
        <p>{t.authSignupDesc}</p>
        {hasDraft && (
          <div className="sms-future-note" style={{ maxWidth: 380 }}>
            <Check size={15} />
            <span>
              Your homepage project request is saved. Create an account or log in
              to submit it automatically.
            </span>
          </div>
        )}
        <div className="auth-points">
          <span>
            <Check size={14} /> {t.authPoint1}
          </span>
          <span>
            <Check size={14} /> {t.authPoint2}
          </span>
          <span>
            <Check size={14} /> {t.authPoint3}
          </span>
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-tabs">
          <button
            type="button"
            className={mode === "signup" ? "active" : ""}
            onClick={() => {
              setMode("signup");
              setError("");
              setNotice("");
            }}
          >
            {t.authSignupTab}
          </button>
          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => {
              setMode("login");
              setError("");
              setNotice("");
            }}
          >
            {t.authLoginTab}
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <h2>{mode === "signup" ? t.authSignupTitle : t.authLoginTitle}</h2>
          {mode === "signup" && (
            <label>
              {t.fieldName}
              <input
                name="name"
                required
                defaultValue={pendingName}
                placeholder="e.g. Ayesha Rahman"
              />
            </label>
          )}
          <label>
            {t.fieldEmail}
            <input
              name="email"
              type="email"
              required
              defaultValue={pendingEmail}
              placeholder="you@example.com"
            />
          </label>
          <label>
            {t.fieldPassword}
            <span className="input-wrap">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </label>
          {mode === "signup" && (
            <label>
              {t.fieldConfirmPassword}
              <input
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                placeholder="Repeat password"
              />
            </label>
          )}
          {error && <p className="form-error">{error}</p>}
          {notice && <p className="form-success">{notice}</p>}
          <button
            className="green-action full-action"
            type="submit"
            disabled={busy}
          >
            {busy ? (
              <LoaderCircle size={15} className="spin-icon" />
            ) : (
              <LockKeyhole size={15} />
            )}
            {mode === "signup" ? t.authSignupTab : t.authLoginTab}
          </button>
        </form>

        <div className="or-divider">
          <span />
          {t.authOr}
          <span />
        </div>

        <button
          type="button"
          className="google-button"
          disabled={busy}
          onClick={handleGoogleLogin}
        >
          {t.authGoogle} <span>G</span>
        </button>
      </div>
    </section>
  );
}

export default function AuthPage() {
  return (
    <CyberShell title="Secure client access">
      <Suspense
        fallback={
          <div className="submitted-card" style={{ textAlign: "center" }}>
            Loading...
          </div>
        }
      >
        <AuthContent />
      </Suspense>
    </CyberShell>
  );
}
