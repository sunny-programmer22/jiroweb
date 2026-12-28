"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Globe2, LogOut, Menu, X } from "lucide-react";
import { AccountMenu } from "@/components/account-menu";
import { supabase } from "@/lib/supabase/client";
import { useLanguage } from "@/components/language-provider";

type Particle = {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  opacity: number;
};

export function PerspectiveDots({ className = "perspective-dots" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointer = useRef({ x: -1000, y: -1000 });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frame = 0;
    let particles: Particle[] = [];
    let width = 0;
    let height = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const step = width < 640 ? 34 : 30;
      const columns = Math.max(12, Math.floor(width / step));
      const rows = Math.max(12, Math.floor(height / step));
      particles = [];
      for (let x = 0; x <= columns; x += 1) {
        for (let y = 0; y <= rows; y += 1) {
          const homeX = (x / columns) * width;
          const homeY = (y / rows) * height;
          particles.push({
            homeX,
            homeY,
            x: homeX,
            y: homeY,
            opacity: 0.34 + Math.random() * 0.24,
          });
        }
      }
    };

    const paint = () => {
      ctx.clearRect(0, 0, width, height);
      for (const particle of particles) {
        const dx = pointer.current.x - particle.x;
        const dy = pointer.current.y - particle.y;
        const distance = Math.hypot(dx, dy);
        const reach = 155;
        const force = distance < reach ? (reach - distance) / reach : 0;
        if (!reducedMotion) {
          particle.x += (particle.homeX - particle.x) * 0.1 - dx * force * 0.025;
          particle.y += (particle.homeY - particle.y) * 0.1 - dy * force * 0.025;
          particle.opacity += (0.42 + force * 0.58 - particle.opacity) * 0.12;
        }
        ctx.beginPath();
        ctx.fillStyle =
          force > 0.25
            ? `rgba(225,255,210,${Math.min(1, particle.opacity)})`
            : `rgba(255,255,255,${Math.min(0.95, particle.opacity)})`;
        ctx.arc(particle.x, particle.y, 1.55 + force * 1.45, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reducedMotion) {
        frame = window.requestAnimationFrame(paint);
      }
    };

    const movePointer = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY };
    };
    const moveTouch = (event: TouchEvent) => {
      if (event.touches[0]) {
        pointer.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
      }
    };
    const leave = () => {
      pointer.current = { x: -1000, y: -1000 };
    };

    resize();
    paint();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", movePointer, { passive: true });
    window.addEventListener("touchmove", moveTouch, { passive: true });
    window.addEventListener("pointerleave", leave, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", movePointer);
      window.removeEventListener("touchmove", moveTouch);
      window.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className={compact ? "brand-mark compact" : "brand-mark"}
      aria-label="Jiroweb home"
    >
      <span className="wordmark-j">j</span>
      <span>irowe</span>
      <span className="mini-b-slot">
        <b>b</b>
        <i aria-hidden="true" />
      </span>
      <small>.online</small>
    </Link>
  );
}

export function CyberShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  const router = useRouter();
  const { language, toggleLanguage, t } = useLanguage();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!active) return;
      if (!session?.user) {
        setUserEmail(null);
        setUserName(null);
        setIsAdmin(false);
        return;
      }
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

    loadSession();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadSession();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    setUserEmail(null);
    setIsAdmin(false);
    router.push("/");
  }

  return (
    <main className="app-shell">
      <PerspectiveDots />
      <header className="app-header">
        <BrandMark compact />
        <nav aria-label="Primary navigation">
          <Link href="/dashboard">{t.navDashboard}</Link>
          {userEmail && (
            <Link href="/profile">
              {language === "BN" ? "প্রোফাইল" : "Profile"}
            </Link>
          )}
          {isAdmin && <Link href="/admin">{t.navAdmin}</Link>}
          {!userEmail && <Link href="/auth?mode=login">{t.navLogin}</Link>}
        </nav>
        <div className="header-meta">
          <button
            type="button"
            className="lang-pill"
            onClick={toggleLanguage}
            aria-label="Toggle language"
          >
            <Globe2 size={13} /> {language === "EN" ? "বাং" : "EN"}
          </button>
          {userEmail ? (
            <AccountMenu
              name={userName}
              email={userEmail}
              isAdmin={isAdmin}
              onSignedOut={() => {
                setUserEmail(null);
                setUserName(null);
                setIsAdmin(false);
              }}
            />
          ) : (
            <span className="header-title-text">
              <span className="online-dot" /> {title || "Jiroweb workspace"}
            </span>
          )}
          <button
            type="button"
            className="shell-menu-btn"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="dark-mobile-menu shell-mobile-menu">
            <Link href="/" onClick={() => setMobileMenuOpen(false)}>
              {t.navHome}
            </Link>
            <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
              {t.navDashboard}
            </Link>
            {userEmail && (
              <Link href="/profile" onClick={() => setMobileMenuOpen(false)}>
                {language === "BN" ? "প্রোফাইল ও সেটিংস" : "Profile & Settings"}
              </Link>
            )}
            {isAdmin && (
              <Link href="/admin" onClick={() => setMobileMenuOpen(false)}>
                {t.navAdmin}
              </Link>
            )}
            <button
              type="button"
              className="mobile-link"
              onClick={() => {
                toggleLanguage();
                setMobileMenuOpen(false);
              }}
            >
              <Globe2 size={14} /> {language === "EN" ? "বাংলা" : "English"}
            </button>
            {!userEmail ? (
              <Link
                href="/auth?mode=login"
                className="green-button compact-button"
                onClick={() => setMobileMenuOpen(false)}
              >
                {t.navLogin}
              </Link>
            ) : (
              <button
                type="button"
                className="mobile-link"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void handleLogout();
                }}
              >
                <LogOut size={14} /> {t.navLogout}
              </button>
            )}
          </div>
        )}
      </header>
      <div className="shell-content">{children}</div>
    </main>
  );
}
