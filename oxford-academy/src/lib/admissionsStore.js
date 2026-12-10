const STORAGE_KEY = "oxford-academy:admin-data:v1";
const CHANGE_EVENT = "oxford-academy:admin-data-changed";

let volatileData = { admissions: [], students: [] };

function normalizeData(value) {
  return {
    admissions: Array.isArray(value?.admissions) ? value.admissions : [],
    students: Array.isArray(value?.students) ? value.students : [],
  };
}

export function loadAdminData() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      volatileData = normalizeData(JSON.parse(stored));
      return volatileData;
    }
  } catch {
    // Keep this session usable when browser storage is unavailable or malformed.
  }
  return volatileData;
}

export function saveAdminData(patch) {
  const next = normalizeData({ ...loadAdminData(), ...patch });
  volatileData = next;
  let persisted = false;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    persisted = true;
  } catch {
    // Volatile memory remains available for this page session.
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  }

  return { data: next, persisted };
}

export function createAdmissionRequest(details) {
  const now = new Date();
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const request = {
    ...details,
    id: `ADM-${now.getTime()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    date,
    submittedAt: now.toISOString(),
    submittedAtLabel: now.toLocaleString("en-PK"),
    status: "New",
  };
  const current = loadAdminData();
  const result = saveAdminData({ admissions: [request, ...current.admissions] });
  return { request, persisted: result.persisted };
}

export function subscribeAdminData(onChange) {
  if (typeof window === "undefined") return () => {};
  const notify = () => onChange(loadAdminData());
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY) notify();
  };
  window.addEventListener(CHANGE_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}
