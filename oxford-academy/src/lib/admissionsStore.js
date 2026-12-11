import { supabase, supabaseConfigured } from "./supabaseClient";

const STORAGE_KEY = "oxford-academy:admin-data:v1";
const CHANGE_EVENT = "oxford-academy:admin-data-changed";
const COLLECTIONS = ["admissions", "students", "courses", "batches", "teachers", "notices", "assignments"];
const OBJECTS = ["attendanceRecords", "syllabusProgress", "studentEvaluations"];
const EVENING_TIME = "04:30 PM - 06:30 PM";
const EMPTY_DATA = {
  admissions: [], students: [], courses: [], batches: [], teachers: [], notices: [], assignments: [],
  attendanceRecords: {}, syllabusProgress: {}, studentEvaluations: {}, _storedFields: [], _deletedStudentIds: [],
};

let volatileData = { ...EMPTY_DATA };
let remoteAvailable = Boolean(supabaseConfigured);
let hydrationPromise;
let writeQueue = Promise.resolve();

function normalizeData(value) {
  const source = value && typeof value === "object" ? value : {};
  const deletedStudentIds = new Set(
    Array.isArray(source._deletedStudentIds) ? source._deletedStudentIds.map(String) : []
  );
  const batches = (Array.isArray(source.batches) ? source.batches : []).map((batch) => ({
    ...batch,
    shift: "Evening",
    time: EVENING_TIME,
  }));
  const knownBatchIds = new Set(batches.map((batch) => String(batch.id || "")).filter(Boolean));
  const normalizeBatchValue = (value) => {
    const text = String(value || "").trim();
    if (text && (knownBatchIds.has(text) || /^[a-z0-9]+(?:-[a-z0-9]+)+$/i.test(text))) return text;
    return "Evening";
  };
  const attendanceRecords = Object.fromEntries(
    Object.entries(source.attendanceRecords && typeof source.attendanceRecords === "object" ? source.attendanceRecords : {})
      .flatMap(([groupId, records]) => {
        const activeRecords = Object.fromEntries(
          Object.entries(records || {}).filter(([studentId]) => !deletedStudentIds.has(String(studentId)))
        );
        return Object.keys(activeRecords).length ? [[groupId, activeRecords]] : [];
      })
  );
  const studentEvaluations = Object.fromEntries(
    Object.entries(source.studentEvaluations && typeof source.studentEvaluations === "object" ? source.studentEvaluations : {})
      .filter(([studentId]) => !deletedStudentIds.has(String(studentId)))
  );
  return {
    ...Object.fromEntries(COLLECTIONS.map((key) => [key, Array.isArray(source[key]) ? source[key] : []])),
    admissions: (Array.isArray(source.admissions) ? source.admissions : []).map((admission) => ({
      ...admission,
      batch: normalizeBatchValue(admission.batch || admission.preferredBatch),
      preferredBatch: "Evening",
    })),
    students: (Array.isArray(source.students) ? source.students : []).map((student) => ({
      ...student,
      batch: student.batchId ? String(student.batchId) : normalizeBatchValue(student.batch),
      preferredBatch: "Evening",
    })).filter((student) => !deletedStudentIds.has(String(student.id ?? student.studentId))),
    batches,
    teachers: (Array.isArray(source.teachers) ? source.teachers : []).map((teacher) => ({
      ...teacher,
      time: EVENING_TIME,
    })),
    courses: (Array.isArray(source.courses) ? source.courses : []).map((course) => ({
      ...course,
      ...(course.schedule ? { schedule: "Evening" } : {}),
    })),
    attendanceRecords,
    ...Object.fromEntries(OBJECTS.filter((key) => key !== "attendanceRecords" && key !== "studentEvaluations").map((key) => [key, source[key] && typeof source[key] === "object" ? source[key] : {}])),
    studentEvaluations,
    _storedFields: Array.isArray(source._storedFields) ? source._storedFields : Object.keys(source),
    _deletedStudentIds: [...deletedStudentIds],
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
    _deletedStudentIds: [
      ...new Set([
        ...current._deletedStudentIds,
        ...(Array.isArray(patch._deletedStudentIds) ? patch._deletedStudentIds.map(String) : []),
      ]),
    ],
    _storedFields: [...new Set([...current._storedFields, ...Object.keys(patch)])],
  });
  const result = saveLocal(next);
  queueRemotePatch(Object.fromEntries(Object.keys(patch).map((field) => [field, next[field]])));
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
    const locallyDeletedStudents = new Set(local._deletedStudentIds);
    for (const field of COLLECTIONS) {
      const remoteIds = new Set(remote[field].map((item, index) => keyOf(item, index)));
      const type = field.slice(0, -1);
      const deletedIds = tombstones[type] || new Set();
      merged[field] = [
        ...remote[field].filter((item, index) => {
          const id = keyOf(item, index);
          return !deletedIds.has(id) && (field !== "students" || !locallyDeletedStudents.has(id));
        }),
        ...local[field].filter((item, index) => {
          const id = keyOf(item, index);
          return !remoteIds.has(id) && !deletedIds.has(id) && (field !== "students" || !locallyDeletedStudents.has(id));
        }),
      ];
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
    if (locallyDeletedStudents.size) {
      for (const [groupId, records] of Object.entries(merged.attendanceRecords)) {
        for (const studentId of locallyDeletedStudents) delete records[studentId];
        if (!Object.keys(records).length) delete merged.attendanceRecords[groupId];
      }
      for (const studentId of locallyDeletedStudents) delete merged.studentEvaluations[studentId];
    }
    const normalized = saveLocal(merged).data;
    queueRemotePatch({
      admissions: normalized.admissions,
      students: normalized.students,
      courses: normalized.courses,
      batches: normalized.batches,
      teachers: normalized.teachers,
    });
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

function cleanupStudentLinks(data, studentsToRemove) {
  const ids = new Set(studentsToRemove.map((student) => String(student.id ?? student.studentId)));
  const batchCounts = new Map();
  const courseCounts = new Map();
  studentsToRemove.forEach((student) => {
    const batchValue = String(student.batchId ?? student.batch ?? "");
    let matchingBatch = data.batches.find((batch) => String(batch.id) === batchValue);
    if (!matchingBatch) {
      const courseBatches = data.batches.filter((batch) => batch.course === student.course);
      if (courseBatches.length === 1) [matchingBatch] = courseBatches;
    }
    if (matchingBatch?.id !== undefined && matchingBatch?.id !== null) {
      const key = String(matchingBatch.id);
      batchCounts.set(key, (batchCounts.get(key) || 0) + 1);
    }
    const courseName = String(student.course || "");
    if (courseName) courseCounts.set(courseName, (courseCounts.get(courseName) || 0) + 1);
  });

  const attendanceRecords = Object.fromEntries(
    Object.entries(data.attendanceRecords).flatMap(([groupId, records]) => {
      const remainingRecords = Object.fromEntries(
        Object.entries(records || {}).filter(([studentId]) => !ids.has(String(studentId)))
      );
      return Object.keys(remainingRecords).length ? [[groupId, remainingRecords]] : [];
    })
  );
  const studentEvaluations = Object.fromEntries(
    Object.entries(data.studentEvaluations).filter(([studentId]) => !ids.has(String(studentId)))
  );
  const batches = data.batches.map((batch) => {
    const count = batchCounts.get(String(batch.id)) || 0;
    return count ? { ...batch, enrolled: Math.max(0, Number(batch.enrolled || 0) - count) } : batch;
  });
  const courses = data.courses.map((course) => {
    const count = courseCounts.get(String(course.name || "")) || 0;
    return count ? { ...course, enrolled: Math.max(0, Number(course.enrolled || 0) - count) } : course;
  });
  const deletedStudentIds = [...new Set([...data._deletedStudentIds, ...ids])];

  return {
    students: data.students.filter((student) => !ids.has(String(student.id ?? student.studentId))),
    batches,
    courses,
    attendanceRecords,
    studentEvaluations,
    _deletedStudentIds: deletedStudentIds,
  };
}

export function deleteStudentRecord(studentId) {
  const id = String(studentId || "");
  const current = readLocal();
  const student = current.students.find((record) => String(record.id ?? record.studentId) === id);
  if (!student) return { deleted: false, data: current };

  const linkedStudents = student.admissionId
    ? current.students.filter((record) => String(record.admissionId || "") === String(student.admissionId))
    : [student];
  const cleanup = cleanupStudentLinks(current, linkedStudents);
  const nextAdmissions = current.admissions.map((admission) =>
    student.admissionId && String(admission.id) === String(student.admissionId)
      && String(admission.status || "").trim().toLowerCase() !== "revoked"
      ? { ...admission, status: "Revoked" }
      : admission
  );
  const result = saveAdminData({ ...cleanup, admissions: nextAdmissions });
  return {
    deleted: true,
    student,
    removedStudentIds: linkedStudents.map((record) => String(record.id ?? record.studentId)),
    data: result.data,
    persisted: result.persisted,
  };
}

export function revokeAdmissionEnrollment(admissionId, status = "Rejected") {
  const id = String(admissionId || "");
  const current = readLocal();
  const admission = current.admissions.find((record) => String(record.id) === id);
  if (!admission) return { found: false, removedStudentIds: [], data: current };

  const studentsToRemove = current.students.filter((student) => String(student.admissionId || "") === id);
  const cleanup = cleanupStudentLinks(current, studentsToRemove);
  const admissions = current.admissions.map((record) =>
    String(record.id) === id ? { ...record, status } : record
  );
  const result = saveAdminData({ ...cleanup, admissions });
  return {
    found: true,
    removedStudentIds: studentsToRemove.map((student) => String(student.id ?? student.studentId)),
    data: result.data,
    persisted: result.persisted,
  };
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
