import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, Bot, Box, Compass, Layers, Shield, Target } from "lucide-react";

const MODULES = [
  {
    num: "01",
    title: "74-Technique Pose Library",
    desc: "All 8 football technique categories with annotated pose diagrams and interactive 3D motion demos.",
    icon: Compass,
  },
  {
    num: "02",
    title: "3D Football Playground",
    desc: "105m × 68m interactive Three.js pitch with raycast player dragging and camera presets.",
    icon: Box,
  },
  {
    num: "03",
    title: "Formation Builder",
    desc: "Switch instantly between 4-3-3, 4-4-2, 4-2-3-1, 3-5-2, 4-1-4-1, or save custom setups.",
    icon: Layers,
  },
  {
    num: "04",
    title: "Tactical Simulation Engine",
    desc: "Real-time spatial calculations for attacking, defending, pressing, passing, and transitions.",
    icon: Target,
  },
  {
    num: "05",
    title: "AI Football Coach",
    desc: "Context-grounded Gemini coaching explaining positioning strengths and weaknesses.",
    icon: Bot,
  },
  {
    num: "06",
    title: "Performance Analytics",
    desc: "Track tactical indicator scores, strategy comparisons, and scenario mastery.",
    icon: BarChart3,
  },
];

export default function Landing() {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-950 text-slate-100">
      <section className="max-w-6xl mx-auto px-6 py-16 lg:py-24">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
            <Shield className="w-3.5 h-3.5" />
            TACTIX V1 · AI-Powered Football Intelligence Platform
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.08]">
            Understand Football <span className="text-emerald-400">Beyond Playing.</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            Design 11-player formations, drag players across an interactive 3D football pitch, simulate match scenarios, compare strategies, and learn tactical reasoning from an AI Football Coach.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/simulator"
              className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg shadow-emerald-950/50 transition"
            >
              Launch 3D Simulator
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/techniques"
              className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-100 font-semibold text-sm border border-slate-700 transition"
            >
              Explore Technique Library
            </Link>
            <Link
              to="/dashboard"
              className="px-6 py-3 rounded-xl bg-slate-950 hover:bg-slate-900 text-slate-300 font-medium text-sm border border-slate-800 transition"
            >
              Student Dashboard
            </Link>
          </div>
        </div>

        {/* Product Vision Banner */}
        <div className="mt-14 grid grid-cols-2 sm:grid-cols-5 gap-3">
          {["Learn", "Design", "Simulate", "Analyze", "Improve"].map((step, i) => (
            <div
              key={step}
              className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center gap-3"
            >
              <span className="text-xs font-mono font-bold text-emerald-400">0{i + 1}</span>
              <span className="text-sm font-semibold text-slate-100">{step}</span>
            </div>
          ))}
        </div>

        {/* Modules Grid */}
        <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.num}
                className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/90 hover:border-emerald-500/40 transition space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-mono text-slate-500">{m.num}</span>
                </div>
                <h3 className="font-bold text-slate-100">{m.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{m.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
