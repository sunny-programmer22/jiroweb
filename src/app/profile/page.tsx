"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Globe2,
  KeyRound,
  LoaderCircle,
  LogOut,
  Save,
  Shield,
  User,
} from "lucide-react";
import { CyberShell } from "@/components/cyber-shell";
import { useLanguage } from "@/components/language-provider";
import { getCurrentUserAndProfile } from "@/lib/data";
import { supabase } from "@/lib/supabase/client";
import { formatDisplayDateTime, type Profile } from "@/lib/types";

export default function ProfilePage() {
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const [fullName, setFullName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);

  const [signingOut, setSigningOut] = useState(false);

  const bn = language === "BN";

  useEffect(() => {
    let active = true;
    async function init() {
      const { userId: uid, email: userEmail, profile: userProfile } =
        await getCurrentUserAndProfile();
      if (!active) return;
      if (!uid) {
        router.replace("/auth?mode=login");
        return;
      }
      setUserId(uid);
      setEmail(userEmail);
      setProfile(userProfile);
      setFullName(userProfile?.full_name || "");
      setLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) return;
    const trimmed = fullName.trim();
    if (!trimmed) {
      setNameFeedback({
        text: bn ? "আপনার নাম লিখুন।" : "Please enter your name.",
        isError: true,
      });
      return;
    }

    setSavingName(true);
    setNameFeedback(null);

    const [{ error: profileErr }, { error: authErr }] = await Promise.all([
      supabase
        .from("profiles")
        .update({ full_name: trimmed })
        .eq("id", userId),
      supabase.auth.updateUser({ data: { full_name: trimmed } }),
    ]);

    setSavingName(false);

    if (profileErr || authErr) {
      setNameFeedback({
        text: profileErr?.message || authErr?.message || "Failed to update profile.",
        isError: true,
      });
      return;
    }

    setProfile((prev) => (prev ? { ...prev, full_name: trimmed } : prev));
    setNameFeedback({
      text: bn ? "প্রোফাইল সফলভাবে আপডেট হয়েছে।" : "Profile updated successfully.",
    });
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 8) {
      setPasswordFeedback({
        text: bn
          ? "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।"
          : "Password must be at least 8 characters.",
        isError: true,
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        text: bn ? "পাসওয়ার্ড দুটি মেলেনি।" : "Passwords do not match.",
        isError: true,
      });
      return;
    }

    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPassword(false);

    if (error) {
      setPasswordFeedback({ text: error.message, isError: true });
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setPasswordFeedback({
      text: bn
        ? "পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।"
        : "Password updated successfully.",
    });
  }

  async function handleLogout() {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push("/");
  }

  const displayName =
    profile?.full_name || email?.split("@")[0] || (bn ? "ব্যবহারকারী" : "User");
  const initial = displayName[0]?.toUpperCase() || "U";

  return (
    <CyberShell title={bn ? "প্রোফাইল ও সেটিংস" : "Profile & settings"}>
      <div className="dashboard-page">
        <Link href="/dashboard" className="back-link">
          <ArrowLeft size={15} /> {t.backWorkspace}
        </Link>

        <div className="page-heading" style={{ marginTop: 24 }}>
          <div>
            <p className="section-kicker">
              {bn ? "আপনার অ্যাকাউন্ট" : "Your account"}
            </p>
            <h1>{bn ? "প্রোফাইল ও সেটিংস।" : "Profile & settings."}</h1>
            <p>
              {bn
                ? "আপনার নাম, ভাষা, পাসওয়ার্ড এবং সেশন এখান থেকে নিয়ন্ত্রণ করুন।"
                : "Manage your name, language preference, password, and session."}
            </p>
          </div>
          <button
            type="button"
            className="reject-button logout-hero-btn"
            disabled={signingOut}
            onClick={() => void handleLogout()}
          >
            {signingOut ? (
              <LoaderCircle size={15} className="spin-icon" />
            ) : (
              <LogOut size={15} />
            )}
            {t.navLogout}
          </button>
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
        ) : (
          <div className="profile-grid">
            <section className="detail-panel profile-card">
              <div className="profile-summary-head">
                <span className="account-avatar is-xl">{initial}</span>
                <div>
                  <h2>{displayName}</h2>
                  <p>{email}</p>
                  <div className="profile-badges">
                    <span className="account-role-pill">
                      {profile?.role === "admin"
                        ? bn
                          ? "অ্যাডমিন"
                          : "Admin"
                        : bn
                        ? "ক্লায়েন্ট"
                        : "Client"}
                    </span>
                    {profile?.created_at && (
                      <small>
                        {bn ? "যোগ দিয়েছেন: " : "Joined: "}
                        {formatDisplayDateTime(profile.created_at, language)}
                      </small>
                    )}
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="profile-form">
                <label>
                  <span>
                    <User size={12} style={{ display: "inline", marginRight: 6 }} />
                    {t.fieldName}
                  </span>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    placeholder={bn ? "আপনার পুরো নাম" : "Your full name"}
                  />
                </label>
                <label>
                  {t.fieldEmail}
                  <input value={email || ""} disabled />
                </label>
                {nameFeedback && (
                  <p
                    className={
                      nameFeedback.isError ? "form-error" : "form-success"
                    }
                  >
                    {nameFeedback.text}
                  </p>
                )}
                <button
                  type="submit"
                  className="green-action"
                  style={{ justifySelf: "start" }}
                  disabled={savingName}
                >
                  {savingName ? (
                    <LoaderCircle size={15} className="spin-icon" />
                  ) : (
                    <Save size={15} />
                  )}
                  {bn ? "প্রোফাইল সেভ করুন" : "Save profile"}
                </button>
              </form>
            </section>

            <div className="profile-side">
              <section className="detail-panel profile-card">
                <div className="panel-heading">
                  <h2>
                    <Globe2
                      size={16}
                      style={{ display: "inline", marginRight: 7 }}
                    />
                    {bn ? "ভাষা নির্বাচন" : "Language preference"}
                  </h2>
                </div>
                <p className="side-note" style={{ marginBottom: 16 }}>
                  {bn
                    ? "ওয়েবসাইটের জন্য আপনার পছন্দের ভাষা বেছে নিন।"
                    : "Choose your preferred display language."}
                </p>
                <div className="language-choice-row">
                  <button
                    type="button"
                    className={`language-choice ${bn ? "active" : ""}`}
                    onClick={() => setLanguage("BN")}
                  >
                    {bn && <Check size={14} />} বাংলা (Bangla)
                  </button>
                  <button
                    type="button"
                    className={`language-choice ${!bn ? "active" : ""}`}
                    onClick={() => setLanguage("EN")}
                  >
                    {!bn && <Check size={14} />} English
                  </button>
                </div>
              </section>

              <section className="detail-panel profile-card">
                <div className="panel-heading">
                  <h2>
                    <KeyRound
                      size={16}
                      style={{ display: "inline", marginRight: 7 }}
                    />
                    {bn ? "পাসওয়ার্ড পরিবর্তন" : "Change password"}
                  </h2>
                </div>
                <form onSubmit={handleChangePassword} className="profile-form">
                  <label>
                    {bn ? "নতুন পাসওয়ার্ড" : "New password"}
                    <input
                      type="password"
                      minLength={8}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={
                        bn ? "কমপক্ষে ৮ অক্ষর" : "At least 8 characters"
                      }
                    />
                  </label>
                  <label>
                    {t.fieldConfirmPassword}
                    <input
                      type="password"
                      minLength={8}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={
                        bn ? "পাসওয়ার্ড পুনরায় লিখুন" : "Repeat password"
                      }
                    />
                  </label>
                  {passwordFeedback && (
                    <p
                      className={
                        passwordFeedback.isError ? "form-error" : "form-success"
                      }
                    >
                      {passwordFeedback.text}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="green-action"
                    style={{ justifySelf: "start" }}
                    disabled={savingPassword}
                  >
                    {savingPassword ? (
                      <LoaderCircle size={15} className="spin-icon" />
                    ) : (
                      <KeyRound size={15} />
                    )}
                    {bn ? "পাসওয়ার্ড আপডেট করুন" : "Update password"}
                  </button>
                </form>
              </section>

              <section className="detail-panel profile-card">
                <div className="panel-heading">
                  <h2>
                    <Shield
                      size={16}
                      style={{ display: "inline", marginRight: 7 }}
                    />
                    {bn ? "দ্রুত লিংক ও সেশন" : "Quick links & session"}
                  </h2>
                </div>
                <div className="contact-links" style={{ marginTop: 14 }}>
                  <Link href="/dashboard">{t.navDashboard}</Link>
                  {profile?.role === "admin" && (
                    <Link href="/admin">{t.navAdmin}</Link>
                  )}
                  <button
                    type="button"
                    className="reject-button"
                    disabled={signingOut}
                    onClick={() => void handleLogout()}
                  >
                    <LogOut size={14} /> {t.navLogout}
                  </button>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </CyberShell>
  );
}
