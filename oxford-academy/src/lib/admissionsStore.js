const STORAGE_KEY = "oxford-academy:admin-data:v1";
const CHANGE_EVENT = "oxford-academy:admin-data-changed";
const COLLECTIONS = ["admissions", "students", "courses", "batches", "sessions", "teachers", "notices", "assignments"];
const OBJECTS = ["attendanceRecords", "syllabusProgress", "studentEvaluations"];
export const ACADEMY_LAB_NAME = "Oxford Computer Lab";
const SCHOOL_DAYS = "Monday to Friday";
const COURSE_FEE = 1000;
export const DEFAULT_ACADEMY_SESSIONS = [
  { id: "boys-1", name: "1 Boys Session", audience: "Boys", days: SCHOOL_DAYS, startTime: "09:00", endTime: "11:00" },
  { id: "females-1", name: "1 Females Session", audience: "Females", days: SCHOOL_DAYS, startTime: "12:00", endTime: "14:00" },
  { id: "females-2", name: "2 Females Session", audience: "Females", days: SCHOOL_DAYS, startTime: "16:30", endTime: "18:30" },
];
const DEFAULT_MS_OFFICE_COURSE = {
  id: "C-05", name: "MS Office", duration: "2 Months", fee: COURSE_FEE,
  seats: 20, enrolled: 0, available: true,
};
const EMPTY_DATA = {
  admissions: [], students: [], courses: [], batches: [], sessions: [], teachers: [], notices: [], assignments: [],
  attendanceRecords: {}, syllabusProgress: {}, studentEvaluations: {}, _storedFields: [], _deletedStudentIds: [],
};

let volatileData = { ...EMPTY_DATA };
let remoteAvailable = null;
let hydrationPromise;
let writeQueue = Promise.resolve();
let supabaseModulePromise;

function getSupabaseModule() {
  if (!supabaseModulePromise) supabaseModulePromise = import("./supabaseClient");
  return supabaseModulePromise;
}

function normalizeTime(value, fallback) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || "")) ? value : fallback;
}

