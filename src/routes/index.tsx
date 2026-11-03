import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vesper AI — Operational AI Infrastructure" },
      {
        name: "description",
        content:
          "Vesper AI builds websites, apps, games and Minecraft plugins from a single chat. Start for free.",
      },
      { property: "og:title", content: "Vesper AI — Operational AI Infrastructure" },
      {
        property: "og:description",
        content:
          "Vesper AI builds websites, apps, games and Minecraft plugins from a single chat. Start for free.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Instrument+Serif:ital@1&display=swap",
      },
    ],
  }),
  component: Landing,
});

const MARK = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <g transform="rotate(-30 12 12)" fill="currentColor">
      <circle cx="7.3" cy="3.2" r="1.45" />
      <rect x="5.5" y="4.7" width="3.6" height="14.6" rx="1.8" />
      <rect x="14.9" y="4.7" width="3.6" height="14.6" rx="1.8" />
      <circle cx="16.7" cy="20.8" r="1.45" />
    </g>
  </svg>
);

const CSS = `
.lp, .lp * { box-sizing: border-box; margin: 0; padding: 0; }
.lp { background:#000; color:#fff; font-family:"Inter",system-ui,-apple-system,"Segoe UI",sans-serif;
  -webkit-font-smoothing:antialiased; min-height:100vh; min-height:100dvh; position:relative; overflow-x:hidden; }
.lp a { color:inherit; text-decoration:none; }
.lp button { font-family:inherit; }
.lp-grain { position:fixed; inset:0; z-index:100; pointer-events:none; opacity:.06; mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
.lp-page { position:relative; z-index:1; display:grid; grid-template-rows:auto 1fr auto; min-height:100vh; min-height:100dvh; }
.lp-header { display:grid; grid-template-columns:1fr auto 1fr; align-items:center; padding:22px 40px 10px; position:relative; z-index:50; }
.lp-logo { display:inline-flex; align-items:center; gap:9px; justify-self:start; font-size:15.5px; font-weight:600; letter-spacing:-.03em; position:relative; z-index:80; }
.lp-logo svg { width:22px; height:22px; }
.lp-logo em { font-style:normal; font-weight:400; }
.lp-nav { display:flex; align-items:center; gap:8px; justify-self:center; }
.lp-nav a { position:relative; isolation:isolate; overflow:hidden; display:inline-flex; align-items:center; height:40px; padding:0 18px;
  border-radius:7px; border:1px solid rgba(198,198,198,.55); background:linear-gradient(105deg,#050505 0%,#2a2a2a 48%,#4a4a4a 100%);
  color:#f3f3f3; font-size:14px; font-weight:400; letter-spacing:-.01em; white-space:nowrap;
  transition:background .35s ease,border-color .35s ease,box-shadow .35s ease; }
.lp-nav a::before { content:""; position:absolute; inset:0; z-index:-1; pointer-events:none;
  background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.16) 50%,transparent 70%);
  transform:translateX(-120%); transition:transform .6s ease; }
.lp-nav a:hover { border-color:rgba(235,235,235,.9); background:linear-gradient(105deg,#111 0%,#3a3a3a 45%,#6a6a6a 100%); box-shadow:0 0 18px rgba(200,210,230,.18); }
.lp-nav a:hover::before { transform:translateX(120%); }
.lp-cta { justify-self:end; position:relative; z-index:80; }
.lp-burger { display:none; position:relative; z-index:80; width:42px; height:42px; border-radius:6px; border:1px solid rgba(255,255,255,.16);
  background:rgba(8,8,8,.55); cursor:pointer; place-items:center; align-content:center; gap:5px; }
.lp-burger span { display:block; width:16px; height:1.5px; background:#fff; border-radius:1px; }
.lp-menu-backdrop { display:none; }
.lp-btn { position:relative; isolation:isolate; overflow:hidden; display:inline-flex; align-items:center; justify-content:center;
  height:40px; padding:0 16px; border-radius:6px; font-size:13.5px; font-weight:500; letter-spacing:-.02em; line-height:1;
  white-space:nowrap; cursor:pointer; border:1px solid transparent; background:none; color:inherit;
  transition:background .35s ease,border-color .35s ease,box-shadow .35s ease; }
.lp-btn::after { content:""; position:absolute; inset:0; pointer-events:none;
  background:linear-gradient(115deg,transparent 20%,rgba(255,255,255,.45) 48%,transparent 76%);
  transform:translateX(-130%); transition:transform .65s ease; }
.lp-btn:hover::after { transform:translateX(130%); }
.lp-btn-solid { background:linear-gradient(180deg,#fff 0%,#e7e7e7 48%,#cfcfcf 100%); color:#111; border-color:#fff; box-shadow:inset 0 1px 0 rgba(255,255,255,.95); }
.lp-btn-solid:hover { box-shadow:inset 0 1px 0 #fff,0 0 22px rgba(186,208,255,.35),0 8px 18px rgba(255,255,255,.12); }
.lp-btn-ghost { background:linear-gradient(135deg,rgba(255,255,255,.12),rgba(0,0,0,.5) 46%,rgba(150,170,200,.1));
  color:#fff; border-color:rgba(198,198,198,.55); backdrop-filter:blur(16px); box-shadow:inset 0 1px 0 rgba(255,255,255,.12); }
.lp-btn-ghost:hover { border-color:rgba(220,230,255,.8); box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 0 24px rgba(170,200,255,.28); }
.lp-hero { display:flex; align-items:flex-end; justify-content:center; padding:8px 24px 85px; min-height:0; }
.lp-copy { position:relative; z-index:1; display:flex; flex-direction:column; align-items:center; text-align:center; max-width:860px; width:100%; }
.lp-badge { display:inline-flex; align-items:center; gap:8px; margin-bottom:22px; padding:9px 15px; border-radius:5px;
  background:linear-gradient(90deg,#7d7d7d 0%,#2a2a2a 52%,#0a0a0a 100%); color:#f2f2f2; font-size:12.5px; letter-spacing:-.01em; }
.lp-badge svg { width:18px; height:20px; fill:#fff; filter:drop-shadow(0 0 3px rgba(255,255,255,.45)); }
.lp-h1 { display:flex; flex-direction:column; align-items:center; font-weight:500; font-size:48px; letter-spacing:-.045em; line-height:1.12; }
.lp-h1 .line { display:block; overflow:hidden; padding:.06em .15em .14em; }
.lp-h1 em { font-family:"Instrument Serif","Times New Roman",serif; font-style:italic; font-weight:400; font-size:1.08em; letter-spacing:-.03em; color:#9a9a9a; }
.lp-lede { max-width:470px; margin-top:18px; color:#9a9a9a; font-size:15.5px; line-height:1.55; letter-spacing:-.015em; }
.lp-actions { display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-top:26px; }
.lp-actions .lp-btn { height:42px; padding:0 18px; }
.lp-stats { display:flex; align-items:center; justify-content:space-between; gap:24px; padding:0 72px 36px; color:#d8d8d8; }
.lp-stat { display:inline-flex; align-items:center; gap:14px; font-size:13.5px; letter-spacing:-.015em; white-space:nowrap; }
.lp-stat svg { width:20px; height:20px; flex:none; }
.lp-stat svg.wide { width:38px; height:21px; }
@media (min-width:901px) { html:has(.lp) { overflow:hidden; } .lp { height:100vh; height:100dvh; overflow:hidden; } }
@media (min-width:1600px) {
  .lp-h1 { font-size:64px; } .lp-lede { font-size:18px; max-width:540px; } .lp-stats { padding:0 96px 44px; } .lp-header { padding:28px 64px 10px; }
  .lp-stat { font-size:15px; } .lp-badge { font-size:13.5px; } .lp-actions { margin-top:30px; } .lp-btn { font-size:15px; height:44px; } .lp-nav a { font-size:15px; height:44px; }
}
@media (min-width:901px) and (max-width:1279px) {
  .lp-h1 { font-size:42px; } .lp-lede { font-size:15px; max-width:440px; } .lp-header { padding:16px 28px 10px; }
  .lp-stats { padding:0 36px 28px; } .lp-hero { padding-bottom:64px; } .lp-nav a { height:36px; padding:0 14px; font-size:13px; }
}
@media (max-width:900px) {
  .lp { height:auto; overflow-y:auto; }
  .lp-header { grid-template-columns:1fr auto auto; gap:8px; padding:18px 16px 10px; }
  .lp-burger { display:grid; }
  .lp-menu-backdrop { display:block; position:fixed; inset:0; z-index:40; background:rgba(8,8,8,.42); opacity:0; visibility:hidden;
    transition:opacity .28s ease,visibility .28s ease,backdrop-filter .28s ease; }
  .lp-menu-open .lp-menu-backdrop { opacity:1; visibility:visible; backdrop-filter:blur(24px); }
  .lp-menu-open .lp-burger span:nth-child(1) { transform:translateY(6.5px) rotate(45deg); }
  .lp-menu-open .lp-burger span:nth-child(2) { opacity:0; }
  .lp-menu-open .lp-burger span:nth-child(3) { transform:translateY(-6.5px) rotate(-45deg); }
  .lp-menu-open { overflow:hidden; }
  .lp-burger span { transition:transform .25s,opacity .2s; }
  .lp-nav { position:fixed; inset:0; z-index:45; flex-direction:column; justify-content:center; align-items:stretch; gap:12px;
    padding:96px 22px 32px; opacity:0; visibility:hidden; transition:opacity .28s ease,visibility .28s ease; }
  .lp-menu-open .lp-nav { opacity:1; visibility:visible; }
  .lp-nav a { width:100%; height:56px; justify-content:center; font-size:19px; border-radius:10px; }
  .lp-hero { padding:20px 20px 64px; }
  .lp-stats { flex-direction:column; justify-content:center; gap:16px; padding:0 20px 28px; }
  .lp-stat { white-space:normal; font-size:15px; }
  .lp-h1 { font-size:36px; } .lp-lede { font-size:16.5px; } .lp-badge { font-size:13.5px; }
}
@media (max-width:560px) {
  .lp-h1 { font-size:34px; }
  .lp-actions { flex-direction:column; align-items:stretch; }
  .lp-actions .lp-btn { width:100%; }
  .lp-header { padding:14px 14px 8px; }
}
/* Auth dialog */
.lp-auth { position:fixed; inset:0; z-index:500; display:grid; place-items:center; background:rgba(0,0,0,.78); backdrop-filter:blur(18px); padding:16px; }
.lp-auth-card { width:min(390px,100%); background:#101010; border:1px solid #2a2a2a; border-radius:18px; padding:34px; text-align:center; box-shadow:0 30px 100px #000; position:relative; }
.lp-auth-close { position:absolute; top:12px; right:12px; width:32px; height:32px; border:1px solid #2a2a2a; border-radius:8px; background:transparent; color:#999; font-size:16px; cursor:pointer; }
.lp-auth-close:hover { color:#fff; border-color:#555; }
.lp-auth-logo { margin:0 auto 18px; width:46px; height:46px; border-radius:13px; background:#fff; color:#111; display:grid; place-items:center; }
.lp-auth-logo svg { width:27px; height:27px; }
.lp-auth-card h2 { font-size:24px; letter-spacing:-.04em; font-weight:600; }
.lp-auth-card .lp-auth-sub { color:#888; font-size:13px; line-height:1.5; margin:9px 0 24px; }
.lp-google { width:100%; height:48px; border-radius:9px; border:1px solid #333; background:#fff; color:#111; display:flex; align-items:center; justify-content:center; gap:10px; font-weight:600; font-size:14px; cursor:pointer; }
.lp-google:hover { background:#f0f0f0; }
.lp-google .g { font-size:18px; font-weight:800; }
.lp-divider { display:flex; align-items:center; gap:10px; color:#555; font-size:11px; margin:18px 0; }
.lp-divider::before, .lp-divider::after { content:""; height:1px; background:#292929; flex:1; }
.lp-input { width:100%; height:45px; margin-top:9px; border-radius:9px; border:1px solid #2e2e2e; background:#0b0b0b; color:#fff; padding:0 12px; outline:none; font-size:14px; font-family:inherit; }
.lp-input:focus { border-color:#666; }
.lp-auth-actions { display:grid; grid-template-columns:1fr 1fr; gap:9px; margin-top:10px; }
.lp-auth-secondary, .lp-auth-primary { height:43px; border-radius:9px; border:1px solid #333; cursor:pointer; font-weight:600; font-size:13.5px; }
.lp-auth-secondary { background:#1a1a1a; color:#fff; }
.lp-auth-secondary:hover { border-color:#555; }
.lp-auth-primary { background:#fff; color:#111; }
.lp-auth-primary:disabled, .lp-google:disabled, .lp-auth-secondary:disabled { opacity:.55; cursor:default; }
.lp-auth-status { font-size:12px; color:#e88; margin-top:13px; min-height:15px; }
.lp-auth-status.ok { color:#9a9a9a; }
`;

