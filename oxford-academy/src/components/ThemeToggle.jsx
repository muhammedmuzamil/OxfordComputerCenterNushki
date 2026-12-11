import { useEffect, useState } from "react";
import { applyTheme, getThemePreference, setThemePreference, THEME_EVENT, THEME_KEY } from "../lib/theme";
import PortalIcon from "./PortalIcon";

export default function ThemeToggle({ compact = false, lightHeader = false, className = "" }) {
  const [theme, setTheme] = useState(() => getThemePreference());

  useEffect(() => {
    applyTheme(theme);
    const update = (event) => setTheme(event.detail === "dark" ? "dark" : "light");
    const onStorage = (event) => {
      if (event.key === THEME_KEY) setTheme(event.newValue === "dark" ? "dark" : "light");
    };
    window.addEventListener(THEME_EVENT, update);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, update);
      window.removeEventListener("storage", onStorage);
    };
  }, [theme]);

  const nextTheme = theme === "dark" ? "light" : "dark";
  const headerStyle = lightHeader ? "theme-toggle-light-header" : "theme-toggle-dark-header";
  return (
    <button
      type="button"
      onClick={() => setTheme(setThemePreference(nextTheme))}
      aria-label={`Switch to ${nextTheme} mode`}
      aria-pressed={theme === "dark"}
      title={`Switch to ${nextTheme} mode`}
      className={`theme-toggle-button inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold transition active:scale-[.98] ${headerStyle} ${compact ? "w-11 px-0" : ""} ${className}`}
    >
      <span className="theme-toggle-icon-badge grid h-7 w-7 shrink-0 place-items-center rounded-lg"><PortalIcon name={theme === "dark" ? "sun" : "moon"} size={17} /></span>
      {!compact && <span className="hidden xl:inline">{theme === "dark" ? "Light" : "Dark"}</span>}
    </button>
  );
}
