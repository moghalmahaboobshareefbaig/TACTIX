import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, BookOpen, Compass, Search, Target, Video } from "lucide-react";
import Sidebar from "../components/Sidebar";
import TechniquePhotoPoseOverlay from "../components/TechniquePhotoPoseOverlay";
import TechniquePoseViewer from "../components/TechniquePoseViewer";
import { footballApi } from "../services/api";

export default function Techniques() {
  const [categories, setCategories] = useState([]);
  const [techniques, setTechniques] = useState([]);
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("ALL");
  const [selectedId, setSelectedId] = useState("TECH_A01");

  useEffect(() => {
    footballApi
      .getTechniques()
      .then((res) => {
        setCategories(res.categories || []);
        setTechniques(res.techniques || []);
        if (res.techniques?.length) {
          setSelectedId(res.techniques[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    return techniques.filter((t) => {
      if (activeCategory !== "ALL" && t.category_code !== activeCategory) return false;
      if (difficulty !== "ALL" && t.difficulty !== difficulty) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.name.toLowerCase().includes(q) ||
          t.explanation.toLowerCase().includes(q) ||
          t.category_name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [techniques, activeCategory, difficulty, search]);

  const selected = useMemo(
    () => techniques.find((t) => t.id === selectedId) || filtered[0] || null,
    [techniques, selectedId, filtered]
  );

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] bg-slate-950">
      <Sidebar />
      <main className="flex-1 p-5 lg:p-7 space-y-5 max-w-7xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Compass className="w-6 h-6 text-emerald-400" />
              Complete Football Techniques Library
            </h1>
            <p className="text-xs text-slate-400 mt-1">
            {techniques.length} techniques across 8 categories — with annotated player poses, coaching explanations, and biomechanics.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search any technique..."
                className="bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 w-52 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
            >
              <option value="ALL">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveCategory("ALL")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
              activeCategory === "ALL"
                ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
            }`}
          >
            All ({techniques.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.code}
              onClick={() => {
                setActiveCategory(cat.code);
                const first = techniques.find((t) => t.category_code === cat.code);
                if (first) setSelectedId(first.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                activeCategory === cat.code
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                  : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
              }`}
            >
              {cat.code}. {cat.name.replace(" Techniques", "")} ({cat.count})
            </button>
          ))}
        </div>

        {/* Main 2-Column Workspace */}
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Technique List */}
          <div className="lg:col-span-4 rounded-2xl bg-slate-900/60 border border-slate-800 p-3 max-h-[75vh] overflow-y-auto space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2 pb-1">
              Showing {filtered.length} technique(s)
            </div>
            {filtered.map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl border transition cursor-pointer ${
                  selected?.id === t.id
                    ? "bg-emerald-500/15 border-emerald-500/50 text-white"
                    : "bg-slate-950/60 border-slate-800/80 text-slate-300 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{t.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                    {t.category_code}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400">
                  <span>{t.category_name}</span>
                  <span
                    className={
                      t.difficulty === "Beginner"
                        ? "text-emerald-400"
                        : t.difficulty === "Intermediate"
                          ? "text-amber-400"
                          : "text-rose-400"
                    }
                  >
                    {t.difficulty}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Technique Detail + Visual + Pose Inspector */}
          {selected && (
            <div className="lg:col-span-8 rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                    <span>Category {selected.category_code}: {selected.category_name}</span>
                    <span>·</span>
                    <span className="text-amber-300">{selected.difficulty}</span>
                  </div>
                  <h2 className="text-2xl font-black text-white mt-1">{selected.name}</h2>
                </div>

              </div>

              <TechniquePhotoPoseOverlay technique={selected} />

              {/* Coaching Explanation & Purpose */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" /> Technique Explanation
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{selected.explanation}</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5" /> Tactical Purpose
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{selected.purpose}</p>
                </div>
              </div>

              {/* Complete 5-Part Body Pose Breakdown */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-emerald-500/25 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Body Pose & Biomechanics Breakdown
                </h3>
                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold">1. Stance & Footwork</span>
                    <p className="text-slate-200 mt-0.5 leading-relaxed">{selected.pose.stance}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold">2. Torso & Head</span>
                    <p className="text-slate-200 mt-0.5 leading-relaxed">{selected.pose.torso}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold">3. Arms & Balance</span>
                    <p className="text-slate-200 mt-0.5 leading-relaxed">{selected.pose.arms}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-sky-400 font-semibold">4. Contact Surface</span>
                    <p className="text-sky-200 mt-0.5 leading-relaxed">{selected.pose.contact_surface}</p>
                  </div>
                  <div className="sm:col-span-2 pt-1 border-t border-slate-800">
                    <span className="text-[10px] uppercase text-slate-400 font-semibold">5. Follow-Through</span>
                    <p className="text-slate-200 mt-0.5 leading-relaxed">{selected.pose.follow_through}</p>
                  </div>
                </div>
              </div>

              {/* Technique-specific animated demonstration */}
              <section className="p-4 rounded-xl bg-slate-950/80 border border-sky-500/25 space-y-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5" /> {selected.name} Demonstration
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    The movement and ball path follow this skill's category and pose data. Select another skill to see its own action.
                  </p>
                </div>
                <TechniquePoseViewer technique={selected} />
                <p className="text-xs text-slate-300 leading-relaxed">
                  <span className="font-semibold text-sky-300">Contact:</span> {selected.pose.contact_surface}
                  <span className="text-slate-600"> · </span>
                  <span className="font-semibold text-emerald-300">Follow-through:</span> {selected.pose.follow_through}
                </p>
              </section>

              {/* Common Mistake */}
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <span className="font-bold text-rose-300">Common Mistake to Avoid: </span>
                  <span className="text-rose-100">{selected.common_mistake}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
