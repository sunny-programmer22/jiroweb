"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ExternalLink,
  LoaderCircle,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import { CyberShell } from "@/components/cyber-shell";
import { useLanguage } from "@/components/language-provider";
import {
  EmptyProjects,
  MaintenanceNotice,
  StatusBadge,
  StepTimeline,
} from "@/components/ui";
import {
  fetchSiteConfig,
  fetchUserProjects,
  getCurrentUserAndProfile,
} from "@/lib/data";
import {
  buildDisplayHost,
  DEFAULT_SITE_CONFIG,
  formatPhoneLink,
  formatRelativeDate,
  formatTelegramLink,
  formatWhatsappLink,
  isSiteInMaintenance,
  type Profile,
  type Project,
  type SiteConfig,
} from "@/lib/types";

export default function DashboardPage() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);

  useEffect(() => {
    let active = true;

    async function load() {
      const [{ userId, profile: userProfile }, siteConfig] = await Promise.all([
        getCurrentUserAndProfile(),
        fetchSiteConfig(),
      ]);

      if (!active) return;

      if (!userId) {
        router.replace("/auth?mode=login");
        return;
      }

      setProfile(userProfile);
      setConfig(siteConfig);

      const userProjects = await fetchUserProjects(userId);
      if (active) {
        setProjects(userProjects);
        setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [router]);

  const maintenanceActive = isSiteInMaintenance(config);
  const firstName = profile?.full_name?.split(" ")[0] || "";
  const featured = projects[0] || null;

  return (
    <CyberShell title="Client workspace">
      <div className="dashboard-page">
        {maintenanceActive && (
          <MaintenanceNotice reopenDate={config.reopen_date} />
        )}

        <div className="page-heading">
          <div>
            <p className="section-kicker">
              {language === "BN"
                ? `স্বাগতম${firstName ? `, ${firstName}` : ""}`
                : `Welcome${firstName ? `, ${firstName}` : ""}`}
            </p>
            <h1>{t.dashTitle}</h1>
            <p>{t.dashSubtitle}</p>
          </div>
          {!maintenanceActive && (
            <Link className="green-action" href="/dashboard/projects/new">
              {projects.length === 0 ? t.createFirstProject : t.dashNewProject}{" "}
              <ArrowRight size={17} />
            </Link>
          )}
        </div>

        {loading ? (
          <div className="submitted-card" style={{ textAlign: "center" }}>
            <LoaderCircle
              size={28}
              className="spin-icon"
              style={{ margin: "0 auto 14px", color: "#8be15b" }}
            />
            <p>{t.loading}</p>
          </div>
        ) : projects.length === 0 ? (
          <EmptyProjects />
        ) : (
          <div className="dashboard-grid">
            <section className="project-list-panel">
              <div className="panel-heading">
                <h2>{t.dashYourProjects}</h2>
                <span>{projects.length} total</span>
              </div>
              {projects.map((project, index) => (
                <Link
                  key={project.id}
                  className="project-list-card"
                  href={`/dashboard/projects/${project.id}`}
                >
                  <div className="project-card-top">
                    <span className="project-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <StatusBadge status={project.status} />
                  </div>
                  <h3>{project.project_name}</h3>
                  <p>{project.description}</p>
                  <span className="project-url-preview">
                    {project.status === "published" && project.final_url
                      ? project.final_url
                      : buildDisplayHost(project.project_name)}
                  </span>
                  <div className="project-date">
                    <span>
                      {formatRelativeDate(project.updated_at, language)}
                    </span>
                    {project.payment_status === "verified" && (
                      <span>· Payment verified</span>
                    )}
                    {project.transaction_id &&
                      project.payment_status === "unpaid" && (
                        <span>· TxID submitted</span>
                      )}
                  </div>
                </Link>
              ))}
            </section>

            <aside className="workspace-side">
              {featured && (
                <div className="progress-panel">
                  <div className="panel-heading">
                    <h2>{t.dashCurrentProgress}</h2>
                    <span>01</span>
                  </div>
                  <h3>{featured.project_name}</h3>
                  <StepTimeline status={featured.status} />
                  <p className="side-note">
                    {featured.admin_reply ||
                      (featured.status === "question"
                        ? featured.admin_question
                        : featured.status === "completed"
                        ? t.preparedDesc
                        : featured.status === "published"
                        ? t.publishedKicker
                        : "Your request is saved. The Jiroweb team will reply shortly.")}
                  </p>
                  <Link
                    className="text-action"
                    href={`/dashboard/projects/${featured.id}`}
                  >
                    {t.dashOpenProject} <ArrowRight size={15} />
                  </Link>
                </div>
              )}

              <div className="contact-panel">
                <p className="section-kicker">{t.dashNeedToTalk}</p>
                <h3>{t.dashOneMessageAway}</h3>
                <div className="contact-links">
                  <a href={formatPhoneLink(config.phone)}>
                    <Phone size={15} /> {t.dashCallUs}
                  </a>
                  <a
                    href={formatWhatsappLink(config.whatsapp)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle size={15} /> WhatsApp
                  </a>
                  <a
                    href={formatTelegramLink(config.telegram)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Send size={15} /> Telegram
                  </a>
                  {config.facebook && (
                    <a href={config.facebook} target="_blank" rel="noreferrer">
                      <ExternalLink size={14} /> Facebook
                    </a>
                  )}
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </CyberShell>
  );
}
