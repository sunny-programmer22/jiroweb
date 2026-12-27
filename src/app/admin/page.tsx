"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  ExternalLink,
  ImagePlus,
  LoaderCircle,
  LockKeyhole,
  Save,
  Send,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { CyberShell } from "@/components/cyber-shell";
import { useLanguage } from "@/components/language-provider";
import { StatusBadge } from "@/components/ui";
import {
  fetchAllProjectsForAdmin,
  fetchProjectMessages,
  fetchSiteConfig,
  getCurrentUserAndProfile,
  saveSiteConfig,
  sendProjectMessage,
} from "@/lib/data";
import { supabase } from "@/lib/supabase/client";
import {
  buildProjectUrl,
  DEFAULT_SITE_CONFIG,
  formatDisplayDateTime,
  formatRelativeDate,
  getPublishingAmount,
  isSiteInMaintenance,
  toDatetimeLocalValue,
  type Message,
  type Profile,
  type Project,
  type ProjectStatus,
  type SiteConfig,
} from "@/lib/types";

type AdminTab = "chat" | "details" | "payment";

export default function AdminPage() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [adminUser, setAdminUser] = useState<Profile | null>(null);
  const [accessDeniedEmail, setAccessDeniedEmail] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("chat");
  const [search, setSearch] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Project editor state
  const [editStatus, setEditStatus] = useState<ProjectStatus>("pending");
  const [editReply, setEditReply] = useState("");
  const [editQuestion, setEditQuestion] = useState("");
  const [editScreenshots, setEditScreenshots] = useState("");
  const [editFinalUrl, setEditFinalUrl] = useState("");
  const [savingProject, setSavingProject] = useState(false);
  const [projectFeedback, setProjectFeedback] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);

  // Settings feedback
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState("");

  // Manual payment verification modal state
  const [verifyTarget, setVerifyTarget] = useState<Project | null>(null);
  const [verifyUrl, setVerifyUrl] = useState("");
  const [verifyMessage, setVerifyMessage] = useState("");
  const [verifyUserNote, setVerifyUserNote] = useState("");
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyCopied, setVerifyCopied] = useState(false);
  const [verifyError, setVerifyError] = useState("");

  const syncEditorFromProject = useCallback((project: Project) => {
    setEditStatus(project.status);
    setEditReply(project.admin_reply || "");
    setEditQuestion(project.admin_question || "");
    setEditScreenshots((project.screenshots || []).join("\n"));
    setEditFinalUrl(project.final_url || buildProjectUrl(project.project_name));
    setProjectFeedback("");
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      const [{ userId, email, profile }, siteConfig] = await Promise.all([
        getCurrentUserAndProfile(),
        fetchSiteConfig(),
      ]);
      if (!active) return;

      setConfig(siteConfig);

      if (!userId) {
        router.replace("/auth?mode=login");
        return;
      }

      if (profile?.role !== "admin") {
        setAccessDeniedEmail(email || "your-email@example.com");
        setLoading(false);
        return;
      }

      setAdminUser(profile);
      const { data } = await fetchAllProjectsForAdmin();
      if (!active) return;
      setProjects(data);
      if (data[0]) {
        setSelectedId(data[0].id);
        syncEditorFromProject(data[0]);
      }
      setLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [router, syncEditorFromProject]);

  const selectedProject =
    projects.find((p) => p.id === selectedId) || projects[0] || null;

  const selectedProjectId = selectedProject?.id || null;

  useEffect(() => {
    if (!selectedProjectId) return;

    let active = true;
    fetchProjectMessages(selectedProjectId).then((msgs) => {
      if (active) setMessages(msgs);
    });

    const channel = supabase
      .channel(`admin-project-${selectedProjectId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `project_id=eq.${selectedProjectId}`,
        },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [selectedProjectId]);

  async function handleSaveProjectUpdate() {
    if (!selectedProject || !adminUser) return;
    setSavingProject(true);
    setProjectFeedback("");

    const screenshotsArr = editScreenshots
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const { data: updated, error } = await supabase
      .from("projects")
      .update({
        status: editStatus,
        admin_reply: editReply.trim() || null,
        admin_question: editQuestion.trim() || null,
        screenshots: screenshotsArr.length > 0 ? screenshotsArr : null,
        final_url: editFinalUrl.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", selectedProject.id)
      .select("*")
      .maybeSingle();

    if (error) {
      setSavingProject(false);
      setProjectFeedback(`Error: ${error.message}`);
      return;
    }

    // Post reply or question to live conversation if newly written
    const msgToSend =
      editStatus === "question" && editQuestion.trim()
        ? `Question: ${editQuestion.trim()}`
        : editReply.trim() && editReply.trim() !== (selectedProject.admin_reply || "")
        ? editReply.trim()
        : "";

    if (msgToSend) {
      const { data: msg } = await sendProjectMessage(
        selectedProject.id,
        adminUser.id,
        msgToSend
      );
      if (msg) {
        setMessages((prev) =>
          prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
        );
      }
    }

    if (updated) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === selectedProject.id
            ? { ...(updated as Project), profiles: p.profiles }
            : p
        )
      );
    }
    setSavingProject(false);
    setProjectFeedback("Project updated.");
  }

  async function handleScreenshotUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = event.target.files;
    if (!files || !files.length || !selectedProject) return;
    setUploadingFile(true);
    setProjectFeedback("");

    const uploadedUrls: string[] = [];
    for (const file of Array.from(files)) {
      const path = `${selectedProject.id}/${Date.now()}-${file.name.replace(
        /[^a-zA-Z0-9._-]/g,
        "_"
      )}`;
      const { error } = await supabase.storage
        .from("screenshots")
        .upload(path, file, { upsert: true });

      if (error) {
        setProjectFeedback(
          `Upload note: ${error.message} (You can also paste image URLs directly below.)`
        );
        continue;
      }

      const { data: urlData } = supabase.storage
        .from("screenshots")
        .getPublicUrl(path);
      if (urlData?.publicUrl) {
        uploadedUrls.push(urlData.publicUrl);
      }
    }

    if (uploadedUrls.length > 0) {
      setEditScreenshots((prev) =>
        [prev.trim(), ...uploadedUrls].filter(Boolean).join("\n")
      );
      setProjectFeedback(
        `${uploadedUrls.length} screenshot(s) uploaded. Click "Send update" to save.`
      );
    }
    setUploadingFile(false);
    event.target.value = "";
  }

  async function openVerifyModal(project: Project, customUrl?: string) {
    const initialUrl =
      (customUrl || "").trim() ||
      project.final_url ||
      buildProjectUrl(project.project_name);

    setVerifyTarget(project);
    setVerifyUrl(initialUrl);
    setVerifyMessage(
      `Congratulations! Your payment (${
        project.payment_method || "verified"
      }${
        project.transaction_id ? ` / ${project.transaction_id}` : ""
      }) has been verified. Your website is now live at ${initialUrl}`
    );
    setVerifyUserNote("");
    setVerifyCopied(false);
    setVerifyError("");

    // Load the user's messages for this project to display the submitted payment note
    const msgs = await fetchProjectMessages(project.id);
    const paymentMsg = [...msgs]
      .reverse()
      .find(
        (m) =>
          m.sender_id === project.user_id &&
          /payment|transaction|trx|txn|bkash|nagad|rocket/i.test(m.message)
      );
    setVerifyUserNote(paymentMsg?.message || project.description);
  }

  async function handleCopyVerifyTxId() {
    if (!verifyTarget?.transaction_id) return;
    try {
      await navigator.clipboard.writeText(verifyTarget.transaction_id);
      setVerifyCopied(true);
      setTimeout(() => setVerifyCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleConfirmVerify() {
    if (!adminUser || !verifyTarget) return;
    const project = verifyTarget;
    const finalUrl =
      verifyUrl.trim() ||
      project.final_url ||
      buildProjectUrl(project.project_name);
    const congrats =
      verifyMessage.trim() ||
      `Congratulations! Your payment (${
        project.payment_method || "verified"
      }${
        project.transaction_id ? ` / ${project.transaction_id}` : ""
      }) has been verified. Your website is now live at ${finalUrl}`;

    setVerifyBusy(true);
    setVerifyError("");

    const { data: updated, error } = await supabase
      .from("projects")
      .update({
        payment_status: "verified",
        status: "published",
        final_url: finalUrl,
        admin_reply: congrats,
        updated_at: new Date().toISOString(),
      })
      .eq("id", project.id)
      .select("*")
      .maybeSingle();

    if (error) {
      setVerifyBusy(false);
      setVerifyError(`Error verifying payment: ${error.message}`);
      return;
    }

    const { data: msg } = await sendProjectMessage(
      project.id,
      adminUser.id,
      congrats
    );

    if (updated) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === project.id
            ? { ...(updated as Project), profiles: p.profiles }
            : p
        )
      );
      if (selectedProject?.id === project.id) {
        setEditStatus("published");
        setEditFinalUrl(finalUrl);
        setEditReply(congrats);
        if (msg) {
          setMessages((prev) =>
            prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
          );
        }
      }
    }
    setVerifyBusy(false);
    setVerifyTarget(null);
    setProjectFeedback("Transaction verified & update sent to client!");
  }

  async function handleSaveSettings(event?: FormEvent<HTMLFormElement>) {
    if (event) event.preventDefault();
    setSavingSettings(true);
    setSettingsFeedback("");
    const { data, error } = await saveSiteConfig(config);
    setSavingSettings(false);
    if (error) {
      setSettingsFeedback(`Error: ${error}`);
      return;
    }
    if (data) setConfig(data);
    setSettingsFeedback("Site settings saved.");
  }

  if (loading) {
    return (
      <CyberShell title="Admin control room">
        <div className="submitted-card" style={{ textAlign: "center" }}>
          <LoaderCircle
            size={28}
            className="spin-icon"
            style={{ margin: "0 auto 14px", color: "#8be15b" }}
          />
          <p>{t.loading}</p>
        </div>
      </CyberShell>
    );
  }

  if (accessDeniedEmail) {
    return (
      <CyberShell title="Admin access required">
        <div className="submitted-card">
          <div className="success-glyph">
            <LockKeyhole size={22} />
          </div>
          <p className="section-kicker">Restricted</p>
          <h1>
            Admin access
            <br />
            <em>required.</em>
          </h1>
          <p>
            You are signed in as <strong>{accessDeniedEmail}</strong>, which is
            currently a client account. To promote this account to admin, run
            this SQL in your Supabase SQL Editor:
          </p>
          <pre
            style={{
              background: "#080b08",
              border: "1px solid rgba(139,225,91,.3)",
              padding: 14,
              color: "#8be15b",
              fontSize: "0.78rem",
              overflowX: "auto",
              marginTop: 14,
            }}
          >{`update public.profiles set role = 'admin' where email = '${accessDeniedEmail}';`}</pre>
          <Link href="/dashboard" className="green-action">
            {t.backWorkspace}
          </Link>
        </div>
      </CyberShell>
    );
  }

  const filteredProjects = projects.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.project_name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      (p.profiles?.full_name || "").toLowerCase().includes(q) ||
      (p.profiles?.email || "").toLowerCase().includes(q) ||
      (p.transaction_id || "").toLowerCase().includes(q)
    );
  });

  const openCount = projects.filter((p) => p.status !== "published").length;
  const awaitingVerify = projects.filter(
    (p) => Boolean(p.transaction_id) && p.payment_status === "unpaid"
  );
  const publishedCount = projects.filter((p) => p.status === "published").length;
  const maintenanceActive = isSiteInMaintenance(config);
  const publishingAmount = getPublishingAmount(config);

  return (
    <CyberShell title="Admin control room">
      <div className="admin-page">
        <div className="admin-heading">
          <div>
            <p className="section-kicker">{t.adminKicker}</p>
            <h1>{t.adminTitle}</h1>
            <p>{t.adminSubtitle}</p>
          </div>
          <button
            type="button"
            className="settings-button"
            onClick={() => {
              setSettingsFeedback("");
              setShowSettingsModal(true);
            }}
          >
            <Settings2 size={16} /> {t.adminSiteSettings}
          </button>
        </div>

        <div className="admin-stats">
          <div>
            <span>{t.adminOpenRequests}</span>
            <strong>{String(openCount).padStart(2, "0")}</strong>
          </div>
          <div>
            <span>{t.adminAwaitingPayment}</span>
            <strong>{String(awaitingVerify.length).padStart(2, "0")}</strong>
          </div>
          <div>
            <span>{t.adminPublishedCount}</span>
            <strong>{String(publishedCount).padStart(2, "0")}</strong>
          </div>
          <div
            className={`maintenance-stat ${
              maintenanceActive ? "is-closed" : ""
            }`}
          >
            <span>{t.adminWebsiteStatus}</span>
            <strong>
              <i />{" "}
              {maintenanceActive ? t.maintenanceActiveBadge : t.websiteOpen}
            </strong>
          </div>
        </div>

        <div className="admin-workspace">
          <section className="request-list">
            <div className="panel-heading">
              <h2>{t.adminAllRequests}</h2>
              <span>{filteredProjects.length} items</span>
            </div>
            <input
              type="search"
              className="search-input"
              placeholder="Search project, client, or TxID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {filteredProjects.length === 0 ? (
              <p className="side-note">No project requests found yet.</p>
            ) : (
              filteredProjects.map((item) => {
                const clientName =
                  item.profiles?.full_name || item.profiles?.email || "Client";
                return (
                  <button
                    type="button"
                    className={`request-row ${
                      selectedProject?.id === item.id ? "selected" : ""
                    }`}
                    key={item.id}
                    onClick={() => {
                      setSelectedId(item.id);
                      syncEditorFromProject(item);
                    }}
                  >
                    <span className="request-avatar">
                      {clientName[0]?.toUpperCase() || "C"}
                    </span>
                    <span>
                      <strong>{item.project_name}</strong>
                      <small>
                        {clientName} ·{" "}
                        {formatRelativeDate(item.updated_at, language)}
                      </small>
                    </span>
                    <StatusBadge status={item.status} />
                  </button>
                );
              })
            )}
          </section>

          <section className="admin-editor">
            {!selectedProject ? (
              <p className="side-note">
                Select a project request on the left to review and respond.
              </p>
            ) : (
              <>
                <div className="editor-heading">
                  <div>
                    <p className="section-kicker">Selected request</p>
                    <h2>{selectedProject.project_name}</h2>
                    <span>
                      {selectedProject.profiles?.full_name || "Client"}
                      {selectedProject.profiles?.email
                        ? ` / ${selectedProject.profiles.email}`
                        : ""}
                    </span>
                  </div>
                  <StatusBadge status={selectedProject.status} />
                </div>

                <div className="admin-tabs">
                  <button
                    type="button"
                    className={activeTab === "chat" ? "active" : ""}
                    onClick={() => setActiveTab("chat")}
                  >
                    {t.adminTabChat} ({messages.length})
                  </button>
                  <button
                    type="button"
                    className={activeTab === "details" ? "active" : ""}
                    onClick={() => setActiveTab("details")}
                  >
                    {t.adminTabDetails}
                  </button>
                  <button
                    type="button"
                    className={activeTab === "payment" ? "active" : ""}
                    onClick={() => setActiveTab("payment")}
                  >
                    {t.adminTabPayment}
                  </button>
                </div>

                {activeTab === "chat" && (
                  <>
                    <div className="admin-chat">
                      {messages.length === 0 ? (
                        <p className="chat-empty">
                          No chat messages yet. Send a review or ask a question
                          below.
                        </p>
                      ) : (
                        messages.map((msg) => {
                          const isAdminMsg = msg.sender_id === adminUser?.id;
                          return (
                            <div
                              key={msg.id}
                              className={`chat-bubble ${
                                isAdminMsg ? "admin" : "client"
                              }`}
                            >
                              <small>
                                {isAdminMsg
                                  ? "You (Admin)"
                                  : selectedProject.profiles?.full_name ||
                                    "Client"}
                              </small>
                              <p>{msg.message}</p>
                              <time>
                                {formatRelativeDate(msg.created_at, language)}
                              </time>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="admin-controls">
                      <label>
                        {t.adminUpdateStatus}
                        <select
                          value={editStatus}
                          onChange={(e) =>
                            setEditStatus(e.target.value as ProjectStatus)
                          }
                        >
                          <option value="pending">{t.statusPending}</option>
                          <option value="in-progress">
                            {t.statusInProgress}
                          </option>
                          <option value="question">{t.statusQuestion}</option>
                          <option value="completed">{t.statusCompleted}</option>
                          <option value="published">{t.statusPublished}</option>
                        </select>
                      </label>

                      {editStatus === "question" ? (
                        <label>
                          {t.adminQuestionLabel}
                          <textarea
                            rows={3}
                            value={editQuestion}
                            onChange={(e) => setEditQuestion(e.target.value)}
                            placeholder="Ask a clarifying question..."
                          />
                        </label>
                      ) : (
                        <label>
                          {t.adminReplyLabel}
                          <textarea
                            rows={3}
                            value={editReply}
                            onChange={(e) => setEditReply(e.target.value)}
                            placeholder="Write a review, progress update, or completion note..."
                          />
                        </label>
                      )}

                      {projectFeedback && (
                        <p
                          className={
                            projectFeedback.startsWith("Error")
                              ? "form-error"
                              : "form-success"
                          }
                        >
                          {projectFeedback}
                        </p>
                      )}

                      <div className="control-actions">
                        <label
                          className="upload-button"
                          style={{ cursor: "pointer" }}
                        >
                          {uploadingFile ? (
                            <LoaderCircle size={14} className="spin-icon" />
                          ) : (
                            <ImagePlus size={15} />
                          )}
                          Add screenshots
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            style={{ display: "none" }}
                            onChange={handleScreenshotUpload}
                          />
                        </label>
                        <button
                          type="button"
                          className="green-action"
                          disabled={savingProject}
                          onClick={handleSaveProjectUpdate}
                        >
                          {savingProject ? (
                            <LoaderCircle size={14} className="spin-icon" />
                          ) : (
                            <Send size={15} />
                          )}
                          {t.adminSendUpdate}
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {activeTab === "details" && (
                  <div className="admin-controls" style={{ borderTop: 0 }}>
                    <div>
                      <p className="section-kicker" style={{ marginBottom: 6 }}>
                        Client description
                      </p>
                      <p className="side-note">{selectedProject.description}</p>
                    </div>
                    {selectedProject.client_answer && (
                      <div>
                        <p
                          className="section-kicker"
                          style={{ marginBottom: 6 }}
                        >
                          Client answer
                        </p>
                        <p className="side-note">
                          {selectedProject.client_answer}
                        </p>
                      </div>
                    )}
                    <label>
                      {t.adminScreenshotsLabel}
                      <textarea
                        rows={4}
                        value={editScreenshots}
                        onChange={(e) => setEditScreenshots(e.target.value)}
                        placeholder="https://example.com/desktop.png&#10;https://example.com/mobile.png"
                      />
                    </label>
                    <label>
                      {t.adminUpdateStatus}
                      <select
                        value={editStatus}
                        onChange={(e) =>
                          setEditStatus(e.target.value as ProjectStatus)
                        }
                      >
                        <option value="pending">{t.statusPending}</option>
                        <option value="in-progress">
                          {t.statusInProgress}
                        </option>
                        <option value="question">{t.statusQuestion}</option>
                        <option value="completed">{t.statusCompleted}</option>
                        <option value="published">{t.statusPublished}</option>
                      </select>
                    </label>
                    {projectFeedback && (
                      <p className="form-success">{projectFeedback}</p>
                    )}
                    <div className="control-actions">
                      <label
                        className="upload-button"
                        style={{ cursor: "pointer" }}
                      >
                        <ImagePlus size={15} /> Upload image
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          style={{ display: "none" }}
                          onChange={handleScreenshotUpload}
                        />
                      </label>
                      <button
                        type="button"
                        className="green-action"
                        disabled={savingProject}
                        onClick={handleSaveProjectUpdate}
                      >
                        <Save size={15} /> Save details
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === "payment" && (
                  <div className="admin-controls" style={{ borderTop: 0 }}>
                    <div className="transaction-row" style={{ borderTop: 0 }}>
                      <strong>
                        {selectedProject.transaction_id || "No TxID submitted"}
                      </strong>
                      <span>
                        {selectedProject.payment_method || "—"} ·{" "}
                        {selectedProject.payment_status}
                      </span>
                    </div>
                    <label>
                      {t.adminFinalUrlLabel}
                      <input
                        value={editFinalUrl}
                        onChange={(e) => setEditFinalUrl(e.target.value)}
                        placeholder="https://my-site.jiroweb.online"
                      />
                    </label>
                    <div className="control-actions">
                      <button
                        type="button"
                        className="upload-button"
                        onClick={() =>
                          setEditFinalUrl(
                            buildProjectUrl(selectedProject.project_name)
                          )
                        }
                      >
                        <Sparkles size={14} /> Auto-generate URL
                      </button>
                      <button
                        type="button"
                        className="green-action"
                        onClick={() =>
                          void openVerifyModal(selectedProject, editFinalUrl)
                        }
                      >
                        <Check size={15} /> Verify
                      </button>
                    </div>
                    {selectedProject.final_url && (
                      <a
                        href={selectedProject.final_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-action"
                      >
                        {selectedProject.final_url} <ExternalLink size={14} />
                      </a>
                    )}
                    {projectFeedback && (
                      <p className="form-success">{projectFeedback}</p>
                    )}
                    <div className="sms-future-note">
                      <Smartphone size={15} />
                      <span>
                        Future Android app SMS webhook endpoint:{" "}
                        <code>/api/payments/sms-verify</code>
                      </span>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        <section className="admin-bottom-grid">
          <div className="admin-payment-card">
            <div className="panel-heading">
              <h2>{t.adminVerifyTitle}</h2>
              <ShieldCheck size={17} />
            </div>
            {awaitingVerify.length === 0 ? (
              <p>No pending payment verifications right now.</p>
            ) : (
              awaitingVerify.map((proj) => (
                <div className="transaction-row" key={proj.id}>
                  <strong>{proj.transaction_id}</strong>
                  <span>
                    {proj.project_name} · {proj.payment_method || "Mobile"} · ৳
                    {publishingAmount.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    className="verify-button"
                    onClick={() => void openVerifyModal(proj)}
                  >
                    <Check size={14} /> Verify
                  </button>
                </div>
              ))
            )}
            <div className="sms-future-note" style={{ marginBottom: 0 }}>
              <Smartphone size={15} />
              <span>{t.paymentSmsNote}</span>
            </div>
          </div>

          <div className="admin-settings-card">
            <div className="panel-heading">
              <h2>Quick site controls</h2>
              <Settings2 size={17} />
            </div>
            <label className="toggle-row">
              <span>
                <strong>{t.adminMaintenanceLabel}</strong>
                <small>{t.adminMaintenanceDesc}</small>
              </span>
              <input
                type="checkbox"
                checked={config.is_maintenance}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    is_maintenance: e.target.checked,
                  }))
                }
              />
              <i />
            </label>
            <label style={{ marginBottom: 14 }}>
              {t.adminReopenDateLabel}
              <input
                type="datetime-local"
                value={toDatetimeLocalValue(config.reopen_date)}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    reopen_date: e.target.value
                      ? new Date(e.target.value).toISOString()
                      : null,
                  }))
                }
              />
            </label>
            <label>
              Homepage description
              <textarea
                rows={2}
                value={config.short_description}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    short_description: e.target.value,
                  }))
                }
              />
            </label>
            {settingsFeedback && (
              <p
                className={
                  settingsFeedback.startsWith("Error")
                    ? "form-error"
                    : "form-success"
                }
                style={{ marginTop: 10 }}
              >
                {settingsFeedback}
              </p>
            )}
            <button
              type="button"
              className="save-settings"
              disabled={savingSettings}
              onClick={() => handleSaveSettings()}
            >
              <Save size={15} />{" "}
              {savingSettings ? t.loading : t.adminSaveSettings}
            </button>
          </div>
        </section>
      </div>

      {verifyTarget && (
        <div
          className="dark-modal-backdrop"
          onClick={() => {
            if (!verifyBusy) setVerifyTarget(null);
          }}
        >
          <div
            className="dark-request-modal settings-modal verify-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="verify-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="dark-modal-close"
              disabled={verifyBusy}
              onClick={() => setVerifyTarget(null)}
              aria-label={t.close}
            >
              <X size={19} />
            </button>
            <p className="section-kicker">Manual payment verification</p>
            <h2 id="verify-modal-title">
              Review & <em>verify.</em>
            </h2>
            <p>
              Double-check the payment details sent by the user before sending
              verification.
            </p>

            <div className="verify-details-grid">
              <div>
                <span>Project</span>
                <strong>{verifyTarget.project_name}</strong>
              </div>
              <div>
                <span>Client</span>
                <strong>
                  {verifyTarget.profiles?.full_name || "Client"}
                  {verifyTarget.profiles?.email
                    ? ` (${verifyTarget.profiles.email})`
                    : ""}
                </strong>
              </div>
              <div>
                <span>Payment method</span>
                <strong>{verifyTarget.payment_method || "Not specified"}</strong>
              </div>
              <div>
                <span>Amount</span>
                <strong>৳ {publishingAmount.toLocaleString()}</strong>
              </div>
              <div className="full-span verify-tx-box">
                <div>
                  <span>Transaction ID submitted</span>
                  <strong>
                    {verifyTarget.transaction_id || "No transaction ID provided"}
                  </strong>
                </div>
                {verifyTarget.transaction_id && (
                  <button
                    type="button"
                    className="upload-button"
                    onClick={handleCopyVerifyTxId}
                  >
                    {verifyCopied ? <Check size={13} /> : <Copy size={13} />}
                    {verifyCopied ? t.copied : t.copy}
                  </button>
                )}
              </div>
              <div>
                <span>Receiving number</span>
                <strong>
                  {verifyTarget.payment_method === "Nagad"
                    ? config.nagad_number
                    : verifyTarget.payment_method === "Rocket"
                    ? config.rocket_number
                    : config.bkash_number}
                </strong>
              </div>
              <div>
                <span>Last updated</span>
                <strong>
                  {formatDisplayDateTime(verifyTarget.updated_at, language)}
                </strong>
              </div>
              <div className="full-span">
                <span>Details sent by user</span>
                <p className="verify-user-note">
                  {verifyUserNote || "Loading user note..."}
                </p>
              </div>
            </div>

            <div className="admin-controls" style={{ marginTop: 18 }}>
              <label>
                {t.adminFinalUrlLabel}
                <input
                  value={verifyUrl}
                  onChange={(e) => setVerifyUrl(e.target.value)}
                  placeholder="https://my-site.jiroweb.online"
                />
              </label>
              <label>
                Update message to client
                <textarea
                  rows={3}
                  value={verifyMessage}
                  onChange={(e) => setVerifyMessage(e.target.value)}
                />
              </label>
              {verifyError && <p className="form-error">{verifyError}</p>}
              <div className="control-actions">
                <button
                  type="button"
                  className="upload-button"
                  disabled={verifyBusy}
                  onClick={() => setVerifyTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="green-action"
                  disabled={verifyBusy}
                  onClick={() => void handleConfirmVerify()}
                >
                  {verifyBusy ? (
                    <LoaderCircle size={15} className="spin-icon" />
                  ) : (
                    <ShieldCheck size={15} />
                  )}
                  Verify &amp; Notify User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSettingsModal && (
        <div
          className="dark-modal-backdrop"
          onClick={() => setShowSettingsModal(false)}
        >
          <div
            className="dark-request-modal settings-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="dark-modal-close"
              onClick={() => setShowSettingsModal(false)}
              aria-label={t.close}
            >
              <X size={19} />
            </button>
            <p className="section-kicker">{t.adminSiteSettings}</p>
            <h2>
              Brand, contacts & <em>payments.</em>
            </h2>
            <form onSubmit={handleSaveSettings}>
              <div className="settings-grid">
                <label className="full-span">
                  Slogan (under jiroweb.online)
                  <input
                    value={config.slogan}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, slogan: e.target.value }))
                    }
                  />
                </label>
                <label className="full-span">
                  Short description (typing effect)
                  <textarea
                    rows={2}
                    value={config.short_description}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        short_description: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  WhatsApp
                  <input
                    value={config.whatsapp}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        whatsapp: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Telegram
                  <input
                    value={config.telegram}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        telegram: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Phone
                  <input
                    value={config.phone}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, phone: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Facebook URL
                  <input
                    value={config.facebook || ""}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        facebook: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Contact email
                  <input
                    type="email"
                    value={config.email || ""}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, email: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Publishing fee (BDT)
                  <input
                    type="number"
                    min={0}
                    value={config.publishing_amount ?? 8500}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        publishing_amount: Number(e.target.value),
                      }))
                    }
                  />
                </label>
                <label>
                  bKash number
                  <input
                    value={config.bkash_number}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        bkash_number: e.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Nagad number
                  <input
                    value={config.nagad_number}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        nagad_number: e.target.value,
                      }))
                    }
                  />
                </label>
                <label className="full-span">
                  Rocket number
                  <input
                    value={config.rocket_number}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        rocket_number: e.target.value,
                      }))
                    }
                  />
                </label>
                <label className="full-span">
                  {t.adminReopenDateLabel}
                  <input
                    type="datetime-local"
                    value={toDatetimeLocalValue(config.reopen_date)}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        reopen_date: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : null,
                      }))
                    }
                  />
                </label>
              </div>
              <label className="toggle-row">
                <span>
                  <strong>{t.adminMaintenanceLabel}</strong>
                  <small>{t.adminMaintenanceDesc}</small>
                </span>
                <input
                  type="checkbox"
                  checked={config.is_maintenance}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      is_maintenance: e.target.checked,
                    }))
                  }
                />
                <i />
              </label>
              {settingsFeedback && (
                <p
                  className={
                    settingsFeedback.startsWith("Error")
                      ? "form-error"
                      : "form-success"
                  }
                >
                  {settingsFeedback}
                </p>
              )}
              <button
                type="submit"
                className="green-action full-action"
                disabled={savingSettings}
              >
                <Save size={15} />{" "}
                {savingSettings ? t.loading : t.adminSaveSettings}
              </button>
            </form>
          </div>
        </div>
      )}
    </CyberShell>
  );
}
