import { useState } from "react";
import academyLogo from "../assets/oxford-crest-transparent.png";
import PortalIcon from "./PortalIcon";
import ThemeToggle from "./ThemeToggle";

function AcademyMark({ className = "h-12 w-12" }) {
  const [failed, setFailed] = useState(false);

  return (
    <span className={`grid shrink-0 place-items-center overflow-visible ${className}`}>
      {failed ? (
        <span className="grid h-full w-full place-items-center rounded-xl bg-[#F5B91B] text-sm font-black text-[#082B59]">OA</span>
      ) : (
        <img
          src={academyLogo}
          alt="Oxford Academy crest"
          className="h-full w-full object-contain drop-shadow-md"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

export default function PortalDashboardHeader({
  tabs,
  activeTab,
  onTabChange,
  portalLabel,
  onSignOut,
  isSigningOut = false,
}) {
  function signOut() {
    if (typeof onSignOut === "function") onSignOut();
    else window.location.assign("/login");
  }

  return (
    <header className="portal-dashboard-header no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 text-[#082B59] shadow-sm backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <a href="/" className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500" aria-label="Oxford Computer Center home">
          <AcademyMark className="h-14 w-14 sm:h-16 sm:w-16 lg:h-[72px] lg:w-[72px]" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-black tracking-tight sm:text-base">Oxford Computer Center</span>
            <span className="mt-0.5 block truncate text-[10px] font-semibold text-slate-500 sm:text-xs">Oxford Academy Nushki · {portalLabel}</span>
          </span>
        </a>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle compact lightHeader className="portal-header-theme-toggle" />
          <a href="/" className="portal-header-home inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-bold text-[#082B59] transition hover:border-cyan-300 hover:bg-cyan-50 sm:px-4 sm:text-sm">
            <PortalIcon name="home" size={17} />
            <span className="hidden sm:inline">Home</span>
          </a>
          <button type="button" onClick={signOut} disabled={isSigningOut} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#F5B91B] px-3 text-xs font-black text-[#082B59] transition hover:bg-yellow-300 disabled:cursor-wait disabled:opacity-60 sm:px-4 sm:text-sm">
            <PortalIcon name="logout" size={17} />
            <span>{isSigningOut ? "Signing out…" : "Sign out"}</span>
          </button>
        </div>
      </div>

      <nav className="portal-dashboard-tabs flex gap-2 overflow-x-auto px-4 pb-3 sm:px-6 lg:mx-auto lg:max-w-[1600px] lg:px-8" aria-label={`${portalLabel} dashboard sections`}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            aria-current={activeTab === tab.id ? "page" : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-xs font-bold transition sm:text-sm ${activeTab === tab.id ? "bg-[#082B59] text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
          >
            <PortalIcon name={tab.icon} size={17} className={activeTab === tab.id ? "text-[#F5B91B]" : "text-cyan-700"} />
            {tab.label}
          </button>
        ))}
      </nav>
    </header>
  );
}

export function PortalDashboardFooter({ portalLabel, showDeveloperInfo = false, onDeveloperInfo }) {
  return (
    <footer className="portal-dashboard-footer no-print mt-10 border-t border-slate-200 py-6">
      <div className="flex flex-col items-center justify-center gap-3 text-center sm:flex-row sm:text-left">
        <AcademyMark className="h-20 w-20 sm:h-24 sm:w-24" />
        <div>
          <p className="text-xs font-black tracking-wide text-[#082B59]">OXFORD COMPUTER CENTER & OXFORD ACADEMY</p>
          <p className="mt-1 text-[11px] font-semibold text-slate-500">Nushki · Est. 2015 · {portalLabel}</p>
          <p className="mt-1 text-[10px] font-medium text-slate-400">رب زدني علماً · Learn • Grow • Excel</p>
          {showDeveloperInfo && typeof onDeveloperInfo === "function" && (
            <button type="button" onClick={onDeveloperInfo} className="mt-2 min-h-10 rounded-lg border border-slate-200 px-3 text-xs font-bold text-[#082B59] transition hover:border-cyan-300 hover:bg-cyan-50">
              Developer Info
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}

export function PortalSearch({ value, onChange, placeholder, results = [], onSelect }) {
  const showResults = Boolean(value.trim() && onSelect);

  return (
    <section className="portal-search-panel no-print relative z-20 mb-6 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4">
      <label className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 transition focus-within:border-cyan-400 focus-within:ring-4 focus-within:ring-cyan-100/70">
        <PortalIcon name="search" size={18} className="text-cyan-700" />
        <span className="sr-only">{placeholder}</span>
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 border-0 bg-transparent py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0"
          placeholder={placeholder}
        />
      </label>
      {showResults && (
        <div className="portal-search-results absolute left-3 right-3 top-[calc(100%-0.25rem)] z-30 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl sm:left-4 sm:right-4">
          {results.length ? results.map((result) => (
            <button
              key={`${result.type}-${result.id}`}
              type="button"
              onClick={() => onSelect(result)}
              className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm transition hover:bg-cyan-50"
            >
              <span className="min-w-0 truncate font-bold text-[#082B59]">{result.label}</span>
              <span className="shrink-0 text-xs font-semibold text-slate-500">{result.type}</span>
            </button>
          )) : <p className="px-3 py-3 text-sm text-slate-500">No matching records found.</p>}
        </div>
      )}
    </section>
  );
}
