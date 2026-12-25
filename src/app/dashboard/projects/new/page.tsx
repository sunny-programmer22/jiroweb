"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  LoaderCircle,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import { CyberShell } from "@/components/cyber-shell";
import { useLanguage } from "@/components/language-provider";
import { MaintenanceNotice } from "@/components/ui";
import { fetchSiteConfig, getCurrentUserAndProfile } from "@/lib/data";
import { supabase } from "@/lib/supabase/client";
import {
  buildDisplayHost,
  DEFAULT_SITE_CONFIG,
  formatPhoneLink,
  formatTelegramLink,
  formatWhatsappLink,
  isSiteInMaintenance,
  type SiteConfig,
} from "@/lib/types";

export default function NewProjectPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [userId, setUserId] = useState<string | null>(null);
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [projectName, setProjectName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdId, setCreatedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const [{ userId: uid }, siteConfig] = await Promise.all([
        getCurrentUserAndProfile(),
        fetchSiteConfig(),
      ]);
      if (!active) return;
      if (!uid) {
        router.replace("/auth?mode=signup");
        return;
      }
      setUserId(uid);
      setConfig(siteConfig);
    }
    load();
    return () => {
      active = false;
    };
  }, [router]);

  const maintenanceActive = isSiteInMaintenance(config);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("projectName") || "").trim();
    const description = String(form.get("description") || "").trim();
    if (!name || !description) {
      setError("Please provide both a project name and description.");
      return;
    }

    setSubmitting(true);
    const { data, error: insertError } = await supabase
      .from("projects")
      .insert({
        user_id: userId,
        project_name: name,
        description,
        status: "pending",
      })
      .select("id")
      .maybeSingle();

    setSubmitting(false);

    if (insertError || !data) {
      setError(insertError?.message || "Failed to save your project request.");
      return;
    }

    // Record initial description in messages table for unified chat history
    await supabase.from("messages").insert({
      project_id: data.id,
      sender_id: userId,
      message: description,
    });

    setCreatedId(data.id);
  }

  return (
    <CyberShell title="New project request">
      <div className="form-page">
        <Link href="/dashboard" className="back-link">
          <ArrowLeft size={15} /> {t.backWorkspace}
        </Link>

        {maintenanceActive ? (
          <MaintenanceNotice reopenDate={config.reopen_date} fullScreen />
        ) : createdId ? (
          <div className="submitted-card">
            <div className="success-glyph">
              <Check size={23} />
            </div>
            <p className="section-kicker">{t.requestReceived}</p>
            <h1>
              Your idea is
              <br />
              <em>in good hands.</em>
            </h1>
            <p>
              We saved your request as <strong>{t.statusPending}</strong>. Preview
              URL: <strong>{buildDisplayHost(projectName)}</strong>.
            </p>
            <Link
              className="green-action"
              href={`/dashboard/projects/${createdId}`}
            >
              {t.dashOpenProject} <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <section className="request-layout">
            <div className="request-intro">
              <p className="section-kicker">New web request</p>
              <h1>
                Start with
                <br />
                <em>the idea.</em>
              </h1>
              <p>
                It does not need to be polished. Tell us what you want to make
                and we will help turn it into a clear plan.
              </p>
              <div className="request-contact">
                <span>Prefer to talk?</span>
                <a href={formatPhoneLink(config.phone)}>
                  <Phone size={14} /> {t.dashCallUs}
                </a>
                <a
                  href={formatWhatsappLink(config.whatsapp)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle size={14} /> WhatsApp
                </a>
                <a
                  href={formatTelegramLink(config.telegram)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Send size={14} /> Telegram
                </a>
                {config.facebook && (
                  <a href={config.facebook} target="_blank" rel="noreferrer">
                    <ExternalLink size={13} /> Facebook
                  </a>
                )}
              </div>
            </div>

            <form className="request-form-panel" onSubmit={submit}>
              <label>
                {t.fieldProjectName}
                <input
                  required
                  name="projectName"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. Noya Coffee House"
                />
              </label>
              {projectName.trim() && (
                <p className="project-url-preview" style={{ marginTop: -8 }}>
                  URL preview: {buildDisplayHost(projectName)}
                </p>
              )}
              <label>
                {t.fieldIdea}
                <textarea
                  required
                  name="description"
                  rows={8}
                  placeholder="What is the idea? Who is it for? What should the website help you do?"
                />
              </label>
              <div className="form-help">
                <span>Be as specific or as rough as you like.</span>
                <span>We will ask the next question.</span>
              </div>
              {error && <p className="form-error">{error}</p>}
              <button
                className="green-action full-action"
                type="submit"
                disabled={submitting || !userId}
              >
                {submitting ? (
                  <LoaderCircle size={16} className="spin-icon" />
                ) : null}
                {t.sendRequest} <ArrowRight size={17} />
              </button>
            </form>
          </section>
        )}
      </div>
    </CyberShell>
  );
}
