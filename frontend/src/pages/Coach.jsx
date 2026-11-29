import React, { useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";
import Sidebar from "../components/Sidebar";
import { useTactixStore } from "../store/useTactixStore";

const PRESET_QUESTIONS = [
  "Why is my 4-3-3 formation weak against counterattacks?",
  "Explain the difference between 4-3-3 and 4-2-3-1 for students.",
  "How do I create passing triangles against a low defensive block?",
  "What is the best pressing trigger in a 4-3-3 high press?",
];

export default function Coach() {
  const [question, setQuestion] = useState("");
  const [learnerLevel, setLearnerLevel] = useState("beginner");
  const activeFormationType = useTactixStore((s) => s.activeFormationType);
  const activeScenarioId = useTactixStore((s) => s.activeScenarioId);
  const scenarios = useTactixStore((s) => s.scenarios);
  const coachMessages = useTactixStore((s) => s.coachMessages);
  const coachLoading = useTactixStore((s) => s.coachLoading);
  const askCoach = useTactixStore((s) => s.askCoach);
  const loadScenario = useTactixStore((s) => s.loadScenario);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!question.trim() || coachLoading) return;
    const q = question.trim();
    setQuestion("");
    await askCoach(q, learnerLevel);
  };

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] bg-slate-950">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 max-w-5xl flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Bot className="w-6 h-6 text-emerald-400" />
              AI Football Coach
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Grounded in your live 3D formation ({activeFormationType}) and tactical simulation metrics.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={activeScenarioId}
              onChange={(e) => loadScenario(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
            >
              {scenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.title}
                </option>
              ))}
            </select>
            <select
              value={learnerLevel}
              onChange={(e) => setLearnerLevel(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => askCoach(q, learnerLevel)}
              className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-emerald-400" />
              {q}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-[380px] rounded-2xl bg-slate-900/50 border border-slate-800 p-4 space-y-3 overflow-y-auto">
          {coachMessages.map((msg) => (
            <div
              key={msg.id}
              className={`p-4 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                msg.sender === "user"
                  ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-100 ml-12"
                  : "bg-slate-950 border border-slate-800 text-slate-200 mr-6"
              }`}
            >
              {msg.sender === "coach" && msg.source && msg.source !== "system" && (
                <div className="text-[11px] uppercase tracking-wider text-sky-400 font-semibold mb-1.5">
                  TACTIX AI Coach · Source: {msg.source}
                </div>
              )}
              {msg.text}
            </div>
          ))}
          {coachLoading && (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 animate-pulse">
              Evaluating player coordinates and tactical metrics...
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a tactical question about formations, pressing, or positioning..."
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={coachLoading}
            className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            Ask Coach
          </button>
        </form>
      </main>
    </div>
  );
}
