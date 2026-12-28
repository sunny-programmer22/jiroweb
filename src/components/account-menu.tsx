"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  FolderKanban,
  Globe2,
  LogOut,
  Settings,
  Shield,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useLanguage } from "@/components/language-provider";

interface AccountMenuProps {
  name: string | null;
  email: string | null;
  isAdmin: boolean;
  onSignedOut?: () => void;
}

export function AccountMenu({
  name,
  email,
  isAdmin,
  onSignedOut,
}: AccountMenuProps) {
  const router = useRouter();
  const { language, toggleLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const displayName = name?.trim() || email?.split("@")[0] || "Account";
  const initial = displayName[0]?.toUpperCase() || "U";

  async function handleLogout() {
    setSigningOut(true);
    await supabase.auth.signOut();
    setOpen(false);
    setSigningOut(false);
    onSignedOut?.();
    router.push("/");
  }

  return (
    <div className="account-menu" ref={containerRef}>
      <button
        type="button"
        className="account-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="account-avatar">{initial}</span>
        <span className="account-trigger-name">{displayName}</span>
        <ChevronDown
          size={14}
          className={`account-chevron ${open ? "is-open" : ""}`}
        />
      </button>

      {open && (
        <div className="account-dropdown" role="menu">
          <div className="account-dropdown-head">
            <span className="account-avatar is-lg">{initial}</span>
            <div className="account-dropdown-meta">
              <strong>{displayName}</strong>
              {email && <small>{email}</small>}
              <span className="account-role-pill">
                {isAdmin
                  ? language === "BN"
                    ? "অ্যাডমিন"
                    : "Admin"
                  : language === "BN"
                  ? "ক্লায়েন্ট"
                  : "Client"}
              </span>
            </div>
          </div>

          <div className="account-dropdown-list">
            <Link
              href="/dashboard"
              className="account-dropdown-item"
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <FolderKanban size={15} /> {t.navDashboard}
            </Link>
            <Link
              href="/profile"
              className="account-dropdown-item"
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <Settings size={15} />{" "}
              {language === "BN" ? "প্রোফাইল ও সেটিংস" : "Profile & Settings"}
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className="account-dropdown-item"
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                <Shield size={15} /> {t.navAdmin}
              </Link>
            )}
            <button
              type="button"
              className="account-dropdown-item"
              role="menuitem"
              onClick={() => {
                toggleLanguage();
                setOpen(false);
              }}
            >
              <Globe2 size={15} />{" "}
              {language === "BN" ? "ভাষা: English" : "Language: বাংলা"}
            </button>
          </div>

          <div className="account-dropdown-foot">
            <button
              type="button"
              className="account-dropdown-item is-danger"
              role="menuitem"
              disabled={signingOut}
              onClick={() => void handleLogout()}
            >
              <LogOut size={15} /> {t.navLogout}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
