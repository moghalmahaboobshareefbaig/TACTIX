import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Activity,
  Bot,
  Box,
  Compass,
  LayoutDashboard,
  LogOut,
  Palette,
  Shield,
  User,
} from "lucide-react";
import { useTactixStore } from "../store/useTactixStore";

const NAV_LINKS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/techniques", label: "Techniques", icon: Compass },
  { to: "/simulator", label: "3D Simulator", icon: Box },
  { to: "/coach", label: "AI Coach", icon: Bot },
  { to: "/analytics", label: "Analytics", icon: Activity },
];

export default function Navbar() {
  const location = useLocation();
  const user = useTactixStore((s) => s.user);
  const token = useTactixStore((s) => s.token);
  const backendOnline = useTactixStore((s) => s.backendOnline);
  const logout = useTactixStore((s) => s.logout);
  const theme = useTactixStore((s) => s.theme);
  const setTheme = useTactixStore((s) => s.setTheme);

  return (
    <header className="h-14 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-950/50">
            <Shield className="w-4 h-4 text-slate-950 stroke-[2.5]" />
          </div>
          <div>
            <span className="font-bold tracking-wider text-white text-sm">TACTIX</span>
            <span className="hidden sm:inline-block ml-2 text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              Football AI
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {token &&
            NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    active
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <span
          className={`hidden sm:inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border ${
            backendOnline
              ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
              : "bg-amber-500/10 text-amber-300 border-amber-500/30"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${backendOnline ? "bg-emerald-400" : "bg-amber-400"}`}
          />
          {backendOnline ? "Engine Connected" : "Local Preview"}
        </span>

        <label className="theme-picker" title="Choose color theme">
          <Palette className="w-3.5 h-3.5" aria-hidden="true" />
          <select
            aria-label="Color theme"
            value={theme}
            onChange={(event) => setTheme(event.target.value)}
            className="theme-picker-select"
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="premium">Premium</option>
          </select>
        </label>

        {token ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-300 hidden sm:inline">{user?.name}</span>
            <button
              onClick={logout}
              className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition"
          >
            <User className="w-3.5 h-3.5" />
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
}
