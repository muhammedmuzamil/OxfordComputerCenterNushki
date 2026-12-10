import { supabase, supabaseConfigured } from "./supabaseClient";

const STORAGE_KEY = "oxford-academy:admin-data:v1";
const CHANGE_EVENT = "oxford-academy:admin-data-changed";
const COLLECTIONS = ["admissions", "students", "courses", "batches", "teachers", "notices", "assignments"];
const OBJECTS = ["attendanceRecords", "syllabusProgress", "studentEvaluations"];
const EMPTY_DATA = {
  admissions: [], students: [], courses: [], batches: [], teachers: [], notices: [], assignments: [],
  attendanceRecords: {}, syllabusProgress: {}, studentEvaluations: {}, _storedFields: [],
};

let volatileData = { ...EMPTY_DATA };
let remoteAvailable = Boolean(supabaseConfigured);
let hydrationPromise;
let writeQueue = Promise.resolve();

function normalizeData(value) {
  const source = value && typeof value === "object" ? value : {};
  return {
    ...Object.fromEntries(COLLECTIONS.map((key) => [key, Array.isArray(source[key]) ? source[key] : []])),
    ...Object.fromEntries(OBJECTS.map((key) => [key, source[key] && typeof source[key] === "object" ? source[key] : {}])),
    _storedFields: Array.isArray(source._storedFields) ? source._storedFields : Object.keys(source),
  };
}

function readLocal() {
  if (typeof window === "undefined") return volatileData;
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value) volatileData = normalizeData(JSON.parse(value));
  } catch { /* Keep volatile state when storage is unavailable or corrupt. */ }
  return volatileData;
}

function notify() {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

function keyOf(record, index) {
  return String(record?.id ?? record?.studentId ?? record?.key ?? index);
}

function objectRows(field, object) {
  const recordType = field === "studentEvaluations" ? "studentEvaluation" : field;
  return Object.entries(object || {}).flatMap(([groupId, value]) => {
    if (field === "attendanceRecords") {
      return Object.entries(value || {}).map(([studentId, record]) => {
        const student = volatileData.students.find((item) => item.id === studentId);
        return ({
        record_type: "attendance", record_id: groupId + "::" + studentId,
        payload: { groupId, studentId, userId: student?.userId || "", studentEmail: student?.email || "", ...record },
      });
      });
    }
    return [{ record_type: recordType, record_id: groupId, payload: value }];
  });
}

function remoteRows(field, value) {
  if (field === "attendanceRecords" || field === "syllabusProgress" || field === "studentEvaluations") {
    return objectRows(field, value);
  }
  const type = field === "studentEvaluations" ? "studentEvaluation" : field.slice(0, -1);
  return (value || []).map((record, index) => ({
    record_type: type, record_id: keyOf(record, index), payload: record,
  }));
}

function queueRemotePatch(patch) {
  if (!remoteAvailable || !supabaseConfigured) return;
  writeQueue = writeQueue.then(async () => {
    for (const [field, value] of Object.entries(patch)) {
      if (!COLLECTIONS.includes(field) && !OBJECTS.includes(field)) continue;
      const rows = remoteRows(field, value).map((row) => ({ ...row, updated_at: new Date().toISOString() }));
      const type = field === "attendanceRecords" ? "attendance"
        : field === "studentEvaluations" ? "studentEvaluation"
          : COLLECTIONS.includes(field) ? field.slice(0, -1) : field;
      try {
        if (rows.length) {
          const result = await supabase.from("academy_records").upsert(rows, { onConflict: "record_type,record_id" });
          if (result.error) throw result.error;
        }
        // Reconcile removals only for the collection explicitly changed. RLS controls who may do this.
        if (COLLECTIONS.includes(field) || OBJECTS.includes(field)) {
          const result = await supabase.from("academy_records").select("record_id").eq("record_type", type);
          if (result.error) throw result.error;
          const keep = new Set(rows.map((row) => row.record_id));
          const stale = (result.data || []).map((row) => row.record_id).filter((id) => !keep.has(id));
          if (stale.length) {
            const removed = await supabase.from("academy_records").upsert(
              stale.map((recordId) => ({ record_type: type, record_id: recordId, payload: { _deleted: true }, updated_at: new Date().toISOString() })),
              { onConflict: "record_type,record_id" },
            );
            if (removed.error) throw removed.error;
          }
        }
      } catch {
        remoteAvailable = false; // Missing migration/offline mode never disrupts the local workflow.
        break;
      }
    }
  }).catch(() => { remoteAvailable = false; });
}

function saveLocal(next) {
  volatileData = normalizeData(next);
  let persisted = false;
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(volatileData));
      persisted = true;
    }
  } catch { /* Keep volatile state for this browser session. */ }
  notify();
  return { data: volatileData, persisted };
}

export function loadAdminData() {
  return readLocal();
}

export function hasStoredAdminDataField(field) {
  return readLocal()._storedFields.includes(field);
}

