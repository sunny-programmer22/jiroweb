"use client";

import { FormEvent, Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Globe,
  HelpCircle,
  ImagePlus,
  LoaderCircle,
  MessageCircle,
  Monitor,
  Phone,
  Send,
  Smartphone,
  X,
} from "lucide-react";
import { CyberShell } from "@/components/cyber-shell";
import { useLanguage } from "@/components/language-provider";
import { StatusBadge, StepTimeline } from "@/components/ui";
import {
  fetchProjectById,
  fetchProjectMessages,
  fetchSiteConfig,
  getCurrentUserAndProfile,
  sendProjectMessage,
} from "@/lib/data";
import { supabase } from "@/lib/supabase/client";
import {
  buildDisplayHost,
  DEFAULT_SITE_CONFIG,
  formatPhoneLink,
  formatRelativeDate,
  formatTelegramLink,
  formatWhatsappLink,
  type Message,
  type Project,
  type SiteConfig,
} from "@/lib/types";

function ProjectDetailContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { language, t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [draftMsg, setDraftMsg] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [answerText, setAnswerText] = useState("");
  const [sendingAnswer, setSendingAnswer] = useState(false);
  const [chatError, setChatError] = useState("");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  useEffect(() => {
    let active = true;
    async function init() {
      const [{ userId: uid }, siteConfig] = await Promise.all([
        getCurrentUserAndProfile(),
        fetchSiteConfig(),
      ]);
      if (!active) return;
      if (!uid) {
        router.replace("/auth?mode=login");
        return;
      }
      setUserId(uid);
      setConfig(siteConfig);

      const [proj, msgs] = await Promise.all([
        fetchProjectById(id),
        fetchProjectMessages(id),
      ]);
      if (!active) return;
      setProject(proj);
      setMessages(msgs);
      setLoading(false);
    }
    void init();

    const channel = supabase
      .channel(`project-${id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `project_id=eq.${id}`,
        },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "projects",
          filter: `id=eq.${id}`,
        },
        (payload) => {
          setProject(payload.new as Project);
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [id, router]);

  async function handleChatSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !project || !draftMsg.trim()) return;
    setChatError("");
    setSendingMsg(true);
    const { data, error } = await sendProjectMessage(
      project.id,
      userId,
      draftMsg
    );
    setSendingMsg(false);
    if (error) {
      setChatError(error);
      return;
    }
    if (data) {
      setMessages((prev) =>
        prev.some((m) => m.id === data.id) ? prev : [...prev, data]
      );
    }
    setDraftMsg("");
  }

  async function handleAnswerSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !project || !answerText.trim()) return;
    setSendingAnswer(true);
    const trimmed = answerText.trim();

    const { data: updated } = await supabase
      .from("projects")
      .update({
        client_answer: trimmed,
        status: "pending",
        updated_at: new Date().toISOString(),
      })
      .eq("id", project.id)
      .select("*")
      .maybeSingle();

    const { data: msg } = await sendProjectMessage(
      project.id,
      userId,
      `Answer: ${trimmed}`
    );

    setSendingAnswer(false);
    if (updated) setProject(updated as Project);
    if (msg) {
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
      );
    }
    setAnswerText("");
  }

  if (loading) {
    return (
      <div className="submitted-card" style={{ textAlign: "center" }}>
        <LoaderCircle
          size={28}
          className="spin-icon"
          style={{ margin: "0 auto 14px", color: "#8be15b" }}
        />
        <p>{t.loading}</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="detail-page">
        <Link href="/dashboard" className="back-link">
          <ArrowLeft size={15} /> {t.allProjects}
        </Link>
        <div className="submitted-card">
          <h1>Project not found.</h1>
          <p>
            This project may not exist or you may not have permission to view
            it.
          </p>
          <Link href="/dashboard" className="green-action">
            {t.backWorkspace}
          </Link>
        </div>
      </div>
    );
  }

  const displayHost = buildDisplayHost(project.project_name);
  const screenshots = (project.screenshots || []).filter(Boolean);

  return (
    <div className="detail-page">
      <Link href="/dashboard" className="back-link">
        <ArrowLeft size={15} /> {t.allProjects}
      </Link>

      <div className="detail-heading">
        <div>
          <p className="section-kicker">Project space</p>
          <h1>{project.project_name}</h1>
          <p className="project-url">
            {project.status === "published" && project.final_url ? (
              <a href={project.final_url} target="_blank" rel="noreferrer">
                {project.final_url} <ExternalLink size={12} style={{ display: "inline" }} />
              </a>
            ) : (
              <>
                {displayHost} · <span style={{ color: "#8b958a" }}>{t.urlPendingHint}</span>
              </>
            )}
          </p>
        </div>
        <StatusBadge status={project.status} />
      </div>

      <StepTimeline status={project.status} />

      <div className="detail-grid">
        <main>
          <section className="detail-panel">
            <div className="panel-heading">
              <h2>{t.projectDescTitle}</h2>
              <span>{formatRelativeDate(project.created_at, language)}</span>
            </div>
            <p>{project.description}</p>
            <div className="request-contact" style={{ marginTop: 18 }}>
              <a href={formatPhoneLink(config.phone)}>
                <Phone size={13} /> {t.dashCallUs}
              </a>
              <a
                href={formatWhatsappLink(config.whatsapp)}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={13} /> WhatsApp
              </a>
              <a
                href={formatTelegramLink(config.telegram)}
                target="_blank"
                rel="noreferrer"
              >
                <Send size={13} /> Telegram
              </a>
              {config.facebook && (
                <a href={config.facebook} target="_blank" rel="noreferrer">
                  <ExternalLink size={13} /> Facebook
                </a>
              )}
            </div>
          </section>

          {project.status === "question" && project.admin_question && (
            <section className="detail-panel question-panel">
              <div className="panel-heading">
                <h2>
                  <HelpCircle
                    size={16}
                    style={{ display: "inline", marginRight: 6 }}
                  />
                  {t.questionBanner}
                </h2>
                <StatusBadge status="question" />
              </div>
              <h3>{project.admin_question}</h3>
              <form onSubmit={handleAnswerSubmit}>
                <textarea
                  rows={3}
                  required
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder={t.answerPlaceholder}
                />
                <button
                  type="submit"
                  className="green-action"
                  style={{ justifySelf: "start" }}
                  disabled={sendingAnswer}
                >
                  {sendingAnswer ? (
                    <LoaderCircle size={15} className="spin-icon" />
                  ) : (
                    <Send size={15} />
                  )}
                  {t.submitAnswer}
                </button>
              </form>
            </section>
          )}

          {project.admin_reply && (
            <section className="detail-panel review-panel">
              <div className="panel-heading">
                <h2>{t.latestFromTeam}</h2>
                <span>{formatRelativeDate(project.updated_at, language)}</span>
              </div>
              <div className="admin-message">
                <span className="avatar">J</span>
                <div>
                  <strong>Jiroweb team</strong>
                  <p>{project.admin_reply}</p>
                </div>
              </div>
            </section>
          )}

          {(project.status === "completed" ||
            project.status === "published") && (
            <section className="detail-panel completed-panel">
              <div className="prepared-mark">
                {project.status === "published" ? (
                  <Globe size={20} />
                ) : (
                  <Check size={20} />
                )}
              </div>
              <p className="section-kicker">
                {project.status === "published"
                  ? t.publishedKicker
                  : t.preparedKicker}
              </p>
              <h2>
                {project.status === "published" ? (
                  <>
                    {t.publishedTitleA}
                    <br />
                    <em>{t.publishedTitleB}</em>
                  </>
                ) : (
                  <>
                    {t.preparedTitleA}
                    <br />
                    <em>{t.preparedTitleB}</em>
                  </>
                )}
              </h2>
              <p>{project.admin_reply || t.preparedDesc}</p>

              {screenshots.length > 0 ? (
                <div className="preview-showcase">
                  <div className="preview-toggle-bar">
                    <button
                      type="button"
                      className={previewDevice === "desktop" ? "active" : ""}
                      onClick={() => setPreviewDevice("desktop")}
                    >
                      <Monitor size={14} /> Desktop preview
                    </button>
                    {screenshots.length > 1 && (
                      <button
                        type="button"
                        className={previewDevice === "mobile" ? "active" : ""}
                        onClick={() => setPreviewDevice("mobile")}
                      >
                        <Smartphone size={14} /> Phone preview
                      </button>
                    )}
                  </div>
                  <div
                    className={`device-frame ${
                      previewDevice === "mobile" && screenshots.length > 1
                        ? "is-mobile"
                        : "is-desktop"
                    }`}
                  >
                    <button
                      type="button"
                      className="device-frame-btn"
                      onClick={() =>
                        setLightboxUrl(
                          previewDevice === "mobile" && screenshots[1]
                            ? screenshots[1]
                            : screenshots[0]
                        )
                      }
                      aria-label="Open full-screen preview"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          previewDevice === "mobile" && screenshots[1]
                            ? screenshots[1]
                            : screenshots[0]
                        }
                        alt={
                          previewDevice === "mobile"
                            ? "Mobile website preview"
                            : "Desktop website preview"
                        }
                      />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="screenshot-grid">
                  <div className="screenshot-card">
                    <ImagePlus size={20} />
                    <span>Desktop preview</span>
                  </div>
                  <div className="screenshot-card">
                    <ImagePlus size={20} />
                    <span>Phone preview</span>
                  </div>
                </div>
              )}

              {project.status === "published" && project.final_url ? (
                <div className="published-url-box">
                  <strong>{project.final_url}</strong>
                  <a
                    href={project.final_url}
                    target="_blank"
                    rel="noreferrer"
                    className="green-action"
                  >
                    {t.visitWebsite} <ExternalLink size={15} />
                  </a>
                </div>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
                  <Link className="green-action" href={`/payment/${project.id}`}>
                    {t.publishWebsite} <ArrowRight size={17} />
                  </Link>
                  {project.transaction_id &&
                    project.payment_status === "unpaid" && (
                      <span className="status-badge status-pending">
                        TxID pending verification: {project.transaction_id}
                      </span>
                    )}
                </div>
              )}
            </section>
          )}
        </main>

        <aside className="chat-panel">
          <div className="panel-heading">
            <h2>{t.conversationTitle}</h2>
            <MessageCircle size={17} />
          </div>
          <div className="chat-history">
            {messages.length === 0 ? (
              <p className="chat-empty">
                No messages yet. Start a conversation with the Jiroweb team.
              </p>
            ) : (
              messages.map((msg) => {
                const isMine = msg.sender_id === userId;
                return (
                  <div
                    key={msg.id}
                    className={`chat-bubble ${isMine ? "client" : "admin"}`}
                  >
                    <small>{isMine ? "You" : "Jiroweb team"}</small>
                    <p>{msg.message}</p>
                    <time>{formatRelativeDate(msg.created_at, language)}</time>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>
          {chatError && <p className="form-error">{chatError}</p>}
          <form className="chat-form" onSubmit={handleChatSubmit}>
            <textarea
              name="message"
              rows={3}
              required
              value={draftMsg}
              onChange={(e) => setDraftMsg(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (draftMsg.trim() && !sendingMsg) {
                    e.currentTarget.form?.requestSubmit();
                  }
                }
              }}
              placeholder={t.writeMessagePlaceholder}
            />
            <button
              className="green-action"
              type="submit"
              disabled={sendingMsg}
            >
              {sendingMsg ? (
                <LoaderCircle size={14} className="spin-icon" />
              ) : (
                <Send size={15} />
              )}
              {t.send}
            </button>
          </form>
        </aside>
      </div>

      {lightboxUrl && (
        <div
          className="dark-modal-backdrop"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="lightbox-shell"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="dark-modal-close"
              onClick={() => setLightboxUrl(null)}
              aria-label="Close preview"
            >
              <X size={20} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightboxUrl} alt="Full website preview" />
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProjectDetailPage() {
  return (
    <CyberShell title="Project details">
      <Suspense
        fallback={
          <div className="submitted-card" style={{ textAlign: "center" }}>
            Loading...
          </div>
        }
      >
        <ProjectDetailContent />
      </Suspense>
    </CyberShell>
  );
}
