import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Calendar,
  CreditCard,
  Bot,
  Globe,
  Cpu,
  Zap,
  ShieldCheck,
  Wifi,
  Radio,
  ScanLine,
  Database,
  ArrowRight,
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import "./LandingPage.css";

/* ============================================================================
   CONFIG
   ========================================================================== */

const FRAME_COUNT = 60;
const FRAME_PATH = (i: number) =>
  `/frames/frame_${String(i).padStart(3, "0")}.webp`;

const HERO_MILESTONES = [
  { from: 0, to: 0.28, eyebrow: "01 — CORE", title: "Institutional OS" },
  { from: 0.28, to: 0.72, eyebrow: "02 — NEURAL", title: "Neural AI Core" },
  { from: 0.72, to: 1, eyebrow: "03 — MESH", title: "Connected Ecosystem" },
];

/* ============================================================================
   HOOK — useScrollProgress
   Tracks normalized 0→1 scroll progress across a tall sticky container.
   ========================================================================== */

function useScrollProgress(containerRef: React.RefObject<HTMLDivElement>) {
  const [progress, setProgress] = useState(0);
  const rafId = useRef<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const compute = () => {
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      if (total <= 0) {
        setProgress(0);
        return;
      }
      const scrolled = -rect.top;
      const raw = scrolled / total;
      setProgress(Math.min(1, Math.max(0, raw)));
    };

    const onScroll = () => {
      if (rafId.current !== null) return;
      rafId.current = requestAnimationFrame(() => {
        compute();
        rafId.current = null;
      });
    };

    compute();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId.current !== null) cancelAnimationFrame(rafId.current);
    };
  }, [containerRef]);

  return progress;
}

/* ============================================================================
   HOOK — useFrameSequence
   Preloads the exploded-core WebP sequence and exposes an imperative
   drawFrame(progress) function plus a loading ratio for the preloader UI.
   ========================================================================== */

function useFrameSequence(frameCount: number) {
  const framesRef = useRef<HTMLImageElement[]>([]);
  const [loaded, setLoaded] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const images: HTMLImageElement[] = [];
    let loadedCount = 0;

    for (let i = 1; i <= frameCount; i++) {
      const img = new Image();
      img.decoding = "async";
      img.src = FRAME_PATH(i);
      img.onload = img.onerror = () => {
        if (cancelled) return;
        loadedCount += 1;
        setLoaded(loadedCount);
        if (loadedCount === frameCount) setReady(true);
      };
      images.push(img);
    }
    framesRef.current = images;

    return () => {
      cancelled = true;
    };
  }, [frameCount]);

  const drawFrame = useCallback(
    (ctx: CanvasRenderingContext2D, index: number, w: number, h: number) => {
      const frames = framesRef.current;
      const img = frames[Math.min(frames.length - 1, Math.max(0, index))];
      ctx.clearRect(0, 0, w, h);

      // Fallback: if a frame failed to decode, paint an ambient placeholder
      // so the sequence never flickers to a blank canvas.
      if (!img || !img.complete || img.naturalWidth === 0) {
        const grad = ctx.createRadialGradient(
          w / 2,
          h / 2,
          0,
          w / 2,
          h / 2,
          Math.max(w, h) / 1.2
        );
        grad.addColorStop(0, "rgba(139,92,246,0.18)");
        grad.addColorStop(0.5, "rgba(0,240,255,0.08)");
        grad.addColorStop(1, "rgba(11,15,25,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        return;
      }

      // Cover-fit the frame inside the canvas box.
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const boxRatio = w / h;
      let drawW = w;
      let drawH = h;
      if (imgRatio > boxRatio) {
        drawH = h;
        drawW = h * imgRatio;
      } else {
        drawW = w;
        drawH = w / imgRatio;
      }
      const dx = (w - drawW) / 2;
      const dy = (h - drawH) / 2;
      ctx.drawImage(img, dx, dy, drawW, drawH);
    },
    []
  );

  return { drawFrame, loaded, ready, total: frameCount };
}

/* ============================================================================
   HOOK — useInView + <Reveal>
   Lightweight IntersectionObserver-based scroll-reveal used by every
   section below the hero (fade + rise, staggered by index, one-shot).
   ========================================================================== */

function useInView<T extends HTMLElement>(rootMargin = "0px 0px -80px 0px") {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Respect reduced-motion users by revealing immediately.
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.16, rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  return { ref, inView };
}

