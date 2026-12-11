const THEME_KEY = "oxford-academy:theme:v1";
const THEME_EVENT = "oxford-academy:theme-changed";

function systemTheme() {
  return typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function getThemePreference() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch { /* Private browsing can disable storage. */ }
  return systemTheme();
}

export function applyTheme(theme) {
  const normalized = theme === "dark" ? "dark" : "light";
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark-theme", normalized === "dark");
    document.documentElement.dataset.theme = normalized;
    document.documentElement.style.colorScheme = normalized;
  }
  return normalized;
}

export function setThemePreference(theme) {
  const normalized = applyTheme(theme);
  try {
    window.localStorage.setItem(THEME_KEY, normalized);
  } catch { /* Theme remains active for this page session. */ }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: normalized }));
  return normalized;
}

export { THEME_EVENT, THEME_KEY };