function formatClock(value) {
  const [rawHour, minute] = String(value || "").split(":").map(Number);
  if (!Number.isFinite(rawHour) || !Number.isFinite(minute)) return "Time pending";
  const hour = rawHour % 12 || 12;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${rawHour >= 12 ? "PM" : "AM"}`;
}

export function formatSessionTime(session) {
  if (!session) return "Time pending";
  return `${formatClock(session.startTime)} - ${formatClock(session.endTime)}`;
}

function normalizeData(value) {
  const source = value && typeof value === "object" ? value : {};
  const deletedStudentIds = new Set(
    Array.isArray(source._deletedStudentIds) ? source._deletedStudentIds.map(String) : []
  );
  const savedSessions = Array.isArray(source.sessions) ? source.sessions : [];
  const sessions = DEFAULT_ACADEMY_SESSIONS.map((defaults) => {
    const saved = savedSessions.find((session) => session?.id === defaults.id) || {};
    const session = {
      ...saved,
      ...defaults,
      startTime: normalizeTime(saved.startTime, defaults.startTime),
      endTime: normalizeTime(saved.endTime, defaults.endTime),
    };
    return { ...session, time: formatSessionTime(session) };
  });
  const sessionById = new Map(sessions.map((session) => [session.id, session]));
  const batches = (Array.isArray(source.batches) ? source.batches : []).map((batch, index) => {
    const priorShift = String(batch.shift || "").trim().toLowerCase();
    const session = sessionById.get(batch.sessionId)
      || sessions.find((item) => item.name.toLowerCase() === priorShift)
      || sessions[index % sessions.length];
    return {
      ...batch,
      id: String(batch.id || "BATCH"),
      course: String(batch.course || "").trim() === "MS Office & Digital Productivity"
        ? "MS Office"
        : String(batch.course || "Course pending"),
      room: ACADEMY_LAB_NAME,
      sessionId: session.id,
      shift: session.name,
      sessionName: session.name,
      days: SCHOOL_DAYS,
      time: session.time,
      capacity: Number(batch.capacity || 0),
      enrolled: Number(batch.enrolled || 0),
    };
  });
  const sessionForValue = (value, index = 0) => {
    const text = String(value || "").trim().toLowerCase();
    const direct = sessions.find((session) => session.id.toLowerCase() === text || session.name.toLowerCase() === text);
    if (direct) return direct;
    const batch = batches.find((item) => String(item.id) === String(value || ""));
    if (batch) return sessionById.get(batch.sessionId) || sessions[index % sessions.length];
    if (text.includes("female") || text.includes("girl")) return sessions[1];
    return sessions[index % sessions.length];
  };
  const admissions = (Array.isArray(source.admissions) ? source.admissions : []).map((admission, index) => {
    const session = sessionForValue(admission.sessionId || admission.preferredSession || admission.batch || admission.preferredBatch, index);
    const legacyCourseName = String(admission.course || "").trim() === "MS Office & Digital Productivity" ? "MS Office" : admission.course;
    return {
      ...admission,
      id: String(admission.id ?? "ADM-PENDING"),
      name: String(admission.name || "Unnamed applicant"),
      father: String(admission.father || admission.guardianName || ""),
      phone: String(admission.phone || ""),
      course: String(legacyCourseName || "Course pending"),
      qualification: String(admission.qualification || ""),
      status: String(admission.status || "New"),
      sessionId: session.id,
      batch: session.name,
      preferredBatch: session.name,
      days: SCHOOL_DAYS,
      time: session.time,
    };
  });
  const students = (Array.isArray(source.students) ? source.students : []).map((student, index) => {
    const actualBatch = student.batchId || student.batch;
    const batch = batches.find((item) => String(item.id) === String(actualBatch || ""));
    const session = sessionForValue(student.sessionId || batch?.sessionId || student.preferredBatch || actualBatch, index);
    const sessionValue = sessions.some((item) => item.id === actualBatch || item.name === actualBatch);
    return {
      ...student,
      id: String(student.id || student.studentId || "OXF-PENDING"),
      name: String(student.name || "Unnamed student"),
      father: String(student.father || student.guardianName || ""),
      phone: String(student.phone || ""),
      course: String(student.course || "").trim() === "MS Office & Digital Productivity"
        ? "MS Office"
        : String(student.course || "Course pending"),
      batch: student.batchId
        ? String(student.batchId)
        : batch?.id || (sessionValue || String(actualBatch || "").toLowerCase() === "evening" ? session.name : String(actualBatch || session.name)),
      qualification: String(student.qualification || ""),
      dob: String(student.dob || ""),
      feeStatus: student.feeStatus === "Paid" ? "Paid" : "Due",
      history: (Array.isArray(student.history) ? student.history : []).map((payment) => ({
        ...payment,
        id: String(payment.id || "Payment"),
        date: String(payment.date || ""),
        amount: Number(payment.amount || COURSE_FEE),
      })),
      sessionId: session.id,
      preferredBatch: session.name,
      days: SCHOOL_DAYS,
      time: session.time,
    };
  }).filter((student) => !deletedStudentIds.has(String(student.id ?? student.studentId)));
  const courseRecords = (Array.isArray(source.courses) ? source.courses : []).map((course) => ({
    ...course,
    name: String(course.name || "").trim() === "MS Office & Digital Productivity" ? "MS Office" : course.name,
    fee: COURSE_FEE,
  }));
  if (courseRecords.length && !courseRecords.some((course) => String(course.name || "").trim().toLowerCase() === "ms office")) {
    const courseId = courseRecords.some((course) => String(course.id) === DEFAULT_MS_OFFICE_COURSE.id)
      ? "MSO-01"
      : DEFAULT_MS_OFFICE_COURSE.id;
    courseRecords.push({ ...DEFAULT_MS_OFFICE_COURSE, id: courseId });
  }
  const teachers = (Array.isArray(source.teachers) ? source.teachers : []).map((teacher) => {
    const assignedBatch = Array.isArray(teacher.batch) ? teacher.batch.map((id) => String(id).trim()).join(", ") : String(teacher.batch || "");
    const assignedBatchIds = assignedBatch.split(",").map((id) => id.trim()).filter(Boolean);
    const assignedTimes = [...new Set(batches
      .filter((batch) => assignedBatchIds.includes(String(batch.id)))
      .map((batch) => batch.time))];
    return {
      ...teacher,
      id: String(teacher.id || "TEACHER"),
      name: String(teacher.name || "Faculty member"),
      phone: String(teacher.phone || ""),
      role: String(teacher.role || "Instructor"),
      courses: Array.isArray(teacher.courses)
        ? teacher.courses.map((course) => String(course || "").trim() === "MS Office & Digital Productivity" ? "MS Office" : String(course || "")).filter(Boolean)
        : [String(teacher.course || "").trim() === "MS Office & Digital Productivity" ? "MS Office" : String(teacher.course || "")].filter(Boolean),
      batch: assignedBatch,
      days: SCHOOL_DAYS,
      time: assignedTimes.length ? assignedTimes.join(" · ") : sessions[0].time,
      qualification: String(teacher.qualification || ""),
      status: String(teacher.status || "Active"),
      reviewNotes: String(teacher.reviewNotes || ""),
    };
  });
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
    admissions,
    students,
    batches,
    sessions,
    teachers,
    courses: courseRecords.map((course) => ({
      ...course,
      id: String(course.id || "COURSE"),
      name: String(course.name || "Course"),
      duration: String(course.duration || ""),
      fee: COURSE_FEE,
      seats: Number(course.seats || 0),
      enrolled: Number(course.enrolled || 0),
      available: course.available !== false,
      ...(course.schedule ? { schedule: SCHOOL_DAYS } : {}),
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
    if (value) {
      const parsed = JSON.parse(value);
      volatileData = normalizeData(parsed);
      const needsScheduleMigration = JSON.stringify(parsed?.sessions || []) !== JSON.stringify(volatileData.sessions)
        || JSON.stringify(parsed?.batches || []) !== JSON.stringify(volatileData.batches)
        || JSON.stringify(parsed?.courses || []) !== JSON.stringify(volatileData.courses)
        || JSON.stringify(parsed?.admissions || []) !== JSON.stringify(volatileData.admissions)
        || JSON.stringify(parsed?.students || []) !== JSON.stringify(volatileData.students)
        || JSON.stringify(parsed?.teachers || []) !== JSON.stringify(volatileData.teachers);
      if (needsScheduleMigration) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(volatileData));
    }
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
  if (remoteAvailable === false) return;
  writeQueue = writeQueue.then(async () => {
    const { supabase, supabaseConfigured } = await getSupabaseModule();
    if (!supabaseConfigured || remoteAvailable === false) {
      remoteAvailable = false;
      return;
    }
    remoteAvailable = true;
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
  return normalizeData(readLocal());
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
  if (remoteAvailable === false) return;
  try {
    const { supabase, supabaseConfigured } = await getSupabaseModule();
    if (!supabaseConfigured || remoteAvailable === false) {
      remoteAvailable = false;
      return;
    }
    remoteAvailable = true;
    const { data, error } = await supabase.from("academy_records").select("record_type,record_id,payload");
    if (error) throw error;
    if (!data?.length) return;
    const remote = normalizeData({});
    remote.sessions = [];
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
      sessions: normalized.sessions,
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
  if (remoteAvailable !== false) {
    syncPromise = getSupabaseModule().then(({ supabase, supabaseConfigured }) => {
      if (!supabaseConfigured || remoteAvailable === false) {
        remoteAvailable = false;
        return { configured: false, synced: false };
      }
      remoteAvailable = true;
      return supabase.from("academy_records").insert({
        record_type: "admission", record_id: String(request.id), payload: request, updated_at: new Date().toISOString(),
      }).then(({ error }) => {
        if (error) remoteAvailable = false;
        return { configured: true, synced: !error };
      }).catch(() => {
        remoteAvailable = false;
        return { configured: true, synced: false };
      });
    }).catch(() => {
      remoteAvailable = false;
      return { configured: false, synced: false };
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
  let realtimeClient;
  let active = true;
  void getSupabaseModule().then(({ supabase, supabaseConfigured }) => {
    if (!active || !supabaseConfigured || remoteAvailable === false) return;
    realtimeClient = supabase;
    channel = supabase.channel("oxford-academy-record-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "academy_records" }, () => { void hydrateFromRemote(); })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") remoteAvailable = false;
      });
  }).catch(() => { remoteAvailable = false; });
  return () => {
    active = false;
    window.removeEventListener(CHANGE_EVENT, notifyChange);
    window.removeEventListener("storage", onStorage);
    if (channel && realtimeClient) void realtimeClient.removeChannel(channel).catch(() => {});
  };
}
