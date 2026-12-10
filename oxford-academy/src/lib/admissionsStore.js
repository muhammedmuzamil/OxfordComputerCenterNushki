const STORAGE_KEY = "oxford-academy:admin-data:v1";
const CHANGE_EVENT = "oxford-academy:admin-data-changed";

const EMPTY_DATA = {
  admissions: [],
  students: [],
  courses: [],
  batches: [],
  teachers: [],
  notices: [],
  assignments: [],
  attendanceRecords: {},
  syllabusProgress: {},
  studentEvaluations: {},
  _storedFields: [],
};

let volatileData = { ...EMPTY_DATA };

function normalizeData(value) {
  const source = value && typeof value === "object" ? value : {};
  return {
    admissions: Array.isArray(source.admissions) ? source.admissions : [],
    students: Array.isArray(source.students) ? source.students : [],
    courses: Array.isArray(source.courses) ? source.courses : [],
    batches: Array.isArray(source.batches) ? source.batches : [],
    teachers: Array.isArray(source.teachers) ? source.teachers : [],
    notices: Array.isArray(source.notices) ? source.notices : [],
    assignments: Array.isArray(source.assignments) ? source.assignments : [],
    attendanceRecords: source.attendanceRecords && typeof source.attendanceRecords === "object"
      ? source.attendanceRecords
      : {},
    syllabusProgress: source.syllabusProgress && typeof source.syllabusProgress === "object"
      ? source.syllabusProgress
      : {},
    studentEvaluations: source.studentEvaluations && typeof source.studentEvaluations === "object"
      ? source.studentEvaluations
      : {},
    _storedFields: Array.isArray(source._storedFields)
      ? source._storedFields
      : Object.keys(source),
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

export function hasStoredAdminDataField(field) {
  return loadAdminData()._storedFields.includes(field);
}

export function saveAdminData(patch) {
  const current = loadAdminData();
  const next = normalizeData({
    ...current,
    ...patch,
    _storedFields: [...new Set([...current._storedFields, ...Object.keys(patch)])],
  });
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
