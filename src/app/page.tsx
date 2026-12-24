"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleHelp,
  Globe2,
  Menu,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  X,
} from "lucide-react";

const projects = [
  {
    name: "Noya Atelier",
    category: "E-commerce / Fashion",
    description: "A quiet, tactile shop for an independent label built around slow design.",
    color: "#d8cbb4",
    accent: "#4a3a2b",
    label: "View project",
  },
  {
    name: "Atlas House",
    category: "Hospitality / Booking",
    description: "An editorial booking experience for a house hidden in the Sylhet hills.",
    color: "#93a68f",
    accent: "#1c3427",
    label: "View project",
  },
  {
    name: "Kola Studio",
    category: "Brand / Portfolio",
    description: "A living archive for a new generation of Bangladeshi makers.",
    color: "#b7c7d6",
    accent: "#23394a",
    label: "View project",
  },
];

const navItems = ["The studio", "Our work", "How it works"];

function Mark({ small = false }: { small?: boolean }) {
  return (
    <a href="#top" className={`brand ${small ? "brand-small" : ""}`} aria-label="Jiroweb home">
      <span>jirowe</span>
      <span className="brand-b">b</span>
      <span className="brand-dot">.</span>
    </a>
  );
}

function Wordmark({ className = "" }: { className?: string }) {
  return (
    <div className={`wordmark ${className}`} aria-label="Jiroweb">
      <span>jirowe</span>
      <span className="wordmark-b">b</span>
      <span className="wordmark-dot">.</span>
    </div>
  );
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [language, setLanguage] = useState<"EN" | "BN">("EN");
  const [showRequest, setShowRequest] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [activeProject, setActiveProject] = useState(0);

  const isBangla = language === "BN";
  const rotatingWords = useMemo(
    () => (isBangla ? ["ভাবনা", "স্বপ্ন", "পরিচয়"] : ["idea", "signal", "future"]),
    [isBangla],
  );
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => setWordIndex((current) => (current + 1) % rotatingWords.length), 2400);
    return () => window.clearInterval(interval);
  }, [rotatingWords]);

  function handleRequestSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <main id="top" className="site-shell">
      <div className="grain" aria-hidden="true" />
      <div className="dot-field" aria-hidden="true">
        {Array.from({ length: 52 }, (_, index) => (
          <i key={index} style={{ "--i": index } as React.CSSProperties} />
        ))}
      </div>

      <nav className="top-nav" aria-label="Main navigation">
        <Mark small />
        <div className="nav-links">
          {navItems.map((item, index) => (
            <a key={item} href={`#${["studio", "work", "process"][index]}`}>
              {item}
            </a>
          ))}
        </div>
        <div className="nav-actions">
          <button className="language-toggle" onClick={() => setLanguage(language === "EN" ? "BN" : "EN")} aria-label="Toggle language">
            {language} <ChevronDown size={13} />
          </button>
          <button className="talk-button" onClick={() => setShowRequest(true)}>
            Start a project <ArrowUpRight size={16} />
          </button>
          <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Open menu" aria-expanded={menuOpen}>
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
        {menuOpen && (
          <div className="mobile-menu">
            {navItems.map((item, index) => <a key={item} href={`#${["studio", "work", "process"][index]}`} onClick={() => setMenuOpen(false)}>{item}</a>)}
            <button onClick={() => { setShowRequest(true); setMenuOpen(false); }}>Start a project <ArrowUpRight size={15} /></button>
          </div>
        )}
      </nav>

      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-line" /> Independent digital studio · Dhaka</p>
          <h1>
            We turn your <span className="italic-word">{rotatingWords[wordIndex]}</span>
            <br /> into something people <span className="underlined-word">remember.</span>
          </h1>
          <p className="hero-intro">Websites with a point of view, built for people who care about the details. From first sketch to the first hello from your customer.</p>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => setShowRequest(true)}>Tell us your idea <ArrowUpRight size={18} /></button>
            <a className="text-link" href="#work">See our work <span>↘</span></a>
          </div>
          <div className="hero-note"><Sparkles size={15} /><span>Currently taking on projects for <strong>2025</strong></span></div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="hero-sculpture">
            <div className="sculpture-shape shape-cube" />
            <div className="sculpture-shape shape-pyramid" />
            <div className="sculpture-shadow" />
          </div>
          <div className="art-caption"><span>01</span><span>Playful by<br />nature.</span></div>
        </div>
      </section>

      <section className="marquee-strip" aria-label="Studio specialties">
        <div className="marquee-track">
          {["Strategy", "Brand worlds", "Digital experiences", "Built with care", "Strategy", "Brand worlds", "Digital experiences", "Built with care"].map((item, index) => <span key={`${item}-${index}`}>{item} <b>✳</b></span>)}
        </div>
      </section>

      <section className="studio-section section-wrap" id="studio">
        <div className="section-label"><span>About the studio</span><span className="label-arrow">↘</span></div>
        <div className="studio-grid">
          <h2>Small team.<br /><em>Big intention.</em></h2>
          <div className="studio-body">
            <p>Jiroweb is a small, independent digital studio for the unusually ambitious. We make websites that feel as good as the work they represent — clear in purpose, warm in character, and a little bit unexpected.</p>
            <p>We believe the internet can still be personal. So we listen closely, ask better questions, and sweat the small stuff that makes a big difference.</p>
            <a href="#process" className="text-link">More about us <span>↘</span></a>
          </div>
        </div>
        <div className="studio-stats">
          <div><strong>06</strong><span>Years making<br />things online</span></div>
          <div><strong>28</strong><span>Brands given<br />a new home</span></div>
          <div><strong>04</strong><span>People behind<br />the pixels</span></div>
          <div className="stats-sketch">✳<br /><small>Good ideas<br />welcome here.</small></div>
        </div>
      </section>

      <section className="work-section section-wrap" id="work">
        <div className="section-heading-row">
          <div className="section-label"><span>Selected work</span><span className="label-arrow">↘</span></div>
          <p>Some recent things<br />we are proud of.</p>
        </div>
        <div className="projects-layout">
          <div className="project-preview" style={{ background: projects[activeProject].color }}>
            <div className="preview-noise" />
            <div className="preview-ui"><span>{projects[activeProject].name}</span><span>Menu ↗</span></div>
            <div className="preview-art" style={{ color: projects[activeProject].accent }}>
              {activeProject === 0 ? <><div className="arch arch-left" /><div className="arch arch-right" /><div className="arch arch-center" /><p>made slowly<br /><i>for you.</i></p></> : activeProject === 1 ? <><div className="house-shape" /><div className="sun-disc" /><p>stay a little<br /><i>longer.</i></p></> : <><div className="orbital-ring" /><div className="blue-orb" /><p>form follows<br /><i>feeling.</i></p></>}
            </div>
            <div className="preview-footer"><span>{projects[activeProject].category}</span><span>2024 / 25</span></div>
          </div>
          <div className="project-list">
            {projects.map((project, index) => (
              <button key={project.name} className={`project-row ${activeProject === index ? "active" : ""}`} onMouseEnter={() => setActiveProject(index)} onClick={() => setActiveProject(index)}>
                <span className="project-number">0{index + 1}</span>
                <span className="project-info"><strong>{project.name}</strong><small>{project.category}</small></span>
                <ArrowUpRight className="project-arrow" size={19} />
              </button>
            ))}
            <a className="all-work-link" href="#work">All projects <ArrowUpRight size={17} /></a>
          </div>
        </div>
      </section>

      <section className="process-section section-wrap" id="process">
        <div className="section-label"><span>How it works</span><span className="label-arrow">↘</span></div>
        <div className="process-grid">
          <h2>From a rough idea<br />to <em>something real.</em></h2>
          <div className="process-list">
            <div className="process-item"><span>01</span><div><h3>We listen</h3><p>You tell us what you are building, what matters, and where you want to go. No jargon required.</p></div><span className="process-icon">◌</span></div>
            <div className="process-item"><span>02</span><div><h3>We make sense of it</h3><p>We find the thread, shape the direction, and bring a clear point of view to the table.</p></div><span className="process-icon">◇</span></div>
            <div className="process-item"><span>03</span><div><h3>We build it together</h3><p>Regular check-ins, honest conversations, and a digital home that feels unmistakably yours.</p></div><span className="process-icon">✳</span></div>
          </div>
        </div>
      </section>

      <section className="cta-section section-wrap">
        <div className="cta-card">
          <div className="cta-spark">✳</div>
          <p className="eyebrow">Have a good one?</p>
          <h2>Let&apos;s make it<br /><em>worth looking at.</em></h2>
          <button className="primary-button light-button" onClick={() => setShowRequest(true)}>Start a project <ArrowUpRight size={18} /></button>
          <div className="cta-orbit" aria-hidden="true" />
        </div>
      </section>

      <footer className="footer section-wrap">
        <div className="footer-top"><Wordmark className="footer-wordmark" /><p>Digital work for<br />people with something<br />to say.</p></div>
        <div className="footer-bottom"><span>© 2025 Jiroweb studio</span><div className="footer-links"><a href="mailto:hello@jiroweb.com">Email</a><a href="#top">Facebook</a><a href="#top">Instagram</a><a href="#top"><Globe2 size={15} /> English</a></div><span>Made with intention ↗</span></div>
      </footer>

      {showRequest && (
        <div className="modal-backdrop" role="presentation" onClick={() => setShowRequest(false)}>
          <div className="request-modal" role="dialog" aria-modal="true" aria-labelledby="request-title" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowRequest(false)} aria-label="Close"><X size={18} /></button>
            {!submitted ? <>
              <p className="eyebrow">Start a conversation</p>
              <h2 id="request-title">Tell us what you&apos;re<br /><em>thinking about.</em></h2>
              <p className="modal-subtitle">A few words is plenty. We&apos;ll get back to you within two working days.</p>
              <form onSubmit={handleRequestSubmit} className="request-form">
                <label>Your name<input required name="name" placeholder="e.g. Ayesha Rahman" /></label>
                <label>Email address<input required type="email" name="email" placeholder="you@example.com" /></label>
                <label>What are you building?<textarea required name="idea" rows={4} placeholder="Tell us a little about your project..." /></label>
                <button className="primary-button" type="submit">Send request <Send size={16} /></button>
              </form>
            </> : <div className="success-state"><div className="success-icon"><Check size={25} /></div><h2>We got it.</h2><p>Thanks for reaching out. A real person from our studio will reply soon.</p><button className="text-link" onClick={() => setShowRequest(false)}>Close <span>↘</span></button></div>}
          </div>
        </div>
      )}

      <div className="floating-contact" aria-label="Contact options"><a href="tel:+8801700000000" aria-label="Call us"><Phone size={17} /></a><a href="#top" aria-label="Message us"><MessageCircle size={17} /></a><a href="#top" aria-label="Telegram"><Send size={16} /></a><span className="contact-hint"><CircleHelp size={14} /> Talk to us</span></div>
    </main>
  );
}
