"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  Globe2,
  Menu,
  MessageCircle,
  Phone,
  Send,
  User,
  X,
} from "lucide-react";
import { PerspectiveDots } from "@/components/cyber-shell";
import { AccountMenu } from "@/components/account-menu";
import { HeroShapes } from "@/components/hero-shapes";
import { useLanguage } from "@/components/language-provider";
import { MaintenanceNotice } from "@/components/ui";
import {
  fetchSiteConfig,
  savePendingRequestDraft,
} from "@/lib/data";
import { supabase } from "@/lib/supabase/client";
import {
  DEFAULT_SITE_CONFIG,
  formatPhoneLink,
  formatTelegramLink,
  formatWhatsappLink,
  isSiteInMaintenance,
  type Project,
  type SiteConfig,
} from "@/lib/types";

function Wordmark() {
  return (
    <div className="hero-wordmark" aria-label="jiroweb.online">
      <span className="wordmark-main">
        <span className="wordmark-j">j</span>irowe
        <span className="wordmark-b-slot">
          <span className="wordmark-b">b</span>
          <span className="wordmark-b-cursor" aria-hidden="true" />
        </span>
      </span>
      <span className="wordmark-com">.online</span>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const { language, toggleLanguage, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showRequest, setShowRequest] = useState(false);
  const [submittedProjectId, setSubmittedProjectId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [featuredProjects, setFeaturedProjects] = useState<Project[]>([]);
  const [typedText, setTypedText] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      const [siteConfig, sessionRes] = await Promise.all([
        fetchSiteConfig(),
        supabase.auth.getSession(),
      ]);
      if (!active) return;
      setConfig(siteConfig);

      const session = sessionRes.data.session;
      if (session?.user) {
        setUserId(session.user.id);
        setUserEmail(session.user.email ?? null);
        setUserName(
          (session.user.user_metadata?.full_name as string | undefined) ||
            (session.user.user_metadata?.name as string | undefined) ||
            null
        );
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, full_name")
          .eq("id", session.user.id)
          .maybeSingle();
        if (active && profile) {
          setIsAdmin(profile.role === "admin");
          if (profile.full_name) setUserName(profile.full_name);
        }
      }

      // Load published projects for "Our best projects" showcase if accessible
      const { data: pub } = await supabase
        .from("projects")
        .select("*")
        .eq("status", "published")
        .order("updated_at", { ascending: false })
        .limit(2);
      if (active && pub && pub.length > 0) {
        setFeaturedProjects(pub as Project[]);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const descriptionSource =
    language === "BN"
      ? "আপনার ভাবনাকে একটি সুন্দর, দ্রুত এবং স্মরণীয় ওয়েবসাইটে রূপ দিই।"
      : config.short_description || DEFAULT_SITE_CONFIG.short_description;

  useEffect(() => {
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setTypedText(descriptionSource.slice(0, index));
      if (index >= descriptionSource.length) {
        window.clearInterval(timer);
      }
    }, 28);
    return () => window.clearInterval(timer);
  }, [descriptionSource]);

  const maintenanceActive = isSiteInMaintenance(config);

  async function handleRequestSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestError("");
    const form = new FormData(event.currentTarget);
    const projectName = String(form.get("projectName") || "").trim();
    const description = String(form.get("description") || "").trim();
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();

    if (!projectName || !description) {
      setRequestError("Please fill in your project name and idea.");
      return;
    }

    if (!userId) {
      savePendingRequestDraft({ projectName, description, name, email });
      setShowRequest(false);
      router.push("/auth?mode=signup&pending=1");
      return;
    }

    setSubmitting(true);
    const { data, error } = await supabase
      .from("projects")
      .insert({
        user_id: userId,
        project_name: projectName,
        description,
        status: "pending",
      })
      .select("id")
      .maybeSingle();

    setSubmitting(false);

    if (error || !data) {
      setRequestError(
        error?.message || "Could not submit your request. Please try again."
      );
      return;
    }

    setSubmittedProjectId(data.id);
  }

  return (
    <main className="dark-site" id="top">
      <PerspectiveDots className="reactive-dots" />
      <div className="ambient-orb ambient-orb-one" aria-hidden="true" />
      <div className="ambient-orb ambient-orb-two" aria-hidden="true" />

      <header className="dark-nav">
        <a href="#top" className="mini-brand">
          <span className="wordmark-j">j</span>irowe
          <span className="mini-b-slot">
            <b>b</b>
            <i aria-hidden="true" />
          </span>
          <span className="mini-com">.online</span>
        </a>
        <nav className="dark-nav-links" aria-label="Main">
          <a href="#services">{t.navServices}</a>
          <a href="#projects">{t.navProjects}</a>
          <a href="#process">{t.navProcess}</a>
          {userId && <Link href="/dashboard">{t.navDashboard}</Link>}
          {isAdmin && <Link href="/admin">{t.navAdmin}</Link>}
        </nav>
        <div className="dark-nav-actions">
          <button
            type="button"
            className="dark-language"
            onClick={toggleLanguage}
            aria-label="Switch language"
          >
            <Globe2 size={13} /> {language === "EN" ? "বাং" : "EN"}
          </button>
          {userId ? (
            <AccountMenu
              name={userName}
              email={userEmail}
              isAdmin={isAdmin}
              onSignedOut={() => {
                setUserId(null);
                setUserEmail(null);
                setUserName(null);
                setIsAdmin(false);
              }}
            />
          ) : (
            <Link href="/auth?mode=login" className="outline-button compact-button">
              <User size={13} /> {t.navLogin}
            </Link>
          )}
          <button
            type="button"
            className="dark-menu-button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {menuOpen && (
          <div className="dark-mobile-menu">
            <a href="#services" onClick={() => setMenuOpen(false)}>
              {t.navServices}
            </a>
            <a href="#projects" onClick={() => setMenuOpen(false)}>
              {t.navProjects}
            </a>
            <a href="#process" onClick={() => setMenuOpen(false)}>
              {t.navProcess}
            </a>
            <Link href="/dashboard" onClick={() => setMenuOpen(false)}>
              {t.navDashboard}
            </Link>
            {userId && (
              <Link href="/profile" onClick={() => setMenuOpen(false)}>
                {language === "BN" ? "প্রোফাইল ও সেটিংস" : "Profile & Settings"}
              </Link>
            )}
            {isAdmin && (
              <Link href="/admin" onClick={() => setMenuOpen(false)}>
                {t.navAdmin}
              </Link>
            )}
            <button
              type="button"
              className="mobile-link"
              onClick={() => {
                toggleLanguage();
                setMenuOpen(false);
              }}
            >
              <Globe2 size={14} /> {language === "EN" ? "বাংলা" : "English"}
            </button>
            {userId && (
              <button
                type="button"
                className="mobile-link"
                onClick={async () => {
                  setMenuOpen(false);
                  await supabase.auth.signOut();
                  setUserId(null);
                  setUserEmail(null);
                  setUserName(null);
                  setIsAdmin(false);
                }}
              >
                {t.navLogout}
              </button>
            )}
            <Link
              href={userId ? "/dashboard/projects/new" : "/auth?mode=login"}
              className="green-button compact-button"
              onClick={() => setMenuOpen(false)}
            >
              {userId ? t.createFirstProject : t.navLogin}
            </Link>
          </div>
        )}
      </header>

      {maintenanceActive && (
        <div style={{ padding: "0 24px" }}>
          <MaintenanceNotice reopenDate={config.reopen_date} />
        </div>
      )}

      <section className="dark-hero">
        <HeroShapes />
        <div className="hero-topline">
          <span className="live-indicator" />
          <span>
            {maintenanceActive ? t.maintenanceActiveBadge : t.acceptingProjects}
          </span>
          <span className="topline-rule" />
          <span>Dhaka / Worldwide</span>
        </div>

        <Wordmark />

        <p className="hero-slogan">{config.slogan || DEFAULT_SITE_CONFIG.slogan}</p>

        <div className="hero-underword">
          <p className="typing-block">
            {typedText}
            <span className="typing-cursor" aria-hidden="true" />
          </p>
        </div>

        <div className="hero-cta-row">
          <button
            type="button"
            className="green-button hero-button"
            disabled={maintenanceActive}
            onClick={() => {
              setSubmittedProjectId(null);
              setRequestError("");
              setShowRequest(true);
            }}
          >
            {userId ? t.createFirstProject : t.getStarted}{" "}
            <ArrowUpRight size={17} />
          </button>
          {userId ? (
            <Link href="/dashboard" className="outline-button hero-button">
              {t.navDashboard}
            </Link>
          ) : (
            <Link href="/auth?mode=login" className="outline-button hero-button">
              <User size={15} /> {t.navLogin}
            </Link>
          )}
        </div>

        <div className="hero-bottom-note">
          <span>{t.heroScroll}</span>
          <span className="scroll-line" />
          <span>bKash · Nagad · Rocket</span>
        </div>
      </section>

      <section className="dark-section service-section" id="services">
        <div className="section-kicker">{t.whatWeMake}</div>
        <div className="section-lead">
          <h2>
            {t.servicesTitleA}
            <br />
            <em>{t.servicesTitleB}</em>
          </h2>
          <p>{t.servicesLead}</p>
        </div>
        <div className="service-grid">
          <article>
            <span className="service-symbol">01</span>
            <h3>{t.service1Title}</h3>
            <p>{t.service1Desc}</p>
          </article>
          <article>
            <span className="service-symbol">02</span>
            <h3>{t.service2Title}</h3>
            <p>{t.service2Desc}</p>
          </article>
          <article>
            <span className="service-symbol">03</span>
            <h3>{t.service3Title}</h3>
            <p>{t.service3Desc}</p>
          </article>
        </div>
      </section>

      <section className="dark-section project-section" id="projects">
        <div className="section-kicker">{t.bestProjects}</div>
        <div className="project-heading">
          <h2>
            {t.projectsTitleA}
            <br />
            <em>{t.projectsTitleB}</em>
          </h2>
          <Link href="/dashboard" className="text-arrow">
            {t.seeAll} <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="project-showcase">
          {featuredProjects.length >= 2 ? (
            featuredProjects.map((proj, idx) => (
              <a
                key={proj.id}
                href={proj.final_url || "#"}
                target={proj.final_url ? "_blank" : undefined}
                rel={proj.final_url ? "noreferrer" : undefined}
                className={`project-card ${
                  idx === 0 ? "project-card-one" : "project-card-two"
                }`}
              >
                <span>{proj.project_name}</span>
                <strong>
                  {proj.project_name.split(" ").slice(0, 2).join(" ")}
                  <br />
                  <em>live now.</em>
                </strong>
                <small>{proj.final_url || proj.description.slice(0, 48)}</small>
              </a>
            ))
          ) : (
            <>
              <div className="project-card project-card-one">
                <span>Noya Atelier</span>
                <strong>
                  made slowly
                  <br />
                  <em>for you.</em>
                </strong>
                <small>Brand and e-commerce</small>
              </div>
              <div className="project-card project-card-two">
                <span>Atlas House</span>
                <strong>
                  stay a little
                  <br />
                  <em>longer.</em>
                </strong>
                <small>Hospitality and booking</small>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="dark-section process-section" id="process">
        <div className="process-copy">
          <div className="section-kicker">{t.processKicker}</div>
          <h2>
            {t.processTitleA}
            <br />
            <em>{t.processTitleB}</em>
          </h2>
          <p>{t.processLead}</p>
          <button
            type="button"
            className="green-button"
            disabled={maintenanceActive}
            onClick={() => {
              setSubmittedProjectId(null);
              setRequestError("");
              setShowRequest(true);
            }}
          >
            {userId ? t.createFirstProject : t.getStarted}{" "}
            <ArrowUpRight size={17} />
          </button>
        </div>
        <div className="process-steps">
          <div>
            <span>01</span>
            <h3>{t.step1Title}</h3>
            <p>{t.step1Desc}</p>
          </div>
          <div>
            <span>02</span>
            <h3>{t.step2Title}</h3>
            <p>{t.step2Desc}</p>
          </div>
          <div>
            <span>03</span>
            <h3>{t.step3Title}</h3>
            <p>{t.step3Desc}</p>
          </div>
        </div>
      </section>

      <section className="dark-cta">
        <div className="cta-grid-lines" aria-hidden="true" />
        <div className="section-kicker">{t.ctaKicker}</div>
        <h2>
          {t.ctaTitleA}
          <br />
          <em>{t.ctaTitleB}</em>
        </h2>
        <button
          type="button"
          className="green-button hero-button"
          disabled={maintenanceActive}
          onClick={() => {
            setSubmittedProjectId(null);
            setRequestError("");
            setShowRequest(true);
          }}
        >
          {userId ? t.createFirstProject : t.getStarted}{" "}
          <ArrowUpRight size={18} />
        </button>
      </section>

      <footer className="dark-footer">
        <div>
          <a href="#top" className="footer-brand">
            jiroweb<span>.online</span>
          </a>
          <p>{config.slogan || DEFAULT_SITE_CONFIG.slogan}</p>
        </div>
        <div className="footer-contact">
          <a href={`mailto:${config.email || "hello@jiroweb.online"}`}>
            {config.email || "hello@jiroweb.online"}
          </a>
          <a href={formatPhoneLink(config.phone)}>{config.phone}</a>
          <div className="social-links">
            <a
              href={config.facebook || "https://facebook.com"}
              target="_blank"
              rel="noreferrer"
            >
              Facebook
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
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Jiroweb</span>
          <span>Built in Bangladesh</span>
          <span>
            <Globe2 size={14} /> EN / বাংলা
          </span>
        </div>
      </footer>

      <div className="contact-dock" aria-label="Contact options">
        <a href={formatPhoneLink(config.phone)} aria-label="Call Jiroweb">
          <Phone size={16} />
        </a>
        <a
          href={formatWhatsappLink(config.whatsapp)}
          target="_blank"
          rel="noreferrer"
          aria-label="WhatsApp Jiroweb"
        >
          <MessageCircle size={16} />
        </a>
        <a
          href={formatTelegramLink(config.telegram)}
          target="_blank"
          rel="noreferrer"
          aria-label="Telegram Jiroweb"
        >
          <Send size={16} />
        </a>
      </div>

      {showRequest && (
        <div
          className="dark-modal-backdrop"
          onClick={() => setShowRequest(false)}
        >
          <div
            className="dark-request-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="request-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="dark-modal-close"
              onClick={() => setShowRequest(false)}
              aria-label={t.close}
            >
              <X size={19} />
            </button>

            {!submittedProjectId ? (
              <>
                <div className="section-kicker">{t.requestModalKicker}</div>
                <h2 id="request-title">
                  {t.requestModalTitleA}
                  <br />
                  <em>{t.requestModalTitleB}</em>
                </h2>
                <p>{t.requestModalDesc}</p>
                <form onSubmit={handleRequestSubmit}>
                  {!userId && (
                    <>
                      <label>
                        {t.fieldName}
                        <input
                          name="name"
                          required
                          defaultValue={userName || ""}
                          placeholder="e.g. Ayesha Rahman"
                        />
                      </label>
                      <label>
                        {t.fieldEmail}
                        <input
                          name="email"
                          type="email"
                          required
                          defaultValue={userEmail || ""}
                          placeholder="you@example.com"
                        />
                      </label>
                    </>
                  )}
                  <label>
                    {t.fieldProjectName}
                    <input
                      name="projectName"
                      required
                      placeholder="e.g. Noya Coffee House"
                    />
                  </label>
                  <label>
                    {t.fieldIdea}
                    <textarea
                      name="description"
                      rows={4}
                      required
                      placeholder="What is the idea? Who is it for? What should the website do?"
                    />
                  </label>
                  {requestError && <p className="form-error">{requestError}</p>}
                  <button
                    className="green-button"
                    type="submit"
                    disabled={submitting}
                  >
                    {submitting ? t.loading : t.sendRequest}{" "}
                    <Send size={15} />
                  </button>
                </form>
              </>
            ) : (
              <div className="request-success">
                <div>
                  <Check size={22} />
                </div>
                <h2>{t.requestReceived}</h2>
                <p>{t.requestReceivedDesc}</p>
                <div className="hero-cta-row" style={{ marginTop: 18 }}>
                  <Link
                    href={`/dashboard/projects/${submittedProjectId}`}
                    className="green-action"
                  >
                    {t.dashOpenProject} <ArrowUpRight size={15} />
                  </Link>
                  <button
                    type="button"
                    className="outline-button"
                    onClick={() => setShowRequest(false)}
                  >
                    {t.close} <X size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