function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`cc-reveal ${inView ? "cc-reveal--visible" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* ============================================================================
   NAVBAR
   ========================================================================== */

function Navbar() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "#ecosystem", label: "Ecosystem" },
    { href: "#modules", label: "Modules" },
    { href: "#ai", label: "AI Core" },
    { href: "#attendance", label: "Attendance" },
    { href: "#facilities", label: "Facilities" },
  ];

  return (
    <header className={`cc-nav ${scrolled ? "cc-nav--scrolled" : ""}`}>
      <div className="cc-nav__inner">
        <a href="#top" className="cc-nav__brand">
          <span className="cc-nav__brand-glow" />
          <Cpu size={20} strokeWidth={1.75} />
          <span>SMART&nbsp;CAMPUS OS</span>
        </a>

        <nav className="cc-nav__links">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="cc-nav__link">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="cc-nav__cta">
          <button
            className="cc-btn cc-btn--ghost"
            onClick={() => navigate("/login")}
          >
            Sign in
          </button>
          <button
            className="cc-btn cc-btn--neon"
            onClick={() => navigate("/login")}
          >
            Launch OS <ArrowRight size={15} />
          </button>
        </div>

        <button
          className="cc-nav__burger"
          aria-label="Toggle navigation"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="cc-nav__mobile">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <button
            className="cc-btn cc-btn--neon"
            onClick={() => navigate("/login")}
          >
            Launch OS
          </button>
        </div>
      )}
    </header>
  );
}

/* ============================================================================
   HERO — sticky scroll-driven image-sequence
   ========================================================================== */

function Hero() {
  const navigate = useNavigate();
  const stickyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgPathRef = useRef<SVGPathElement>(null);
  const progress = useScrollProgress(stickyRef);
  const { drawFrame, loaded, ready, total } = useFrameSequence(FRAME_COUNT);
  const lastIndex = useRef(-1);

  // Render the current frame whenever progress or readiness changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth;
    const cssH = canvas.clientHeight;
    if (
      canvas.width !== Math.round(cssW * dpr) ||
      canvas.height !== Math.round(cssH * dpr)
    ) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const frameIndex = Math.min(total - 1, Math.floor(progress * total));
    if (frameIndex === lastIndex.current) return;
    lastIndex.current = frameIndex;

    requestAnimationFrame(() => drawFrame(ctx, frameIndex, cssW, cssH));
  }, [progress, drawFrame, total, ready]);

  // Sync an SVG "signal path" stroke-dashoffset to scroll progress.
  useEffect(() => {
    const path = svgPathRef.current;
    if (!path) return;
    const length = path.getTotalLength();
    path.style.strokeDasharray = `${length}`;
    path.style.strokeDashoffset = `${length * (1 - progress)}`;
  }, [progress]);

  const activeMilestone = useMemo(
    () =>
      HERO_MILESTONES.find((m) => progress >= m.from && progress < m.to) ??
      HERO_MILESTONES[HERO_MILESTONES.length - 1],
    [progress]
  );

  return (
    <section id="top" className="cc-hero-sticky" ref={stickyRef}>
      <div className="cc-hero-frame">
        {/* ambient mesh + glow background */}
        <div className="cc-mesh-bg" aria-hidden="true">
          <div className="cc-glow cc-glow--cyan" />
          <div className="cc-glow cc-glow--violet" />
          <div className="cc-glow cc-glow--gold" />
          <svg className="cc-mesh-lines" viewBox="0 0 1440 900" aria-hidden="true">
            <path
              ref={svgPathRef}
              d="M0,780 C280,700 380,420 720,440 C1060,460 1180,120 1440,80"
              className="cc-signal-path"
            />
          </svg>
        </div>

        <canvas ref={canvasRef} className="cc-sequence-canvas" />

        {!ready && (
          <div className="cc-preloader" role="status">
            <div className="cc-preloader__ring" />
            <p>
              Calibrating holographic core… {Math.round((loaded / total) * 100)}%
            </p>
          </div>
        )}

        <div className="cc-hero-copy">
          <span className="cc-eyebrow">{activeMilestone.eyebrow}</span>
          <h1 key={activeMilestone.title} className="cc-hero-title">
            {activeMilestone.title}
          </h1>
          <p className="cc-hero-sub">
            One holographic control layer for admissions, academics, AI
            advising, and real-time campus telemetry — rendered live as you
            scroll through the core.
          </p>
          <div className="cc-hero-actions">
            <button
              className="cc-btn cc-btn--neon cc-btn--lg"
              onClick={() => navigate("/login")}
            >
              Enter the OS <Zap size={16} />
            </button>
            <button className="cc-btn cc-btn--ghost cc-btn--lg">
              Watch the assembly
            </button>
          </div>
        </div>

        <div className="cc-scroll-progress" aria-hidden="true">
          <div
            className="cc-scroll-progress__fill"
            style={{ transform: `scaleY(${progress})` }}
          />
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   TILT CARD — mouse-position parallax wrapper
   ========================================================================== */

function TiltCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty("--rx", `${(-py * 10).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(px * 12).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${((px + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${((py + 0.5) * 100).toFixed(1)}%`);
  }, []);

  const onMouseLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", `0deg`);
    el.style.setProperty("--ry", `0deg`);
  }, []);

  return (
    <div
      ref={ref}
      className={`cc-tilt ${className}`}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
    >
      <div className="cc-tilt__inner">{children}</div>
    </div>
  );
}

/* ============================================================================
   ECOSYSTEM
   ========================================================================== */

function Ecosystem() {
  const nodes = [
    { icon: Wifi, label: "IoT Mesh" },
    { icon: Database, label: "Unified Records" },
    { icon: Bot, label: "AI Advisor" },
    { icon: Globe, label: "Global Access" },
  ];

  return (
    <section id="ecosystem" className="cc-section">
      <div className="cc-container">
        <Reveal>
          <span className="cc-eyebrow cc-eyebrow--center">Ecosystem</span>
          <h2 className="cc-section-title">
            Every system on campus, one glowing mesh.
          </h2>
        </Reveal>
        <div className="cc-ecosystem-grid">
          {nodes.map(({ icon: Icon, label }, i) => (
            <Reveal key={label} delay={i * 80}>
              <TiltCard className="cc-glass cc-ecosystem-node">
                <Icon size={22} strokeWidth={1.6} />
                <span>{label}</span>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   INSTITUTION
   ========================================================================== */

function Institution() {
  const stats = [
    { value: "128K+", label: "Active identities synced" },
    { value: "99.98%", label: "Core uptime, real time" },
    { value: "3.2ms", label: "Neural query latency" },
  ];
  return (
    <section id="institution" className="cc-section cc-section--split">
      <div className="cc-container cc-split">
        <Reveal className="cc-split__text">
          <span className="cc-eyebrow">Institution</span>
          <h2 className="cc-section-title">
            Built for the institution running at machine speed.
          </h2>
          <p className="cc-body-text">
            Smart Campus OS holographically renders admissions, finance, and
            governance as one live data organism — every department a node
            on the same neural mesh.
          </p>
          <div className="cc-stat-row">
            {stats.map((s) => (
              <div key={s.label} className="cc-stat">
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal delay={120}>
          <TiltCard className="cc-glass cc-institution-panel">
            <ShieldCheck size={28} strokeWidth={1.5} />
            <p>Zero-trust identity core, fully encrypted mesh telemetry.</p>
          </TiltCard>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================================
   ACADEMICS
   ========================================================================== */

function Academics() {
  const cards = [
    { icon: BookOpen, title: "Adaptive Curriculum", desc: "Pathways rebuilt per learner, live." },
    { icon: Calendar, title: "Neural Scheduling", desc: "Conflict-free timetables, generated instantly." },
    { icon: CreditCard, title: "Unified Wallet", desc: "Fees, meals, and access — one holographic card." },
  ];
  return (
    <section id="academics" className="cc-section">
      <div className="cc-container">
        <Reveal>
          <span className="cc-eyebrow cc-eyebrow--center">Academics</span>
          <h2 className="cc-section-title">Learning, rendered in real time.</h2>
        </Reveal>
        <div className="cc-academics-grid">
          {cards.map(({ icon: Icon, title, desc }, i) => (
            <Reveal key={title} delay={i * 100}>
              <TiltCard className="cc-glass cc-academics-card">
                <div className="cc-icon-badge">
                  <Icon size={20} strokeWidth={1.6} />
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   CORE ENGINE VISUAL
   Decorative orbit-ring + live readouts that fills the large "Core
   Engine" bento tile so it doesn't read as empty space.
   ========================================================================== */

function CoreEngineVisual() {
  const stats = [
    { value: "128", label: "Nodes online" },
    { value: "12.4K", label: "Events / s" },
    { value: "99.98%", label: "Mesh uptime" },
  ];

  return (
    <div className="cc-core-visual" aria-hidden="true">
      <svg viewBox="0 0 200 200" className="cc-core-visual__rings">
        <circle cx="100" cy="100" r="90" className="cc-core-ring cc-core-ring--1" />
        <circle cx="100" cy="100" r="64" className="cc-core-ring cc-core-ring--2" />
        <circle cx="100" cy="100" r="38" className="cc-core-ring cc-core-ring--3" />
        <circle cx="100" cy="100" r="6" className="cc-core-visual__node" />
      </svg>
      <div className="cc-core-visual__stats">
        {stats.map((s) => (
          <div key={s.label}>
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   BENTO GRID MODULES
   ========================================================================== */

function ModulesBentoGrid() {
  const modules = [
    {
      icon: Cpu,
      title: "Core Engine",
      desc: "Real-time orchestration across every campus subsystem.",
      metric: "12.4K events/s",
      size: "lg",
    },
    {
      icon: Bot,
      title: "AI Advisor",
      desc: "Conversational guidance for academics and finance.",
      metric: "98.4% resolved",
      size: "sm",
    },
    {
      icon: ScanLine,
      title: "Smart Attendance",
      desc: "RFID + biometric fusion, logged instantly.",
      metric: "0.4s scan",
      size: "sm",
    },
    {
      icon: ShieldCheck,
      title: "Security Mesh",
      desc: "Continuous zero-trust verification across every node.",
      metric: "24/7 monitored",
      size: "sm",
    },
    {
      icon: Globe,
      title: "Global Access",
      desc: "One identity, every campus, every timezone.",
      metric: "41 countries",
      size: "sm",
    },
  ];

  return (
    <section id="modules" className="cc-section">
      <div className="cc-container">
        <Reveal>
          <span className="cc-eyebrow cc-eyebrow--center">Modules</span>
          <h2 className="cc-section-title">A bento of holographic control.</h2>
        </Reveal>
        <div className="cc-bento">
          {modules.map((m, i) => (
            <Reveal key={m.title} delay={i * 80}>
              <TiltCard
                className={`cc-glass cc-bento-card cc-bento-card--${m.size}`}
              >
                <div className="cc-bento-card__top">
                  <div className="cc-icon-badge cc-icon-badge--float">
                    <m.icon size={20} strokeWidth={1.6} />
                  </div>
                  <span className="cc-live-pill">
                    <span className="cc-live-dot" />
                    {m.metric}
                  </span>
                </div>
                <div className="cc-bento-card__body">
                  <h3>{m.title}</h3>
                  <p>{m.desc}</p>
                  {m.title === "Core Engine" && <CoreEngineVisual />}
                </div>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   AI ASSISTANT — terminal-style prompt with typing effect
   ========================================================================== */

const AI_PROMPTS = [
  "Show my attendance for this week",
  "Draft an email to my academic advisor",
  "What's my current fee balance?",
  "Summarize tomorrow's timetable",
];

function useTypingEffect(strings: string[], speed = 45, pause = 1400) {
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let charIndex = 0;
    let timeout: ReturnType<typeof setTimeout>;
    const current = strings[index % strings.length];

    const type = () => {
      charIndex += 1;
      setText(current.slice(0, charIndex));
      if (charIndex < current.length) {
        timeout = setTimeout(type, speed);
      } else {
        timeout = setTimeout(() => {
          setIndex((i) => i + 1);
          setText("");
        }, pause);
      }
    };

    timeout = setTimeout(type, speed);
    return () => clearTimeout(timeout);
  }, [index, strings, speed, pause]);

  return text;
}

function AIAssistant() {
  const typed = useTypingEffect(AI_PROMPTS);
  const chips = ["Attendance", "Grades", "Finance", "Timetable", "Advising"];

  return (
    <section id="ai" className="cc-section cc-section--dark">
      <div className="cc-container">
        <Reveal>
          <span className="cc-eyebrow cc-eyebrow--center">AI Core</span>
          <h2 className="cc-section-title">Ask the campus anything.</h2>
        </Reveal>

        <Reveal delay={100}>
          <TiltCard className="cc-glass cc-terminal">
            <div className="cc-terminal__bar">
              <span className="cc-terminal__dot cc-terminal__dot--red" />
              <span className="cc-terminal__dot cc-terminal__dot--gold" />
              <span className="cc-terminal__dot cc-terminal__dot--cyan" />
              <span className="cc-terminal__label">smart-ai — campus-core</span>
            </div>
            <div className="cc-terminal__body">
              <span className="cc-terminal__prompt">&gt;</span>
              <span className="cc-terminal__text">{typed}</span>
              <span className="cc-terminal__cursor" />
            </div>
            <div className="cc-terminal__chips">
              {chips.map((c) => (
                <button key={c} className="cc-chip">
                  <Sparkles size={12} /> {c}
                </button>
              ))}
            </div>
          </TiltCard>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================================
   SMART ATTENDANCE FLOW — animated laser data path
   ========================================================================== */

function AttendanceFlow() {
  const stages = [
    { icon: Radio, label: "RFID Tag" },
    { icon: ScanLine, label: "Reader" },
    { icon: Cpu, label: "System" },
    { icon: Database, label: "Real-Time Log" },
  ];

  return (
    <section id="attendance" className="cc-section">
      <div className="cc-container">
        <Reveal>
          <span className="cc-eyebrow cc-eyebrow--center">Smart Attendance</span>
          <h2 className="cc-section-title">A single pulse, four milestones.</h2>
        </Reveal>

        <Reveal delay={100} className="cc-flow">
          <svg
            className="cc-flow__svg"
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line
              x1="60"
              y1="60"
              x2="1140"
              y2="60"
              className="cc-flow__rail"
            />
            <line
              x1="60"
              y1="60"
              x2="1140"
              y2="60"
              className="cc-flow__laser"
            />
            <circle r="5" className="cc-flow__pulse">
              <animateMotion
                dur="3.2s"
                repeatCount="indefinite"
                path="M60,60 L1140,60"
              />
            </circle>
          </svg>

          <div className="cc-flow__stages">
            {stages.map(({ icon: Icon, label }) => (
              <div key={label} className="cc-flow__stage">
                <div className="cc-icon-badge cc-icon-badge--glow">
                  <Icon size={20} strokeWidth={1.6} />
                </div>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================================
   CAMPUS FACILITIES
   ========================================================================== */

function Facilities() {
  const items = [
    { title: "Neural Library", desc: "AI-indexed archives, holographic stacks." },
    { title: "Bio-Sync Labs", desc: "Sensor-linked research benches." },
    { title: "Zero-G Sports Dome", desc: "Adaptive turf, live biometrics." },
    { title: "Glass Atrium", desc: "Mesh-lit gathering core." },
  ];
  return (
    <section id="facilities" className="cc-section">
      <div className="cc-container">
        <Reveal>
          <span className="cc-eyebrow cc-eyebrow--center">Facilities</span>
          <h2 className="cc-section-title">
            Physical spaces, holographically indexed.
          </h2>
        </Reveal>
        <div className="cc-facilities-grid">
          {items.map((f, i) => (
            <Reveal key={f.title} delay={i * 80}>
              <TiltCard className="cc-glass cc-facility-card">
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   QUOTE
   ========================================================================== */

function Quote() {
  return (
    <section className="cc-section cc-quote">
      <div className="cc-container">
        <Reveal className="cc-quote__inner cc-glass">
          <span className="cc-quote__mark" aria-hidden="true">
            “
          </span>
          <p className="cc-quote__text">
            The best interface is the one that disappears — leaving only the
            campus, understood.
          </p>
          <span className="cc-quote__attribution">— Smart Campus OS</span>
        </Reveal>
      </div>
    </section>
  );
}

/* ============================================================================
   CTA + FOOTER
   ========================================================================== */

function CTAFooter() {
  const navigate = useNavigate();
  return (
    <>
      <section className="cc-section cc-cta">
        <Reveal className="cc-container cc-cta__inner cc-glass">
          <h2 className="cc-section-title">
            Power your campus with a living OS.
          </h2>
          <p className="cc-body-text">
            Onboard your institution to Smart Campus OS in under two weeks.
          </p>
          <button
            className="cc-btn cc-btn--neon cc-btn--lg"
            onClick={() => navigate("/login")}
          >
            Request access <ArrowRight size={16} />
          </button>
        </Reveal>
      </section>

      <footer className="cc-footer">
        <div className="cc-container cc-footer__inner">
          <span>© {new Date().getFullYear()} Smart Campus OS</span>
          <div className="cc-footer__links">
            <a href="#ecosystem">Ecosystem</a>
            <a href="#modules">Modules</a>
            <a href="#ai">AI Core</a>
            <a href="#facilities">Facilities</a>
          </div>
        </div>
      </footer>
    </>
  );
}

/* ============================================================================
   ROOT
   ========================================================================== */

export default function LandingPage() {
  return (
    <div className="cc-root">
      <Navbar />
      <Hero />
      <Ecosystem />
      <Institution />
      <Academics />
      <ModulesBentoGrid />
      <AIAssistant />
      <AttendanceFlow />
      <Facilities />
      <Quote />
      <CTAFooter />
    </div>
  );
}