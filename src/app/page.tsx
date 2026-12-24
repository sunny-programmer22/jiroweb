"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Globe2,
  Menu,
  MessageCircle,
  Phone,
  Send,
  X,
} from "lucide-react";

type Particle = {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  radius: number;
  drift: number;
};

function ReactiveDots() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    let animationFrame = 0;
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    const pointer = { x: -1000, y: -1000, active: false };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const density = width < 700 ? 48 : Math.min(118, Math.round((width * height) / 11500));
      particles = Array.from({ length: density }, (_, index) => {
        const x = (index * 83.17) % width;
        const y = (index * 137.43) % height;
        return { x, y, homeX: x, homeY: y, radius: index % 5 === 0 ? 1.45 : 0.9, drift: index * 0.17 };
      });
    };

    const paint = (time = 0) => {
      context.clearRect(0, 0, width, height);
      for (const particle of particles) {
        const distanceX = particle.x - pointer.x;
        const distanceY = particle.y - pointer.y;
        const distance = Math.sqrt(distanceX * distanceX + distanceY * distanceY) || 1;
        const reach = 145;
        if (pointer.active && distance < reach) {
          const force = (1 - distance / reach) * 19;
          particle.x += (distanceX / distance) * force * 0.075;
          particle.y += (distanceY / distance) * force * 0.075;
        }
        if (!reducedMotion) {
          particle.x += (particle.homeX - particle.x) * 0.009 + Math.sin(time * 0.00045 + particle.drift) * 0.018;
          particle.y += (particle.homeY - particle.y) * 0.009 + Math.cos(time * 0.00038 + particle.drift) * 0.018;
        } else {
          particle.x = particle.homeX;
          particle.y = particle.homeY;
        }
        const glow = pointer.active && distance < reach ? 1 - distance / reach : 0;
        context.beginPath();
        context.fillStyle = `rgba(255, 255, 255, ${0.22 + glow * 0.74})`;
        context.arc(particle.x, particle.y, particle.radius + glow * 1.2, 0, Math.PI * 2);
        context.fill();
      }
      if (!reducedMotion) animationFrame = window.requestAnimationFrame(paint);
    };

    const movePointer = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    };
    const leavePointer = () => { pointer.active = false; };

    resize();
    paint();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", movePointer, { passive: true });
    window.addEventListener("pointerleave", leavePointer, { passive: true });
    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", movePointer);
      window.removeEventListener("pointerleave", leavePointer);
    };
  }, []);

  return <canvas ref={canvasRef} className="reactive-dots" aria-hidden="true" />;
}

