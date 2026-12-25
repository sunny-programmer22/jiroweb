"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock3,
  Globe,
  HelpCircle,
  LoaderCircle,
  Wrench,
} from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { formatDisplayDateTime, type ProjectStatus } from "@/lib/types";

export type { ProjectStatus };

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const { t } = useLanguage();
  const labels: Record<ProjectStatus, string> = {
    pending: t.statusPending,
    "in-progress": t.statusInProgress,
    question: t.statusQuestion,
    completed: t.statusCompleted,
    published: t.statusPublished,
  };

  const Icon =
    status === "published"
      ? Globe
      : status === "completed"
      ? Check
      : status === "question"
      ? HelpCircle
      : status === "in-progress"
      ? LoaderCircle
      : Clock3;

  return (
    <span className={`status-badge status-${status}`}>
      <Icon size={14} className={status === "in-progress" ? "spin-icon" : ""} />
      {labels[status]}
    </span>
  );
}

export function StepTimeline({ status }: { status: ProjectStatus }) {
  const { language } = useLanguage();
  const steps: ProjectStatus[] = [
    "pending",
    "in-progress",
    "completed",
    "published",
  ];
  const activeIndex = status === "question" ? 1 : Math.max(0, steps.indexOf(status));

  const labels: Record<ProjectStatus, string> =
    language === "BN"
      ? {
          pending: "পেন্ডিং",
          "in-progress": "তৈরি হচ্ছে",
          question: "প্রশ্ন",
          completed: "প্রস্তুত",
          published: "পাবলিশড",
        }
      : {
          pending: "Pending",
          "in-progress": "Building",
          question: "Question",
          completed: "Prepared",
          published: "Published",
        };

  return (
    <div className="step-timeline">
      {steps.map((step, index) => (
        <div
          className={index <= activeIndex ? "step active" : "step"}
          key={step}
        >
          <span>{index < activeIndex ? <Check size={12} /> : index + 1}</span>
          <small>{labels[step]}</small>
          {index < steps.length - 1 && <i />}
        </div>
      ))}
    </div>
  );
}

export function EmptyProjects() {
  const { t } = useLanguage();
  return (
    <div className="empty-projects">
      <div className="empty-glyph">+</div>
      <h2>{t.emptyTitle}</h2>
      <p>{t.emptyDesc}</p>
      <Link href="/dashboard/projects/new" className="green-action">
        {t.createFirstProject} <ArrowRight size={17} />
      </Link>
    </div>
  );
}

export function MaintenanceNotice({
  reopenDate,
  fullScreen = false,
}: {
  reopenDate: string | null;
  fullScreen?: boolean;
}) {
  const { t, language } = useLanguage();
  const formatted = formatDisplayDateTime(reopenDate, language);

  return (
    <div className={fullScreen ? "maintenance-screen" : "maintenance-banner"}>
      <div className="maintenance-icon">
        <Wrench size={22} />
      </div>
      <div>
        <p className="section-kicker">{t.maintenanceActiveBadge}</p>
        <h3>{t.maintenanceTitle}</h3>
        <p>{t.maintenanceBody}</p>
        {formatted && (
          <div className="maintenance-date">
            <span>{t.maintenanceReopen}:</span> <strong>{formatted}</strong>
            <small>{t.maintenanceOpenAuto}</small>
          </div>
        )}
      </div>
      {fullScreen && (
        <Link href="/admin" className="outline-button compact-button">
          {t.navAdmin}
        </Link>
      )}
    </div>
  );
}
