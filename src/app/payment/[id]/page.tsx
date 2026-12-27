"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  LoaderCircle,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { CyberShell } from "@/components/cyber-shell";
import { useLanguage } from "@/components/language-provider";
import {
  fetchProjectById,
  fetchSiteConfig,
  getCurrentUserAndProfile,
  sendProjectMessage,
} from "@/lib/data";
import { supabase } from "@/lib/supabase/client";
import {
  buildDisplayHost,
  DEFAULT_SITE_CONFIG,
  getPublishingAmount,
  type PaymentMethod,
  type Project,
  type SiteConfig,
} from "@/lib/types";

function PaymentMethodLogo({ name }: { name: PaymentMethod }) {
  if (name === "bKash") {
    return (
      <span className="payment-logo payment-pink" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
          <path d="M4 17l7-11 2 6 7-3-8 10-3-4-5 2z" fill="#fff" />
        </svg>
      </span>
    );
  }
  if (name === "Nagad") {
    return (
      <span className="payment-logo payment-orange" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
          <circle cx="12" cy="12" r="7" stroke="#fff" strokeWidth="2.2" />
          <path d="M9 15V9l6 6V9" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className="payment-logo payment-purple" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
        <path d="M12 3c3 2.5 5 6 5 9l-5 3-5-3c0-3 2-6.5 5-9z" fill="#fff" />
        <path d="M10 17l2 4 2-4" fill="#fff" />
      </svg>
    </span>
  );
}

function PaymentContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("bKash");
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const [{ userId: uid }, siteConfig, proj] = await Promise.all([
        getCurrentUserAndProfile(),
        fetchSiteConfig(),
        fetchProjectById(id),
      ]);
      if (!active) return;
      if (!uid) {
        router.replace("/auth?mode=login");
        return;
      }
      setUserId(uid);
      setConfig(siteConfig);
      setProject(proj);
      if (proj?.payment_method === "Nagad" || proj?.payment_method === "Rocket") {
        setSelectedMethod(proj.payment_method);
      }
      if (proj?.transaction_id && proj?.payment_status === "unpaid") {
        setSubmitted(true);
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [id, router]);

  const methods: { name: PaymentMethod; number: string; color: string }[] = [
    { name: "bKash", number: config.bkash_number, color: "payment-pink" },
    { name: "Nagad", number: config.nagad_number, color: "payment-orange" },
    { name: "Rocket", number: config.rocket_number, color: "payment-purple" },
  ];
  const currentMethod =
    methods.find((m) => m.name === selectedMethod) || methods[0];
  const amount = getPublishingAmount(config);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(currentMethod.number);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!project || !userId) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const transactionId = String(form.get("transactionId") || "").trim();
    if (!transactionId) {
      setError("Please enter your Transaction ID.");
      return;
    }

    setSubmitting(true);
    const { data: updated, error: updateError } = await supabase
      .from("projects")
      .update({
        payment_method: selectedMethod,
        transaction_id: transactionId,
        payment_status: "unpaid",
        updated_at: new Date().toISOString(),
      })
      .eq("id", project.id)
      .select("*")
      .maybeSingle();

    if (updateError) {
      setSubmitting(false);
      setError(updateError.message);
      return;
    }

    await sendProjectMessage(
      project.id,
      userId,
      `Payment submitted via ${selectedMethod}. Transaction ID: ${transactionId} (Amount: ৳${amount.toLocaleString()})`
    );

    setSubmitting(false);
    if (updated) setProject(updated as Project);
    setSubmitted(true);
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
      <div className="payment-page">
        <Link href="/dashboard" className="back-link">
          <ArrowLeft size={15} /> {t.backWorkspace}
        </Link>
        <div className="submitted-card">
          <h1>Project not found.</h1>
          <Link href="/dashboard" className="green-action">
            {t.backWorkspace}
          </Link>
        </div>
      </div>
    );
  }

  const isVerified =
    project.payment_status === "verified" || project.status === "published";

  return (
    <div className="payment-page">
      <Link href={`/dashboard/projects/${id}`} className="back-link">
        <ArrowLeft size={15} /> Back to project
      </Link>

      {isVerified ? (
        <div className="payment-success">
          <div className="success-glyph">
            <Check size={24} />
          </div>
          <p className="section-kicker">{t.publishedKicker}</p>
          <h1>
            Payment
            <br />
            <em>verified.</em>
          </h1>
          <p>
            Congratulations! Your payment for{" "}
            <strong>{project.project_name}</strong> is verified.
          </p>
          {project.final_url && (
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
          )}
          <Link
            href={`/dashboard/projects/${id}`}
            className="green-action"
            style={{ marginTop: 12 }}
          >
            Return to project <ArrowRight size={17} />
          </Link>
        </div>
      ) : submitted ? (
        <div className="payment-success">
          <div className="success-glyph">
            <Check size={24} />
          </div>
          <p className="section-kicker">Verification requested</p>
          <h1>
            {t.paymentSubmittedTitleA}
            <br />
            <em>{t.paymentSubmittedTitleB}</em>
          </h1>
          <p>{t.paymentSubmittedDesc}</p>
          <div className="verification-note">
            <ShieldCheck size={18} />
            <span>
              {project.payment_method || selectedMethod} · Transaction ID:{" "}
              <strong>{project.transaction_id}</strong>
            </span>
          </div>
          <div className="sms-future-note">
            <Smartphone size={16} />
            <span>{t.paymentSmsNote}</span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <Link href={`/dashboard/projects/${id}`} className="green-action">
              Return to project <ArrowRight size={17} />
            </Link>
            <button
              type="button"
              className="outline-button"
              onClick={() => setSubmitted(false)}
            >
              Update transaction ID
            </button>
          </div>
        </div>
      ) : (
        <section className="payment-layout">
          <div className="payment-summary">
            <p className="section-kicker">{t.paymentTitle}</p>
            <h1>
              {project.project_name.split(" ")[0]}
              <br />
              <em>
                {project.project_name.split(" ").slice(1).join(" ") ||
                  "website"}
              </em>
            </h1>
            <p>{project.admin_reply || project.description}</p>
            <p className="project-url-preview" style={{ marginTop: 14 }}>
              Target URL: {buildDisplayHost(project.project_name)}
            </p>
            <div className="amount-box">
              <span>{t.paymentAmountLabel}</span>
              <strong>৳ {amount.toLocaleString()}</strong>
              <small>{t.paymentOneTime}</small>
            </div>
          </div>

          <form className="payment-panel" onSubmit={submit}>
            <h2>{t.paymentChoose}</h2>
            <div className="payment-steps-strip">
              <span><b>1</b> Send Money</span>
              <i />
              <span><b>2</b> Copy TrxID</span>
              <i />
              <span><b>3</b> Submit</span>
            </div>
            <div className="payment-methods">
              {methods.map((item) => (
                <button
                  type="button"
                  key={item.name}
                  className={`payment-method ${
                    selectedMethod === item.name ? "selected" : ""
                  }`}
                  onClick={() => {
                    setSelectedMethod(item.name);
                    setCopied(false);
                  }}
                >
                  <PaymentMethodLogo name={item.name} />
                  {item.name}
                  {selectedMethod === item.name && <Check size={15} />}
                </button>
              ))}
            </div>

            <div className="number-box">
              <div>
                <small>{t.paymentSendTo}</small>
                <strong>{currentMethod.number}</strong>
              </div>
              <button type="button" onClick={handleCopy}>
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? t.copied : t.copy}
              </button>
            </div>

            <label>
              {t.paymentTxId}
              <input
                required
                name="transactionId"
                defaultValue={project.transaction_id || ""}
                placeholder={t.paymentTxPlaceholder}
              />
            </label>
            <p className="payment-help">{t.paymentHelp}</p>

            <div className="sms-future-note" style={{ margin: "4px 0" }}>
              <Smartphone size={15} />
              <span>{t.paymentSmsNote}</span>
            </div>

            {error && <p className="form-error">{error}</p>}

            <button
              className="green-action full-action"
              type="submit"
              disabled={submitting}
            >
              {submitting ? (
                <LoaderCircle size={15} className="spin-icon" />
              ) : null}
              {t.paymentVerifyBtn} <ArrowRight size={17} />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

export default function PaymentPage() {
  return (
    <CyberShell title="Publish website">
      <Suspense
        fallback={
          <div className="submitted-card" style={{ textAlign: "center" }}>
            Loading...
          </div>
        }
      >
        <PaymentContent />
      </Suspense>
    </CyberShell>
  );
}
