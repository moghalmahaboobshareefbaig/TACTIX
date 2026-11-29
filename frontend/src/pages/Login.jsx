import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Activity, ArrowRight, BarChart3, Bot, Compass, Shield, Target } from "lucide-react";
import { authApi } from "../services/api";
import { useTactixStore } from "../store/useTactixStore";

const FEATURES = [
  {
    number: "01",
    title: "Interactive 3D Simulator",
    description: "Shape formations, move players across the pitch, and explore match scenarios in three dimensions.",
    icon: Target,
  },
  {
    number: "02",
    title: "Football Technique Library",
    description: "Study 74 techniques through coaching explanations, biomechanics, and animated player actions.",
    icon: Compass,
  },
  {
    number: "03",
    title: "AI Tactical Coach",
    description: "Ask focused football questions and get guidance connected to your tactical work.",
    icon: Bot,
  },
  {
    number: "04",
    title: "Performance Analytics",
    description: "Compare tactical indicators, review outcomes, and spot opportunities to improve.",
    icon: BarChart3,
  },
];

const WORKFLOW = [
  {
    step: "01",
    title: "Read the shape",
    description: "Start with a formation and see how players occupy space across the pitch.",
  },
  {
    step: "02",
    title: "Test the moment",
    description: "Run a scenario, move players, and explore how a tactical choice changes the play.",
  },
  {
    step: "03",
    title: "Learn and refine",
    description: "Review the outcome, study the technique, and take a clearer idea into your next session.",
  },
];

