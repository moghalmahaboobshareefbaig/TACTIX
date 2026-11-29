import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Activity, Bot, Box, Compass, LayoutDashboard } from "lucide-react";

const ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/techniques", label: "Techniques", icon: Compass },
  { to: "/simulator", label: "3D Simulator", icon: Box },
  { to: "/coach", label: "AI Coach", icon: Bot },
  { to: "/analytics", label: "Analytics", icon: Activity },
];

export default function Sidebar() {
  const location = useLocation();
  return (
    <aside className="hidden lg:flex w-56 border-r border-slate-800 bg-slate-950/60 flex-col p-3 gap-1">
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
              active
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                : "text-slate-400 hover:text-slate-100 hover:bg-slate-900"
            }`}
          >
            <Icon className="w-4 h-4" />
            {item.label}
          </Link>
        );
      })}
    </aside>
  );
}