function Wordmark() {
  return (
    <div className="hero-wordmark" aria-label="jiroweb.com">
      <span>jirowe</span><span className="wordmark-b">b</span><span className="wordmark-dot">.</span><span>com</span>
      <span className="wordmark-cursor" aria-hidden="true" />
      <span className="wordmark-castle" aria-hidden="true" />
    </div>
  );
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [language, setLanguage] = useState<"EN" | "BN">("EN");
  const [showRequest, setShowRequest] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const content = language === "BN" ? {
    slogan: "যাত্রা শুরু হোক শূন্য থেকেই",
    intro: "আপনার ভাবনাকে একটি সুন্দর, দ্রুত এবং স্মরণীয় ওয়েবসাইটে রূপ দিই।",
    action: "প্রজেক্ট শুরু করুন",
    status: "এখন নতুন প্রজেক্ট নেওয়া হচ্ছে",
  } : {
    slogan: "যাত্রা শুরু হোক শূন্য থেকেই",
    intro: "Tell us what you want to build. We turn the first thought into a clear, memorable website.",
    action: "Start a project",
    status: "Accepting new website requests",
  };

  return (
    <main id="top" className="dark-site">
      <ReactiveDots />
      <div className="ambient-orb ambient-orb-one" aria-hidden="true" />
      <div className="ambient-orb ambient-orb-two" aria-hidden="true" />

      <header className="dark-nav">
        <a href="#top" className="mini-brand" aria-label="Jiroweb home">jiroweb<span>.com</span></a>
        <nav className="dark-nav-links" aria-label="Main navigation">
          <a href="#services">Services</a><a href="#projects">Projects</a><a href="#process">How it works</a>
        </nav>
        <div className="dark-nav-actions">
          <button className="dark-language" onClick={() => setLanguage(language === "EN" ? "BN" : "EN")} aria-label="Change language">{language}<ChevronDown size={13} /></button>
          <button className="green-button compact-button" onClick={() => setShowRequest(true)}>{content.action}<ArrowUpRight size={16} /></button>
          <button className="dark-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation menu" aria-expanded={menuOpen}>{menuOpen ? <X size={19} /> : <Menu size={19} />}</button>
        </div>
        {menuOpen && <div className="dark-mobile-menu"><a href="#services" onClick={() => setMenuOpen(false)}>Services</a><a href="#projects" onClick={() => setMenuOpen(false)}>Projects</a><a href="#process" onClick={() => setMenuOpen(false)}>How it works</a><button className="green-button" onClick={() => { setShowRequest(true); setMenuOpen(false); }}>{content.action}<ArrowUpRight size={15} /></button></div>}
      </header>

      <section className="dark-hero">
        <div className="hero-topline"><span className="live-indicator" />{content.status}<span className="topline-rule" /><span>Dhaka, Bangladesh</span></div>
        <Wordmark />
        <p className="hero-slogan">{content.slogan}</p>
        <div className="hero-underword"><span className="typing-block">{content.intro}</span><span className="typing-cursor" /></div>
        <div className="hero-cta-row"><button className="green-button hero-button" onClick={() => setShowRequest(true)}>{content.action}<ArrowUpRight size={18} /></button><a className="outline-button" href="#projects">Explore our work <ArrowUpRight size={16} /></a></div>
        <div className="hero-stage" aria-hidden="true"><div className="glass-cube"><i /><i /><i /><i /><i /><i /></div><div className="glass-pyramid" /><div className="stage-floor" /></div>
        <div className="hero-bottom-note"><span>Scroll to discover</span><span className="scroll-line" /><span>Websites made with intention</span></div>
      </section>

      <section className="dark-section service-section" id="services">
        <div className="section-kicker">What we make</div>
        <div className="section-lead"><h2>From a blank page<br /><em>to your own place</em> online.</h2><p>We build the digital home your idea deserves. Strategy, design, development and launch, handled in one clear process.</p></div>
        <div className="service-grid"><article><span className="service-symbol">01</span><h3>Business websites</h3><p>Fast, polished websites that make your business easy to trust and easier to find.</p></article><article><span className="service-symbol">02</span><h3>Personal brands</h3><p>A distinct online presence for your work, your story and the next opportunity.</p></article><article><span className="service-symbol">03</span><h3>Online stores</h3><p>Simple shopping experiences that keep the focus on what you sell.</p></article></div>
      </section>

      <section className="dark-section project-section" id="projects"><div className="section-kicker">Selected projects</div><div className="project-heading"><h2>Good work should<br /><em>feel like you.</em></h2><a href="#top" className="text-arrow">See all projects <ArrowUpRight size={16} /></a></div><div className="project-showcase"><div className="project-card project-card-one"><span>Noya Atelier</span><strong>made slowly<br /><em>for you.</em></strong><small>Brand and e-commerce</small></div><div className="project-card project-card-two"><span>Atlas House</span><strong>stay a little<br /><em>longer.</em></strong><small>Hospitality and booking</small></div></div></section>

      <section className="dark-section process-section" id="process"><div className="process-copy"><div className="section-kicker">The process</div><h2>Start with the<br /><em>first sentence.</em></h2><p>You do not need a perfect brief. Send the rough idea, and we will help you find the shape inside it.</p><button className="green-button" onClick={() => setShowRequest(true)}>{content.action}<ArrowUpRight size={17} /></button></div><div className="process-steps"><div><span>01</span><h3>Describe it</h3><p>Share your idea in your own words.</p></div><div><span>02</span><h3>Shape it</h3><p>We reply, ask questions and set a clear direction.</p></div><div><span>03</span><h3>Launch it</h3><p>Your website goes live when it is ready.</p></div></div></section>

      <section className="dark-cta"><div className="cta-grid-lines" aria-hidden="true" /><div className="section-kicker">Your next chapter</div><h2>Have an idea?<br /><em>Let&apos;s make it real.</em></h2><button className="green-button hero-button" onClick={() => setShowRequest(true)}>{content.action}<ArrowUpRight size={18} /></button></section>

      <footer className="dark-footer"><div><a href="#top" className="footer-brand">jiroweb<span>.com</span></a><p>Websites for people<br />with something to build.</p></div><div className="footer-contact"><a href="mailto:hello@jiroweb.com">hello@jiroweb.com</a><a href="tel:+8801700000000">+880 1700 000 000</a><div className="social-links"><a href="#top" aria-label="Facebook">Facebook</a><a href="#top" aria-label="Instagram">Instagram</a><a href="#top" aria-label="Telegram"><Send size={15} /> Telegram</a></div></div><div className="footer-bottom"><span>© 2025 Jiroweb</span><span>Built in Bangladesh</span><span><Globe2 size={14} /> EN / BN</span></div></footer>

      <div className="contact-dock" aria-label="Contact options"><a href="tel:+8801700000000" aria-label="Call Jiroweb"><Phone size={16} /></a><a href="#top" aria-label="Message Jiroweb"><MessageCircle size={16} /></a><a href="#top" aria-label="Send on Telegram"><Send size={16} /></a></div>

      {showRequest && <div className="dark-modal-backdrop" onClick={() => setShowRequest(false)}><div className="dark-request-modal" role="dialog" aria-modal="true" aria-labelledby="request-title" onClick={(event) => event.stopPropagation()}><button className="dark-modal-close" onClick={() => setShowRequest(false)} aria-label="Close"><X size={19} /></button>{!submitted ? <><div className="section-kicker">Start a project</div><h2 id="request-title">Tell us what you<br /><em>want to build.</em></h2><p>Send the first version of your idea. We will reply with the next step.</p><form onSubmit={(event) => { event.preventDefault(); setSubmitted(true); }}><label>Name<input name="name" required /></label><label>Email<input name="email" type="email" required /></label><label>Your project idea<textarea name="idea" rows={4} required /></label><button className="green-button" type="submit">Send request <Send size={16} /></button></form></> : <div className="request-success"><div><Check size={22} /></div><h2>Request received.</h2><p>Thank you. The Jiroweb team will reply soon.</p><button className="outline-button" onClick={() => setShowRequest(false)}>Close <X size={15} /></button></div>}</div></div>}
    </main>
  );
}