function Landing() {
  const navigate = useNavigate();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ text: string; ok?: boolean } | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);

  useEffect(() => {
    if (!authOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAuthOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [authOpen]);

  const go = useCallback(() => {
    if (signedIn) navigate({ to: "/chat" });
    else {
      setAuthOpen(true);
      setStatus(null);
    }
  }, [signedIn, navigate]);

  async function google() {
    setBusy(true);
    setStatus(null);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/auth",
    });
    if (result.error) {
      setBusy(false);
      setStatus({ text: "Google sign-in failed. Please try again." });
    }
    // On success the browser redirects to Google, then back to /auth.
  }

  async function signIn() {
    if (!email.trim() || !password) {
      setStatus({ text: "Enter your email and password." });
      return;
    }
    setBusy(true);
    setStatus(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setStatus({ text: error.message });
    else navigate({ to: "/chat" });
  }

  async function createAccount() {
    if (!email.trim() || password.length < 6) {
      setStatus({ text: "Enter an email and a password of 6+ characters." });
      return;
    }
    setBusy(true);
    setStatus(null);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: window.location.origin + "/chat" },
    });
    setBusy(false);
    if (error) setStatus({ text: error.message });
    else if (data.session) navigate({ to: "/chat" });
    else setStatus({ text: "Check your email to confirm your account, then sign in.", ok: true });
  }

  return (
    <div className={`lp${menuOpen ? " lp-menu-open" : ""}`}>
      <style>{CSS}</style>
      <div className="lp-grain" />
      <div className="lp-page">
        <header className="lp-header">
          <Link to="/" className="lp-logo">
            {MARK}
            <span>
              Vesper<em>.ai</em>
            </span>
          </Link>
          <nav className="lp-nav" aria-label="Primary">
            <a href="#benefits">Benefits</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#faqs">FAQs</a>
            <a href="#pricing">Pricing</a>
          </nav>
          <button className="lp-btn lp-btn-solid lp-cta" type="button" onClick={go}>
            {signedIn ? "Open chats" : "Start for Free"}
          </button>
          <button
            className="lp-burger"
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span />
            <span />
            <span />
          </button>
        </header>

        <main className="lp-hero" id="top">
          <div className="lp-copy">
            <div className="lp-badge">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2.6C12.55 2.6 12.88 3.15 13.08 4.7c.62 4.7 1.52 5.6 6.22 6.22 1.55.2 2.1.53 2.1 1.08s-.55.88-2.1 1.08c-4.7.62-5.6 1.52-6.22 6.22-.2 1.55-.53 2.1-1.08 2.1s-.88-.55-1.08-2.1c-.62-4.7-1.52-5.6-6.22-6.22C3.15 12.88 2.6 12.55 2.6 12s.55-.88 2.1-1.08c4.7-.62 5.6-1.52 6.22-6.22C11.12 3.15 11.45 2.6 12 2.6Z" />
              </svg>
              <span>Operational AI Infrastructure</span>
            </div>
            <h1 className="lp-h1">
              <span className="line">
                Train <em>AI agents</em> on your
              </span>
              <span className="line">workflows in minutes.</span>
            </h1>
            <p className="lp-lede">
              Deploy adaptive AI agents that learn, execute, and scale operational tasks across your
              business.
            </p>
            <div className="lp-actions">
              <button className="lp-btn lp-btn-solid" type="button" onClick={go}>
                {signedIn ? "Open chats" : "Start for Free"}
              </button>
              <button className="lp-btn lp-btn-ghost" type="button" onClick={go}>
                See it in action
              </button>
            </div>
          </div>
        </main>

        <footer className="lp-stats">
          <div className="lp-stat">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <defs>
                <linearGradient id="lpgl" x1="3" y1="2" x2="14" y2="22" gradientUnits="userSpaceOnUse">
                  <stop offset="0.38" stopColor="#ffffff" />
                  <stop offset="0.62" stopColor="#3a3a3a" />
                </linearGradient>
                <linearGradient id="lpgr" x1="3" y1="2" x2="14" y2="22" gradientUnits="userSpaceOnUse">
                  <stop offset="0.38" stopColor="#3a3a3a" />
                  <stop offset="0.62" stopColor="#ffffff" />
                </linearGradient>
              </defs>
              <rect x="3.4" y="2.6" width="7.2" height="18.8" rx="3.6" fill="url(#lpgl)" />
              <rect x="13.4" y="2.6" width="7.2" height="18.8" rx="3.6" fill="url(#lpgr)" />
              <rect x="9.2" y="10.9" width="5.6" height="2.2" rx="1.1" fill="#4a4a4a" />
            </svg>
            <span>4.2M+ workflows automated</span>
          </div>
          <div className="lp-stat">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="2.4" y="2.4" width="19.2" height="19.2" rx="6.2" fill="#ffffff" />
              <path
                d="M12 7.1v7.4M8.15 12.35L12 16.2l3.85-3.85"
                fill="none"
                stroke="#111"
                strokeWidth="1.85"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>92% reduction in manual operations</span>
          </div>
          <div className="lp-stat">
            <svg className="wide" viewBox="0 0 40 22" aria-hidden="true">
              <circle cx="10.2" cy="11" r="9.2" fill="#2b2b2b" />
              <path d="M4.6 5.2L6.2 1.8 9 4.4Z M15.8 5.2L14.2 1.8 11.4 4.4Z" fill="#2b2b2b" />
              <ellipse cx="10.2" cy="12.1" rx="4.15" ry="3.7" fill="#f4f4f4" />
              <circle cx="8.6" cy="11.2" r="0.7" fill="#1a1a1a" />
              <circle cx="11.8" cy="11.2" r="0.7" fill="#1a1a1a" />
              <circle cx="20.2" cy="11" r="9.2" fill="#ffffff" />
              <circle cx="17.6" cy="9.4" r="1.7" fill="#000" />
              <circle cx="22.8" cy="9.4" r="1.7" fill="#000" />
              <ellipse cx="20.2" cy="12.2" rx="1.1" ry="0.8" fill="#111" />
              <path
                d="M17.6 14.4c1.4 1.5 3.6 1.5 5.2 0"
                fill="none"
                stroke="#111"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <circle cx="30.2" cy="11" r="9.2" fill="#f26b1d" />
              <text
                x="30.2"
                y="15.1"
                fontFamily="Inter, sans-serif"
                fontWeight="700"
                fontSize="12.5"
                textAnchor="middle"
                fill="#ffffff"
              >
                e
              </text>
            </svg>
            <span>180+ operational teams onboarded</span>
          </div>
        </footer>
      </div>

      {authOpen && (
        <div
          className="lp-auth"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAuthOpen(false);
          }}
        >
          <div className="lp-auth-card">
            <button className="lp-auth-close" type="button" aria-label="Close" onClick={() => setAuthOpen(false)}>
              ×
            </button>
            <div className="lp-auth-logo">{MARK}</div>
            <h2>Welcome to Vesper.ai</h2>
            <p className="lp-auth-sub">Sign in to save your chats, projects and generated files.</p>
            <button className="lp-google" type="button" onClick={google} disabled={busy}>
              <span className="g">G</span>
              <span>Continue with Google</span>
            </button>
            <div className="lp-divider">
              <span>or</span>
            </div>
            <div className="lp-auth-actions">
              <input
                className="lp-input"
                type="email"
                autoComplete="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <input
              className="lp-input"
              type="password"
              autoComplete="current-password"
              placeholder="Password (6+ characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <div className="lp-auth-actions">
              <button className="lp-auth-secondary" type="button" onClick={createAccount} disabled={busy}>
                Create Account
              </button>
              <button className="lp-auth-primary" type="button" onClick={signIn} disabled={busy}>
                Sign In
              </button>
            </div>
            {status && <div className={`lp-auth-status${status.ok ? " ok" : ""}`}>{status.text}</div>}
          </div>
        </div>
      )}
    </div>
  );
}

// Keep the toast import used for OAuth failures surfaced from the redirect back.
void toast;