export function saveAdminData(patch) {
  const current = readLocal();
  const next = normalizeData({
    ...current, ...patch,
    _storedFields: [...new Set([...current._storedFields, ...Object.keys(patch)])],
  });
  const result = saveLocal(next);
  queueRemotePatch(patch);
  return result;
}

async function hydrateFromRemote() {
  if (!remoteAvailable || !supabaseConfigured) return;
  try {
    const { data, error } = await supabase.from("academy_records").select("record_type,record_id,payload");
    if (error) throw error;
    if (!data?.length) return;
    const remote = normalizeData({});
    const tombstones = {};
    for (const row of data) {
      const { record_type: type, record_id: id, payload } = row;
      if (payload?._deleted) {
        tombstones[type] ||= new Set();
        tombstones[type].add(id);
        const deletedCollection = type + "s";
        if (COLLECTIONS.includes(deletedCollection)) remote._storedFields.push(deletedCollection);
        else if (type === "attendance") remote._storedFields.push("attendanceRecords");
        else if (type === "studentEvaluation") remote._storedFields.push("studentEvaluations");
        else if (OBJECTS.includes(type)) remote._storedFields.push(type);
        continue;
      }
      const collection = type + "s";
      if (COLLECTIONS.includes(collection)) {
        remote[collection].push(payload);
        remote._storedFields.push(collection);
      }
      else if (type === "attendance") {
        const [groupId, studentId] = id.split("::");
        remote.attendanceRecords[groupId] ||= {};
        remote.attendanceRecords[groupId][studentId] = payload;
        remote._storedFields.push("attendanceRecords");
      } else if (type === "studentEvaluation") {
        remote.studentEvaluations[id] = payload;
        remote._storedFields.push("studentEvaluations");
      } else if (OBJECTS.includes(type)) {
        remote[type][id] = payload;
        remote._storedFields.push(type);
      }
    }
    remote._storedFields = [...new Set(remote._storedFields)];
    // Keep local-only records, but prefer the remote version of records already synced.
    const local = readLocal();
    const merged = { ...remote, ...local, _storedFields: [...new Set([...remote._storedFields, ...local._storedFields])] };
    for (const field of COLLECTIONS) {
      const remoteIds = new Set(remote[field].map((item, index) => keyOf(item, index)));
      const type = field.slice(0, -1);
      merged[field] = [...remote[field], ...local[field].filter((item, index) =>
        !remoteIds.has(keyOf(item, index)) && !tombstones[type]?.has(keyOf(item, index))
      )];
    }
    for (const field of OBJECTS) {
      const type = field === "studentEvaluations" ? "studentEvaluation" : field;
      merged[field] = { ...local[field], ...remote[field] };
      for (const id of tombstones[type] || []) {
        if (field === "attendanceRecords") {
          const [groupId, studentId] = id.split("::");
          if (merged[field][groupId]) delete merged[field][groupId][studentId];
        } else {
          delete merged[field][id];
        }
      }
    }
    saveLocal(merged);
  } catch {
    remoteAvailable = false;
  }
}

function ensureHydrated() {
  if (!hydrationPromise) hydrationPromise = hydrateFromRemote();
  return hydrationPromise;
}

export function ensureAdminDataReady() {
  return ensureHydrated();
}

export function createAdmissionRequest(details) {
  const now = new Date();
  const date = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  const request = {
    ...details,
    id: "ADM-" + now.getTime() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
    date, submittedAt: now.toISOString(), submittedAtLabel: now.toLocaleString("en-PK"), status: "New",
  };
  const current = readLocal();
  const result = saveLocal({ ...current, admissions: [request, ...current.admissions], _storedFields: [...new Set([...current._storedFields, "admissions"])] });
  let syncPromise = Promise.resolve({ configured: false, synced: false });
  if (remoteAvailable && supabaseConfigured) {
    syncPromise = supabase.from("academy_records").insert({
      record_type: "admission", record_id: String(request.id), payload: request, updated_at: new Date().toISOString(),
    }).then(({ error }) => {
      if (error) remoteAvailable = false;
      return { configured: true, synced: !error };
    }).catch(() => {
      remoteAvailable = false;
      return { configured: true, synced: false };
    });
  }
  return { request, persisted: result.persisted, syncPromise };
}

export function subscribeAdminData(onChange) {
  if (typeof window === "undefined") return () => {};
  const notifyChange = () => onChange(readLocal());
  const onStorage = (event) => { if (event.key === STORAGE_KEY) notifyChange(); };
  window.addEventListener(CHANGE_EVENT, notifyChange);
  window.addEventListener("storage", onStorage);
  void ensureHydrated();
  let channel;
  if (supabaseConfigured && remoteAvailable) {
    try {
      channel = supabase.channel("oxford-academy-record-sync")
        .on("postgres_changes", { event: "*", schema: "public", table: "academy_records" }, () => { void hydrateFromRemote(); })
        .subscribe((status) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") remoteAvailable = false;
        });
    } catch { remoteAvailable = false; }
  }
  return () => {
    window.removeEventListener(CHANGE_EVENT, notifyChange);
    window.removeEventListener("storage", onStorage);
    if (channel) void supabase.removeChannel(channel).catch(() => {});
  };
}