const FAQS = [
  {
    question: "What is TACTIX?",
    answer: "TACTIX is a football learning and analysis workspace for exploring formations, match scenarios, techniques, and tactical decisions.",
  },
  {
    question: "Who is the platform designed for?",
    answer: "Players, students, coaches, and football learners can use its interactive tools to study the game and build tactical understanding.",
  },
  {
    question: "What can I explore after signing in?",
    answer: "The workspace includes a 3D simulator, technique library, AI coaching tools, dashboards, and tactical analytics.",
  },
];

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const setAuth = useTactixStore((s) => s.setAuth);
  const pageRef = useRef(null);
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const revealTargets = pageRef.current?.querySelectorAll("[data-scroll-reveal]");
    if (!revealTargets?.length) return undefined;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      revealTargets.forEach((element) => element.classList.add("is-visible"));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            currentObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16, rootMargin: "0px 0px -36px 0px" }
    );

    revealTargets.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      if (mode === "register") {
        await authApi.register({ name, email, password, role });
        setPassword("");
        setMode("login");
        setSuccess("Registration successful. Please sign in with your new account.");
        return;
      }

      const res = await authApi.login({ email, password });
      setAuth(res.access_token, res.user);
      navigate(location.state?.from || "/dashboard", { replace: true });
    } catch (err) {
      setError(err?.response?.data?.detail || "Authentication failed. Check credentials or backend status.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={pageRef} className="bg-slate-950">
      <main
        data-login-hero
        className="relative isolate flex min-h-[calc(100vh-3.5rem)] w-full items-center overflow-hidden bg-slate-950"
      >
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
        className="login-background-video absolute inset-0 h-full w-full object-cover"
      >
        <source src="/videos/football-techniques-demo.mp4" type="video/mp4" />
      </video>
      <div className="login-video-overlay absolute inset-0" aria-hidden="true" />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)] lg:gap-16 lg:px-10">
        <section className="login-hero-copy mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-slate-950/45 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-200 backdrop-blur-md">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            TACTIX · Football Intelligence
          </div>
          <h1 className="text-4xl font-black leading-[1.05] tracking-tight text-white drop-shadow-lg sm:text-5xl lg:text-6xl">
            Read the game.
            <span className="mt-1 block bg-gradient-to-r from-emerald-300 via-cyan-200 to-white bg-clip-text text-transparent">
              Own every moment.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-200 drop-shadow sm:text-base lg:mx-0">
            From first touch to final whistle, sharpen your vision, build smarter
            tactics, and make every decision count.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-white/85 lg:justify-start">
            <span className="rounded-full border border-white/15 bg-slate-950/40 px-3 py-2 backdrop-blur">See the space</span>
            <span className="rounded-full border border-white/15 bg-slate-950/40 px-3 py-2 backdrop-blur">Shape the play</span>
            <span className="rounded-full border border-white/15 bg-slate-950/40 px-3 py-2 backdrop-blur">Play with purpose</span>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 lg:justify-start">
            {[
              ["74", "Techniques"],
              ["8", "Skill groups"],
              ["3D", "Match space"],
            ].map(([value, label]) => (
              <div key={label} className="text-center lg:text-left">
                <p className="text-2xl font-black tracking-tight text-white">{value}</p>
                <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-300">{label}</p>
              </div>
            ))}
            <a
              href="#platform"
              className="inline-flex items-center gap-2 rounded-full border border-emerald-300/35 bg-emerald-400/10 px-4 py-2.5 text-xs font-bold text-emerald-100 transition hover:border-emerald-200/70 hover:bg-emerald-400/20"
            >
              Explore TACTIX <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>

        <div id="login-panel" className="mx-auto w-full max-w-md scroll-mt-24">
          <div className="w-full space-y-5 rounded-2xl border border-white/15 bg-slate-950/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              {mode === "login" ? "Sign in to TACTIX" : "Create TACTIX Account"}
            </h2>
            <p className="text-xs text-slate-400">Save formations, tactical runs, and learning progress.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 rounded-lg bg-slate-950 p-1 border border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setSuccess("");
            }}
            className={`py-1.5 rounded-md cursor-pointer ${
              mode === "login" ? "bg-slate-800 text-white" : "text-slate-400"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setSuccess("");
            }}
            className={`py-1.5 rounded-md cursor-pointer ${
              mode === "register" ? "bg-slate-800 text-white" : "text-slate-400"
            }`}
          >
            Register
          </button>
        </div>

        {success && (
          <div role="status" className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
            {success}
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "register" && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                placeholder="Alex Rivera"
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-slate-400 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
              placeholder="student@tactix.edu"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
              placeholder="••••••••"
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
              >
                <option value="student">Student / Athlete</option>
                <option value="coach">Coach / Instructor</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer disabled:opacity-50"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

          </div>
        </div>
      </div>
    </main>
      <section id="platform" className="relative overflow-hidden border-y border-slate-800 bg-slate-950 px-4 py-20 sm:px-6 lg:py-28">
        <div className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative mx-auto max-w-6xl">
          <div data-scroll-reveal className="scroll-reveal mx-auto max-w-3xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-emerald-300">
              Football, seen from every angle
            </p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
              Turn match moments into understanding.
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
              Explore skills, shape, and decisions in a workspace built to connect
              what happens on the pitch with what you learn from it.
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            {[
              ["74", "Technique lessons", "From first touch and passing to goalkeeping actions."],
              ["8", "Skill categories", "Browse a structured library with clear coaching notes."],
              ["3D", "Interactive pitch", "Explore formations and match situations in context."],
            ].map(([value, title, description], index) => (
              <article
                key={title}
                data-scroll-reveal
                style={{ "--reveal-delay": `${index * 100}ms` }}
                className="scroll-reveal group rounded-2xl border border-slate-800 bg-slate-900/55 p-6 transition duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:bg-slate-900/85"
              >
                <span className="font-mono text-3xl font-black tracking-tight text-emerald-300">
                  {value}
                </span>
                <h3 className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-white">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden border-b border-slate-800 bg-slate-950 px-4 py-20 sm:px-6 lg:py-28">
        <div className="mx-auto max-w-6xl">
          <div data-scroll-reveal className="scroll-reveal mx-auto max-w-3xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-cyan-300">
              A simple matchday rhythm
            </p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">
              See it. Test it. Get better.
            </h2>
          </div>
          <div className="relative mt-12 grid gap-5 md:grid-cols-3">
            <div className="absolute left-[16%] right-[16%] top-6 hidden h-px bg-gradient-to-r from-emerald-500/10 via-emerald-400/70 to-cyan-400/10 md:block" />
            {WORKFLOW.map((item, index) => (
              <article
                key={item.step}
                data-scroll-reveal
                style={{ "--reveal-delay": `${index * 140}ms` }}
                className="scroll-reveal relative rounded-2xl border border-slate-800 bg-slate-900/65 p-6 transition duration-300 hover:-translate-y-1 hover:border-cyan-400/35"
              >
                <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-300/35 bg-slate-950 text-sm font-black text-emerald-200 shadow-[0_0_24px_rgba(16,185,129,.15)]">
                  {item.step}
                </span>
                <h3 className="mt-5 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-slate-900/35 px-4 py-20 sm:px-6 lg:py-28">
        <div className="mx-auto max-w-6xl">
          <div data-scroll-reveal className="scroll-reveal flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-emerald-300">
                Built for better decisions
              </p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
                Your game toolkit
              </h2>
            </div>
            <p className="max-w-xl text-sm leading-6 text-slate-400">
              From individual technique to team-wide tactics, explore the tools that
              help turn football ideas into clear, testable decisions.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.number}
                  data-scroll-reveal
                  style={{ "--reveal-delay": `${(index % 2) * 100}ms` }}
                  className="scroll-reveal group rounded-2xl border border-slate-800 bg-slate-950/80 p-6 transition duration-300 hover:-translate-y-1 hover:border-cyan-400/35"
                >
                  <div className="flex items-start gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300 transition group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-mono text-[10px] font-bold tracking-widest text-slate-500">
                        {feature.number}
                      </p>
                      <h3 className="mt-1 text-base font-bold text-white">{feature.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-400">{feature.description}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="login-faq-section bg-slate-900/35 px-4 py-20 sm:px-6 lg:py-28">
        <div className="mx-auto max-w-4xl">
          <div data-scroll-reveal className="scroll-reveal mb-9 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-emerald-300">
              Before kickoff
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Frequently asked
            </h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((item, index) => (
              <details
                key={item.question}
                data-scroll-reveal
                style={{ "--reveal-delay": `${index * 80}ms` }}
                className="scroll-reveal group rounded-xl border border-slate-800 bg-slate-950/75 px-5 transition-colors open:border-emerald-500/35"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-semibold text-slate-100 [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <span className="faq-plus text-xl font-light text-emerald-300 transition-transform">+</span>
                </summary>
                <p className="faq-answer max-w-3xl pb-5 pr-8 text-sm leading-6 text-slate-400">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden px-4 py-20 sm:px-6 lg:py-24">
        <div className="mx-auto max-w-6xl rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-emerald-500/10 via-slate-900 to-cyan-500/10 px-6 py-10 text-center sm:px-12 sm:py-14">
          <div data-scroll-reveal className="scroll-reveal">
            <Activity className="mx-auto h-8 w-8 text-emerald-300" />
            <h2 className="mt-5 text-3xl font-black text-white sm:text-4xl">
              Ready to read the game?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-400">
              Sign in to open your workspace and start building your next tactical idea.
            </p>
            <a
              href="#login-panel"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300"
            >
              Sign in to TACTIX <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
