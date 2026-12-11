import { sanitizePlainText, validateAdmissionDetails } from "./admissionValidation";

const STORAGE_KEY = "oxford-academy:admin-data:v1";
const CHANGE_EVENT = "oxford-academy:admin-data-changed";
const COLLECTIONS = ["admissions", "students", "courses", "batches", "sessions", "teachers", "notices", "assignments", "profileEditRequests", "profilePhotos"];
const OBJECTS = ["attendanceRecords", "syllabusProgress", "studentEvaluations"];
const SEEDED_BATCH_IDS = new Set(["BC-01", "GD-01", "VE-01", "WD-01", "MO-01"]);
const SEEDED_TEACHER_IDS = new Set(["T-001", "T-002", "T-003"]);
const LEGACY_SAMPLE_STUDENT_IDS = new Set(["OXF-2026-007"]);
const LEGACY_SAMPLE_NAMES = new Set(["muhammedmuzamil", "muhammadibrahim"]);
const LEGACY_SAMPLE_PHONES = new Set(["03196678064"]);
export const ACADEMY_LAB_NAME = "Oxford Computer Lab";
const SCHOOL_DAYS = "Monday to Friday";
const COURSE_FEE = 1000;
export const DEFAULT_ACADEMY_SESSIONS = [
  { id: "boys-1", name: "1 Boys Session", audience: "Boys", days: SCHOOL_DAYS, startTime: "09:00", endTime: "11:00" },
  { id: "females-1", name: "1 Females Session", audience: "Females", days: SCHOOL_DAYS, startTime: "12:00", endTime: "14:00" },
  { id: "females-2", name: "2 Females Session", audience: "Females", days: SCHOOL_DAYS, startTime: "16:30", endTime: "18:30" },
];
export const DEFAULT_ACADEMY_COURSES = [
  { id: "C-01", name: "Basic Computer", duration: "3 Months", fee: COURSE_FEE, seats: 25, enrolled: 0, available: true },
  { id: "C-02", name: "Graphic Designing", duration: "4 Months", fee: COURSE_FEE, seats: 20, enrolled: 0, available: true },
  { id: "C-03", name: "Video Editing", duration: "3 Months", fee: COURSE_FEE, seats: 20, enrolled: 0, available: true },
  { id: "C-04", name: "Web Development", duration: "6 Months", fee: COURSE_FEE, seats: 20, enrolled: 0, available: true },
  { id: "C-05", name: "MS Office", duration: "2 Months", fee: COURSE_FEE, seats: 20, enrolled: 0, available: true },
  { id: "C-06", name: "InPage, Urdu Typing & Publishing", duration: "6 Weeks", fee: COURSE_FEE, seats: 20, enrolled: 0, available: true },
  { id: "C-07", name: "Brand Identity & Social Media Design", duration: "2 Months", fee: COURSE_FEE, seats: 20, enrolled: 0, available: true },
  { id: "C-08", name: "Short-Form Video & Content Editing", duration: "2 Months", fee: COURSE_FEE, seats: 20, enrolled: 0, available: true },
  { id: "C-09", name: "Modern Frontend Development with React", duration: "3 Months", fee: COURSE_FEE, seats: 20, enrolled: 0, available: true },
];
const EMPTY_DATA = {
  admissions: [], students: [], courses: [], batches: [], sessions: [], teachers: [], notices: [], assignments: [], profilePhotos: [],
  attendanceRecords: {}, syllabusProgress: {}, studentEvaluations: {}, _storedFields: [], _deletedStudentIds: [],
  _deletedRecordIds: Object.fromEntries(COLLECTIONS.map((field) => [field, []])),
};

let volatileData = { ...EMPTY_DATA };
let remoteAvailable = null;
let hydrationPromise;
let writeQueue = Promise.resolve();
let supabaseModulePromise;
let remoteRoleContextCache = { userId: "", expiresAt: 0, value: null };

function getSupabaseModule() {
  if (!supabaseModulePromise) supabaseModulePromise = import("./supabaseClient");
  return supabaseModulePromise;
}

function normalizeTime(value, fallback) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || "")) ? value : fallback;
}

function normalizeCourseName(value) {
  const name = String(value || "").trim().replace(/\s+course$/i, "").toLowerCase();
  return name === "ms office & digital productivity" ? "ms office" : name;
}

function normalizeCourseFee(value, fallback = COURSE_FEE) {
  if (value === undefined || value === null || String(value).trim() === "") return fallback;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : fallback;
}

function normalizeSeatCount(value, fallback = 20) {
  const seats = Number(value);
  return Number.isFinite(seats) && seats >= 0 ? Math.floor(seats) : fallback;
}

function containsControlCharacters(value) {
  return Array.from(String(value || "")).some((character) => {
    const code = character.codePointAt(0);
    return (code < 32 && ![9, 10, 13].includes(code)) || (code >= 127 && code <= 159);
  });
}

function hasRecordValue(value) {
  return value !== undefined && value !== null && String(value).trim().length > 0;
}

function isKnownSamplePersonRecord(record) {
  if (!record || typeof record !== "object") return false;
  const ids = [record.id, record.studentId].map((value) => String(value || "").trim());
  const names = [record.name, record.studentName, record.applicantName]
    .map((value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, ""));
  const phones = [record.phone, record.currentPhone, record.requestedPhone, record.studentPhone]
    .map((value) => String(value || "").replace(/\D/g, ""));
  return ids.some((id) => LEGACY_SAMPLE_STUDENT_IDS.has(id))
    || names.some((name) => LEGACY_SAMPLE_NAMES.has(name))
    || phones.some((phone) => LEGACY_SAMPLE_PHONES.has(phone));
}

function normalizeImageDataUrl(value) {
  const image = String(value || "");
  return image.length <= 260_000 && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(image)
    ? image
    : "";
}

function cleanAnswers(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).slice(0, 3).map(([key, answer]) => [
    sanitizePlainText(key, 80),
    sanitizePlainText(answer, 1200),
  ]));
}

export function getCourseRecord(courseName, courses = []) {
  const key = normalizeCourseName(courseName);
  return courses.find((course) => normalizeCourseName(course.name) === key) || null;
}

export function getCourseFee(courseName, courses = [], fallback = COURSE_FEE) {
  const course = getCourseRecord(courseName, courses);
  return course ? normalizeCourseFee(course.fee, fallback) : fallback;
}

export function createCustomCourse(details) {
  const current = readLocal();
  const name = String(details?.name || "").trim().replace(/\s+/g, " ");
  if (!name) return { error: "Enter a course name." };
  if (getCourseRecord(name, current.courses)) return { error: "A course with this name already exists." };
  const now = Date.now();
  const course = {
    id: `CUSTOM-COURSE-${now}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    name,
    duration: String(details.duration || "To be announced").trim(),
    fee: normalizeCourseFee(details.fee),
    seats: normalizeSeatCount(details.seats, 20),
    enrolled: 0,
    available: true,
    custom: true,
  };
  const result = saveAdminData({ courses: [...current.courses, course] });
  return { course: result.data.courses.find((item) => item.id === course.id) || course, persisted: result.persisted };
}

export function deleteCustomCourse(courseId) {
  const current = readLocal();
  const course = current.courses.find((item) => String(item.id) === String(courseId));
  if (!course || !String(course.id).startsWith("CUSTOM-COURSE-")) {
    return { error: "Only custom courses can be removed from the catalog." };
  }
  const name = normalizeCourseName(course.name);
  const hasCourse = (value) => normalizeCourseName(value) === name;
  const blockers = [
    current.students.some((student) => hasCourse(student.course) || (student.courses || []).some(hasCourse)),
    current.admissions.some((admission) => hasCourse(admission.course) && !["Rejected", "Revoked"].includes(admission.status)),
    current.batches.some((batch) => hasCourse(batch.course)),
    current.teachers.some((teacher) => hasCourse(teacher.course) || (teacher.courses || []).some(hasCourse)),
    current.assignments.some((assignment) => assignment.targetType === "course" && (hasCourse(assignment.targetId) || hasCourse(assignment.targetName))),
  ].some(Boolean);
  if (blockers) return { error: "This course is in use by a student, admission, batch, faculty assignment, or class update. Reassign those records first." };
  const nextCourses = current.courses.filter((item) => String(item.id) !== String(courseId));
  const result = saveAdminData({ courses: nextCourses });
  return { course, persisted: result.persisted };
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

function isTestRecord(record) {
  if (!record || typeof record !== "object") return false;
  return [record.id, record.studentId, record.name, record.title, record.message, record.description, record.email, record.notes, record.note, record.remark, record.feedback, record.reviewNotes, record.author, record.receiptId]
    .some((value) => /\b(?:test|dummy|demo|sample)\b/i.test(String(value || "")));
}

function isSeededTeacher(record) {
  if (!SEEDED_TEACHER_IDS.has(String(record?.id || ""))) return false;
  // Older seeded IDs may have since been linked to real faculty accounts.
  return !String(record?.userId || "").trim() && !String(record?.email || "").trim();
}

function isSeededNotice(record) {
  const title = String(record?.title || "").trim();
  const message = String(record?.message || "").trim();
  return (String(record?.id) === "1" && title === "Admissions Open" && message === "Admissions are open for new computer courses.")
    || (String(record?.id) === "2" && title === "Class Schedule" && message === "Please check your batch timetable for updated class timings.");
}

function normalizeData(value) {
  const source = value && typeof value === "object" ? value : {};
  const deletedStudentIds = new Set(
    Array.isArray(source._deletedStudentIds) ? source._deletedStudentIds.map(String) : []
  );
  const deletedRecordIds = Object.fromEntries(COLLECTIONS.map((field) => [
    field,
    new Set(Array.isArray(source._deletedRecordIds?.[field]) ? source._deletedRecordIds[field].map(String) : []),
  ]));
  const pruneRecords = (field, records, shouldRemove = () => false) => (Array.isArray(records) ? records : []).filter((record, index) => {
    const id = keyOf(record, index);
    if (deletedRecordIds[field].has(id)) return false;
    if (shouldRemove(record)) {
      deletedRecordIds[field].add(id);
      return false;
    }
    return true;
  });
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
  const courseRecords = pruneRecords("courses", source.courses, (course) => isTestRecord(course)
    || !hasRecordValue(course?.id) || !hasRecordValue(course?.name)).map((course) => {
    const name = String(course.name || "").trim() === "MS Office & Digital Productivity"
      ? "MS Office"
      : String(course.name || "").trim();
    const defaults = DEFAULT_ACADEMY_COURSES.find((item) => normalizeCourseName(item.name) === normalizeCourseName(name));
    return {
      ...course,
      id: String(course.id || defaults?.id || ""),
      name,
      duration: String(course.duration ?? defaults?.duration ?? ""),
      fee: normalizeCourseFee(course.fee, defaults?.fee ?? COURSE_FEE),
      seats: normalizeSeatCount(course.seats, defaults?.seats ?? 20),
      enrolled: normalizeSeatCount(course.enrolled, 0),
      available: course.available !== false,
    };
  });
  if (courseRecords.length) {
    for (const defaults of DEFAULT_ACADEMY_COURSES) {
      if (!courseRecords.some((course) => normalizeCourseName(course.name) === normalizeCourseName(defaults.name))) {
        const usedIds = new Set(courseRecords.map((course) => String(course.id)));
        let id = defaults.id;
        let suffix = 1;
        while (usedIds.has(id)) {
          id = `${defaults.id}-${suffix}`;
          suffix += 1;
        }
        courseRecords.push({ ...defaults, id });
      }
    }
  }
  const courseFor = (name) => getCourseRecord(name, courseRecords);
  const sessionById = new Map(sessions.map((session) => [session.id, session]));
  const batches = pruneRecords("batches", source.batches, (batch) =>
    SEEDED_BATCH_IDS.has(String(batch?.id || "")) || isTestRecord(batch)
      || !hasRecordValue(batch?.id) || !hasRecordValue(batch?.course)
  ).map((batch, index) => {
    const priorShift = String(batch.shift || "").trim().toLowerCase();
    const session = sessionById.get(batch.sessionId)
      || sessions.find((item) => item.name.toLowerCase() === priorShift)
      || sessions[index % sessions.length];
    return {
      ...batch,
      id: String(batch.id),
      course: String(batch.course || "").trim() === "MS Office & Digital Productivity"
        ? "MS Office"
        : String(batch.course || "").trim(),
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
  const sourceAdmissions = Array.isArray(source.admissions) ? source.admissions : [];
  const invalidAdmission = (admission) => isTestRecord(admission) || isKnownSamplePersonRecord(admission)
    || !hasRecordValue(admission?.id) || !hasRecordValue(admission?.name) || !hasRecordValue(admission?.course);
  const removedAdmissionIds = new Set(sourceAdmissions
    .filter((admission, index) => invalidAdmission(admission) || deletedRecordIds.admissions.has(keyOf(admission, index)))
    .map((admission) => String(admission?.id || ""))
    .filter(Boolean));
  const admissions = pruneRecords("admissions", sourceAdmissions, invalidAdmission).map((admission, index) => {
    const session = sessionForValue(admission.sessionId || admission.preferredSession || admission.batch || admission.preferredBatch, index);
    const legacyCourseName = String(admission.course || "").trim() === "MS Office & Digital Productivity" ? "MS Office" : admission.course;
    const catalogCourse = courseFor(legacyCourseName);
    return {
      ...admission,
      id: String(admission.id),
      name: sanitizePlainText(admission.name, 100),
      father: sanitizePlainText(admission.father || admission.guardianName || "", 100),
      email: sanitizePlainText(admission.email, 254).toLowerCase(),
      phone: sanitizePlainText(admission.phone, 18),
      notes: sanitizePlainText(admission.notes, 2000),
      qualification: sanitizePlainText(admission.qualification, 120),
      photoDataUrl: normalizeImageDataUrl(admission.photoDataUrl),
      avatarStyle: ["Male", "Female"].includes(admission.avatarStyle) ? admission.avatarStyle : "",
      readinessAnswers: cleanAnswers(admission.readinessAnswers),
      course: String(legacyCourseName || "").trim(),
      fee: normalizeCourseFee(catalogCourse?.fee ?? admission.fee, COURSE_FEE),
      status: String(admission.status || "New"),
      sessionId: session.id,
      batch: session.name,
      preferredBatch: session.name,
      days: SCHOOL_DAYS,
      time: session.time,
    };
  });
  const sourceStudents = Array.isArray(source.students) ? source.students : [];
  for (let index = 0; index < sourceStudents.length; index += 1) {
    const student = sourceStudents[index];
    const studentRecordId = keyOf(student, index);
    if (isTestRecord(student) || isKnownSamplePersonRecord(student) || !hasRecordValue(student?.id || student?.studentId)
      || !hasRecordValue(student?.name) || !hasRecordValue(student?.course)
      || removedAdmissionIds.has(String(student?.admissionId || ""))
      || deletedRecordIds.students.has(studentRecordId)) {
      const studentId = student?.id ?? student?.studentId;
      if (studentId !== undefined && studentId !== null) deletedStudentIds.add(String(studentId));
      deletedRecordIds.students.add(studentRecordId);
    }
  }
  const students = sourceStudents.filter((student, index) => !deletedRecordIds.students.has(keyOf(student, index))
    && hasRecordValue(student?.id || student?.studentId) && hasRecordValue(student?.name) && hasRecordValue(student?.course)
    && !isTestRecord(student) && !isKnownSamplePersonRecord(student)
    && !removedAdmissionIds.has(String(student?.admissionId || ""))).map((student, index) => {
    const originalBatch = student.batchId || student.batch;
    const hasDeletedBatch = deletedRecordIds.batches.has(String(originalBatch || ""));
    const actualBatch = hasDeletedBatch ? "Unassigned" : originalBatch;
    const batch = batches.find((item) => String(item.id) === String(actualBatch || ""));
    const session = sessionForValue(student.sessionId || batch?.sessionId || student.preferredBatch || actualBatch, index);
    const sessionValue = sessions.some((item) => item.id === actualBatch || item.name === actualBatch);
    const normalizedCourse = String(student.course || "").trim() === "MS Office & Digital Productivity"
      ? "MS Office"
      : String(student.course || "").trim();
    const catalogCourse = courseFor(normalizedCourse);
    const currentFee = normalizeCourseFee(catalogCourse?.fee ?? student.fee, COURSE_FEE);
    const rawHistory = Array.isArray(student.history) ? student.history : [];
    const history = rawHistory.filter((payment) => !isTestRecord(payment)).map((payment) => ({
      ...payment,
      id: String(payment.id || "Payment"),
      date: String(payment.date || ""),
      amount: normalizeCourseFee(payment.amount, currentFee),
    }));
    return {
      ...student,
      id: String(student.id || student.studentId),
      name: sanitizePlainText(student.name, 100),
      father: sanitizePlainText(student.father || student.guardianName || "", 100),
      email: sanitizePlainText(student.email, 254).toLowerCase(),
      phone: sanitizePlainText(student.phone, 18),
      photoDataUrl: normalizeImageDataUrl(student.photoDataUrl),
      avatarStyle: ["Male", "Female"].includes(student.avatarStyle) ? student.avatarStyle : "",
      course: normalizedCourse,
      fee: currentFee,
      batchId: hasDeletedBatch ? "" : student.batchId,
      batch: hasDeletedBatch
        ? "Unassigned"
        : student.batchId
          ? String(student.batchId)
        : batch?.id || (sessionValue || String(actualBatch || "").toLowerCase() === "evening" ? session.name : String(actualBatch || session.name)),
      qualification: sanitizePlainText(student.qualification, 120),
      dob: String(student.dob || ""),
      feeStatus: student.feeStatus === "Paid" && !(rawHistory.length && !history.length) ? "Paid" : "Due",
      history,
      sessionId: session.id,
      preferredBatch: session.name,
      days: SCHOOL_DAYS,
      time: session.time,
    };
  }).filter((student) => !deletedStudentIds.has(String(student.id ?? student.studentId))
    && !removedAdmissionIds.has(String(student.admissionId || "")));
  for (const course of courseRecords) {
    course.enrolled = students.filter((student) => [student.course, ...(Array.isArray(student.courses) ? student.courses : [])]
      .some((name) => normalizeCourseName(name) === normalizeCourseName(course.name))).length;
  }
  const teachers = pruneRecords("teachers", source.teachers, (teacher) => isSeededTeacher(teacher)
    || isTestRecord(teacher)
    || !hasRecordValue(teacher?.id) || !hasRecordValue(teacher?.name))
    .map((teacher) => {
    const assignedBatch = (Array.isArray(teacher.batch) ? teacher.batch.map((id) => String(id).trim()) : String(teacher.batch || "").split(",").map((id) => id.trim()))
      .filter((id) => id && !SEEDED_BATCH_IDS.has(id) && !deletedRecordIds.batches.has(id))
      .join(", ");
    const assignedBatchIds = assignedBatch.split(",").map((id) => id.trim()).filter(Boolean);
    const assignedTimes = [...new Set(batches
      .filter((batch) => assignedBatchIds.includes(String(batch.id)))
      .map((batch) => batch.time))];
    return {
      ...teacher,
      id: String(teacher.id),
      name: sanitizePlainText(teacher.name, 100),
      email: sanitizePlainText(teacher.email, 254).toLowerCase(),
      phone: sanitizePlainText(teacher.phone, 18),
      photoDataUrl: normalizeImageDataUrl(teacher.photoDataUrl),
      avatarStyle: ["Male", "Female"].includes(teacher.avatarStyle) ? teacher.avatarStyle : "",
      role: String(teacher.role || "Instructor"),
      courses: Array.isArray(teacher.courses)
        ? teacher.courses.map((course) => String(course || "").trim() === "MS Office & Digital Productivity" ? "MS Office" : String(course || "")).filter(Boolean)
        : [String(teacher.course || "").trim() === "MS Office & Digital Productivity" ? "MS Office" : String(teacher.course || "")].filter(Boolean),
      batch: assignedBatch,
      days: SCHOOL_DAYS,
      time: assignedTimes.length ? assignedTimes.join(" · ") : sessions[0].time,
      qualification: sanitizePlainText(teacher.qualification, 120),
      status: String(teacher.status || "Active"),
      reviewNotes: sanitizePlainText(teacher.reviewNotes, 2000),
    };
  });
  const attendanceRecords = Object.fromEntries(
    Object.entries(source.attendanceRecords && typeof source.attendanceRecords === "object" ? source.attendanceRecords : {})
      .flatMap(([groupId, records]) => {
        if (String(groupId).split("::").some((part) => SEEDED_BATCH_IDS.has(part) || deletedRecordIds.batches.has(part)) || isTestRecord({ id: groupId })) return [];
        const activeRecords = Object.fromEntries(
          Object.entries(records || {}).filter(([studentId, record]) => !LEGACY_SAMPLE_STUDENT_IDS.has(String(studentId))
            && !deletedStudentIds.has(String(studentId))
            && !deletedRecordIds.students.has(String(studentId)) && !isTestRecord({ id: studentId }) && !isTestRecord(record))
        );
        return Object.keys(activeRecords).length ? [[groupId, activeRecords]] : [];
      })
  );
  const studentEvaluations = Object.fromEntries(
    Object.entries(source.studentEvaluations && typeof source.studentEvaluations === "object" ? source.studentEvaluations : {})
      .filter(([studentId, evaluation]) => !LEGACY_SAMPLE_STUDENT_IDS.has(String(studentId))
        && !deletedStudentIds.has(String(studentId))
        && !deletedRecordIds.students.has(String(studentId))
        && !isTestRecord({ id: studentId }) && !isTestRecord(evaluation))
  );
  const syllabusProgress = Object.fromEntries(
    Object.entries(source.syllabusProgress && typeof source.syllabusProgress === "object" ? source.syllabusProgress : {})
      .filter(([batchId, progress]) => !SEEDED_BATCH_IDS.has(String(batchId))
        && !deletedRecordIds.batches.has(String(batchId))
        && !isTestRecord({ id: batchId }) && !isTestRecord(progress))
  );
  const notices = pruneRecords("notices", source.notices, (notice) => isSeededNotice(notice) || isTestRecord(notice)
    || !hasRecordValue(notice?.id) || !hasRecordValue(notice?.title) || !hasRecordValue(notice?.message));
  const assignments = pruneRecords("assignments", source.assignments, (assignment) => isTestRecord(assignment)
    || (assignment.targetType === "batch" && deletedRecordIds.batches.has(String(assignment.targetId || ""))));
  const profileEditRequests = pruneRecords("profileEditRequests", source.profileEditRequests, (request) => isTestRecord(request)
    || isKnownSamplePersonRecord(request)
    || !hasRecordValue(request?.id) || !hasRecordValue(request?.studentName)).map((request) => ({
    ...request,
    id: String(request.id),
    studentId: String(request.studentId || ""),
    userId: String(request.userId || ""),
    userEmail: String(request.userEmail || ""),
    requestedFather: String(request.requestedFather || ""),
    requestedPhone: String(request.requestedPhone || ""),
    reason: sanitizePlainText(request.reason, 2000),
    requestedPhotoDataUrl: normalizeImageDataUrl(request.requestedPhotoDataUrl),
    currentPhotoDataUrl: normalizeImageDataUrl(request.currentPhotoDataUrl),
    status: String(request.status || "New"),
  }));
  const profilePhotos = pruneRecords("profilePhotos", source.profilePhotos, isTestRecord).map((record) => ({
    ...record,
    id: sanitizePlainText(record.id || record.userId, 100),
    userId: sanitizePlainText(record.userId || record.id, 100),
    email: sanitizePlainText(record.email, 254).toLowerCase(),
    name: sanitizePlainText(record.name, 100),
    photoDataUrl: normalizeImageDataUrl(record.photoDataUrl),
    avatarStyle: ["Male", "Female"].includes(record.avatarStyle) ? record.avatarStyle : "",
    updatedAt: String(record.updatedAt || ""),
  }));
  return {
    ...Object.fromEntries(COLLECTIONS.map((key) => [key, Array.isArray(source[key]) ? source[key] : []])),
    admissions,
    students,
    notices,
    assignments,
    profileEditRequests,
    profilePhotos,
    batches,
    sessions,
    teachers,
    courses: courseRecords.map((course) => ({
      ...course,
      id: String(course.id || "COURSE"),
      name: String(course.name || "Course"),
      duration: String(course.duration || ""),
      fee: normalizeCourseFee(course.fee),
      seats: normalizeSeatCount(course.seats),
      enrolled: normalizeSeatCount(course.enrolled, 0),
      available: course.available !== false,
      ...(course.schedule ? { schedule: SCHOOL_DAYS } : {}),
    })),
    attendanceRecords,
    syllabusProgress,
    studentEvaluations,
    _storedFields: Array.isArray(source._storedFields) ? source._storedFields : Object.keys(source),
    _deletedStudentIds: [...deletedStudentIds],
    _deletedRecordIds: Object.fromEntries(COLLECTIONS.map((field) => [field, [...deletedRecordIds[field]]])),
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
        || JSON.stringify(parsed?.teachers || []) !== JSON.stringify(volatileData.teachers)
        || JSON.stringify(parsed?.notices || []) !== JSON.stringify(volatileData.notices)
        || JSON.stringify(parsed?.assignments || []) !== JSON.stringify(volatileData.assignments)
        || JSON.stringify(parsed?.profileEditRequests || []) !== JSON.stringify(volatileData.profileEditRequests)
        || JSON.stringify(parsed?.profilePhotos || []) !== JSON.stringify(volatileData.profilePhotos)
        || JSON.stringify(parsed?.attendanceRecords || {}) !== JSON.stringify(volatileData.attendanceRecords)
        || JSON.stringify(parsed?.syllabusProgress || {}) !== JSON.stringify(volatileData.syllabusProgress)
        || JSON.stringify(parsed?.studentEvaluations || {}) !== JSON.stringify(volatileData.studentEvaluations)
        || JSON.stringify(parsed?._deletedStudentIds || []) !== JSON.stringify(volatileData._deletedStudentIds)
        || JSON.stringify(parsed?._deletedRecordIds || {}) !== JSON.stringify(volatileData._deletedRecordIds);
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

function recordIdsForField(field, value) {
  if (COLLECTIONS.includes(field)) {
    return new Set((Array.isArray(value) ? value : []).map(keyOf));
  }
  return new Set();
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

function normalizeRole(role) {
  const value = String(role || "").trim().toLowerCase();
  if (["admin", "administrator"].includes(value)) return "admin";
  if (["teacher", "faculty", "instructor"].includes(value)) return "teacher";
  if (["student", "learner"].includes(value)) return "student";
  return "";
}

async function getRemoteRoleContext(supabase) {
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;
  if (!user?.id) return { role: "public", userId: "", email: "", batchIds: new Set(), courseNames: new Set(), studentIds: new Set() };
  if (remoteRoleContextCache.userId === user.id && remoteRoleContextCache.expiresAt > Date.now()) {
    return remoteRoleContextCache.value;
  }

  const { data: profile, error } = await supabase.from("profiles").select("id, role").eq("id", user.id).maybeSingle();
  if (error || profile?.id !== user.id) {
    return { role: "", userId: user.id, email: String(user.email || "").trim().toLowerCase(), batchIds: new Set(), courseNames: new Set(), studentIds: new Set() };
  }
  const role = normalizeRole(profile.role);
  const email = String(user.email || "").trim().toLowerCase();
  const data = volatileData;
  const linked = (record) => String(record?.userId || "") === user.id
    || (email && String(record?.email || "").trim().toLowerCase() === email);
  const teacher = role === "teacher" ? data.teachers.find(linked) : null;
  const courseNames = new Set((teacher?.courses || [teacher?.course]).filter(Boolean).map((name) => String(name).trim().toLowerCase()));
  const batchIds = new Set(String(teacher?.batch || "").split(",").map((id) => id.trim()).filter(Boolean));
  if (teacher && !batchIds.size && courseNames.size) {
    data.batches.filter((batch) => courseNames.has(String(batch.course || "").trim().toLowerCase())).forEach((batch) => batchIds.add(String(batch.id)));
  }
  const students = role === "teacher"
    ? data.students.filter((student) => batchIds.has(String(student.batchId || student.batch || "")) || courseNames.has(String(student.course || "").trim().toLowerCase()))
    : role === "student" ? data.students.filter(linked) : [];
  const value = {
    role,
    userId: user.id,
    email,
    batchIds,
    courseNames: role === "teacher" ? courseNames : new Set(students.map((student) => String(student.course || "").trim().toLowerCase()).filter(Boolean)),
    studentIds: new Set(students.map((student) => String(student.id || student.studentId || ""))),
  };
  remoteRoleContextCache = { userId: user.id, expiresAt: Date.now() + 15_000, value };
  return value;
}

function rowAllowedForRemoteSync(field, row, context) {
  if (context.role === "admin") return true;
  const payload = row.payload || {};
  if (context.role === "student") {
    if (field === "profileEditRequests") return payload.userId === context.userId;
    if (field === "admissions") return payload.status === "New" || payload.status === "Pending"
      ? payload.userId === context.userId || String(payload.email || "").trim().toLowerCase() === context.email
      : false;
    return false;
  }
  if (context.role !== "teacher") return false;
  if (field === "attendanceRecords") {
    const group = String(payload.groupId || "").split("::");
    return context.batchIds.has(group[1]) || context.studentIds.has(String(payload.studentId || row.record_id?.split("::").at(-1) || ""));
  }
  if (field === "syllabusProgress") return context.batchIds.has(String(row.record_id || ""));
  if (field === "studentEvaluations") return context.studentIds.has(String(row.record_id || ""));
  if (field === "assignments") return payload.authorId === context.userId;
  return false;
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
    const context = await getRemoteRoleContext(supabase);
    if (!context.role) return;
    for (const [field, value] of Object.entries(patch)) {
      if (!COLLECTIONS.includes(field) && !OBJECTS.includes(field)) continue;
      const rows = remoteRows(field, value)
        .filter((row) => rowAllowedForRemoteSync(field, row, context))
        .map((row) => ({ ...row, updated_at: new Date().toISOString() }));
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
          const result = await supabase.from("academy_records").select("record_id,payload").eq("record_type", type);
          if (result.error) throw result.error;
          const keep = new Set(rows.map((row) => row.record_id));
          const stale = (result.data || [])
            .filter((row) => rowAllowedForRemoteSync(field, { record_id: row.record_id, payload: row.payload }, context))
            .map((row) => row.record_id)
            .filter((id) => !keep.has(id));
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
  if (["teachers", "batches", "students"].some((field) => Object.hasOwn(patch, field))) {
    remoteRoleContextCache = { userId: "", expiresAt: 0, value: null };
  }
  const deletedRecordIds = Object.fromEntries(COLLECTIONS.map((field) => [
    field,
    new Set(current._deletedRecordIds?.[field] || []),
  ]));
  for (const field of COLLECTIONS) {
    if (!Object.hasOwn(patch, field)) continue;
    const previousIds = recordIdsForField(field, current[field]);
    const nextIds = recordIdsForField(field, patch[field]);
    for (const id of previousIds) {
      if (!nextIds.has(id)) deletedRecordIds[field].add(id);
    }
  }
  const next = normalizeData({
    ...current, ...patch,
    _deletedStudentIds: [
      ...new Set([
        ...current._deletedStudentIds,
        ...(Array.isArray(patch._deletedStudentIds) ? patch._deletedStudentIds.map(String) : []),
      ]),
    ],
    _deletedRecordIds: Object.fromEntries(COLLECTIONS.map((field) => [
      field,
      [...new Set([
        ...deletedRecordIds[field],
        ...(Array.isArray(patch._deletedRecordIds?.[field]) ? patch._deletedRecordIds[field].map(String) : []),
      ])],
    ])),
    _storedFields: [...new Set([...current._storedFields, ...Object.keys(patch)])],
  });
  const result = saveLocal(next);
  queueRemotePatch(Object.fromEntries(Object.keys(patch).map((field) => [field, next[field]])));
  return result;
}

const PROFILE_ROLE_ALIASES = {
  admin: "admin",
  administrator: "admin",
  teacher: "teacher",
  faculty: "teacher",
  instructor: "teacher",
  student: "student",
  learner: "student",
};

async function syncOwnProfilePhoto(role, userId, photoDataUrl, avatarStyle) {
  try {
    const { supabase, supabaseConfigured } = await getSupabaseModule();
    if (!supabaseConfigured) return { configured: false, synced: false };
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const sessionUser = sessionData?.session?.user;
    if (sessionError || !sessionUser?.id || String(sessionUser.id) !== userId) {
      return { configured: true, synced: false };
    }
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, role")
      .eq("id", userId)
      .maybeSingle();
    const profileRole = PROFILE_ROLE_ALIASES[String(profile?.role || "").trim().toLowerCase()];
    if (profileError || profile?.id !== userId || profileRole !== role) {
      return { configured: true, synced: false };
    }
    const { error } = await supabase.rpc("update_own_oxford_profile_photo", {
      p_photo_data_url: photoDataUrl,
      p_avatar_style: avatarStyle,
    });
    return { configured: true, synced: !error };
  } catch {
    return { configured: true, synced: false };
  }
}

async function syncOwnTeacherProfile(userId, email, profileDetails) {
  try {
    const { supabase, supabaseConfigured } = await getSupabaseModule();
    if (!supabaseConfigured) return { configured: false, synced: false };
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const sessionUser = sessionData?.session?.user;
    if (sessionError || !sessionUser?.id || String(sessionUser.id) !== userId) {
      return { configured: true, synced: false };
    }
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, role")
      .eq("id", userId)
      .maybeSingle();
    if (profileError || profile?.id !== userId || normalizeRole(profile.role) !== "teacher") {
      return { configured: true, synced: false };
    }
    const { error } = await supabase.rpc("update_own_oxford_teacher_profile", {
      p_profile: {
        ...profileDetails,
        email: String(email || sessionUser.email || "").trim().toLowerCase(),
      },
    });
    return { configured: true, synced: !error };
  } catch {
    return { configured: true, synced: false };
  }
}

export async function updateOwnTeacherProfile({ userId, email = "", name = "", phone = "", gender = "", qualification = "", designation = "", photoDataUrl = "", avatarStyle = "" } = {}) {
  const id = sanitizePlainText(userId, 100);
  const cleanEmail = sanitizePlainText(email, 254).toLowerCase();
  const cleanName = sanitizePlainText(name, 100);
  const cleanPhone = sanitizePlainText(phone, 18);
  const cleanGender = ["Male", "Female"].includes(gender) ? gender : "";
  const cleanQualification = sanitizePlainText(qualification, 120);
  const cleanDesignation = sanitizePlainText(designation, 80);
  const cleanPhoto = normalizeImageDataUrl(photoDataUrl);
  const cleanAvatar = ["Male", "Female"].includes(avatarStyle) ? avatarStyle : "";
  const validationErrors = [];
  if (!cleanName) validationErrors.push("Enter your name.");
  else if (String(name || "").length > 100 || containsControlCharacters(name)) validationErrors.push("Name must be 100 characters or fewer and contain no control characters.");
  if (String(phone || "").length > 18 || containsControlCharacters(phone)) validationErrors.push("Contact number must be 18 characters or fewer and contain no control characters.");
  if (cleanPhone) {
    const phoneDigits = cleanPhone.replace(/\D/g, "");
    if (!/^\+?[0-9\s()-]{10,18}$/.test(cleanPhone) || phoneDigits.length < 10 || phoneDigits.length > 15) {
      validationErrors.push("Enter a valid contact number with 10–15 digits.");
    }
  }
  if (!id) validationErrors.push("Your signed-in teacher account could not be verified.");
  if (String(qualification || "").length > 120 || containsControlCharacters(qualification)) {
    validationErrors.push("Qualification or notes must be 120 characters or fewer.");
  }
  if (String(designation || "").length > 80 || containsControlCharacters(designation)) {
    validationErrors.push("Designation must be 80 characters or fewer.");
  }
  if (gender && !cleanGender) validationErrors.push("Choose Male or Female, or leave gender not specified.");
  if (photoDataUrl && !cleanPhoto) validationErrors.push("Choose a supported compressed profile image.");
  if (validationErrors.length) return { validationErrors };

  const current = readLocal();
  const matchesTeacher = (teacher) => String(teacher.userId || "") === id
    || (cleanEmail && String(teacher.email || "").trim().toLowerCase() === cleanEmail);
  const linkedTeacher = current.teachers.find(matchesTeacher);
  const teacherId = linkedTeacher?.id || `FAC-${id}`;
  const nextTeacher = {
    ...linkedTeacher,
    id: teacherId,
    userId: id,
    email: cleanEmail,
    name: cleanName,
    phone: cleanPhone,
    gender: cleanGender,
    qualification: cleanQualification,
    role: cleanDesignation || "Instructor",
    photoDataUrl: cleanPhoto,
    avatarStyle: cleanAvatar,
  };
  const teachers = linkedTeacher
    ? current.teachers.map((teacher) => matchesTeacher(teacher) ? nextTeacher : teacher)
    : [...current.teachers, nextTeacher];
  const saved = saveLocal(normalizeData({
    ...current,
    teachers,
    _storedFields: [...new Set([...current._storedFields, "teachers"])],
  }));
  const syncPromise = syncOwnTeacherProfile(id, cleanEmail, {
    name: cleanName,
    phone: cleanPhone,
    gender: cleanGender,
    qualification: cleanQualification,
    designation: cleanDesignation || "Instructor",
    photoDataUrl: cleanPhoto,
    avatarStyle: cleanAvatar,
  });
  return { data: saved.data, persisted: saved.persisted, syncPromise };
}

export async function updateOwnProfilePhoto({ role, userId, email = "", name = "", photoDataUrl = "", avatarStyle = "" } = {}) {
  const roleKey = PROFILE_ROLE_ALIASES[String(role || "").trim().toLowerCase()];
  const id = sanitizePlainText(userId, 100);
  const cleanEmail = sanitizePlainText(email, 254).toLowerCase();
  const cleanName = sanitizePlainText(name, 100);
  const cleanPhoto = normalizeImageDataUrl(photoDataUrl);
  const cleanAvatar = ["Male", "Female"].includes(avatarStyle) ? avatarStyle : "";
  if (!id || !roleKey || (photoDataUrl && !cleanPhoto)) {
    return { error: "The profile photo could not be saved. Choose a supported image or avatar and try again." };
  }

  const current = readLocal();
  let saved;
  if (roleKey === "student" || roleKey === "teacher") {
    const field = roleKey === "student" ? "students" : "teachers";
    const match = (record) => String(record.userId || "") === id
      || (cleanEmail && String(record.email || "").trim().toLowerCase() === cleanEmail);
    const index = current[field].findIndex(match);
    if (index < 0) return { error: "No linked academy profile was found for this account." };
    const records = current[field].map((record, recordIndex) => recordIndex === index
      ? { ...record, photoDataUrl: cleanPhoto, avatarStyle: cleanAvatar }
      : record);
    saved = saveAdminData({ [field]: records });
  } else {
    const profileRecord = {
      id,
      userId: id,
      email: cleanEmail,
      name: cleanName,
      photoDataUrl: cleanPhoto,
      avatarStyle: cleanAvatar,
      updatedAt: new Date().toISOString(),
    };
    const profiles = current.profilePhotos.filter((record) => String(record.userId || record.id) !== id);
    saved = saveAdminData({ profilePhotos: [profileRecord, ...profiles] });
  }

  const remote = await syncOwnProfilePhoto(roleKey, id, cleanPhoto, cleanAvatar);
  return { data: saved.data, persisted: saved.persisted, ...remote };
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
    remote._deletedRecordIds = Object.fromEntries(COLLECTIONS.map((field) => [
      field,
      [...(tombstones[field.slice(0, -1)] || [])],
    ]));
    // Keep local-only records, but prefer the remote version of records already synced.
    const local = readLocal();
    const merged = {
      ...remote,
      ...local,
      _storedFields: [...new Set([...remote._storedFields, ...local._storedFields])],
      _deletedRecordIds: Object.fromEntries(COLLECTIONS.map((field) => [
        field,
        [...new Set([...(remote._deletedRecordIds[field] || []), ...(local._deletedRecordIds?.[field] || [])])],
      ])),
    };
    const locallyDeletedStudents = new Set(local._deletedStudentIds);
    for (const field of COLLECTIONS) {
      const remoteIds = new Set(remote[field].map((item, index) => keyOf(item, index)));
      const type = field.slice(0, -1);
      const deletedIds = new Set([
        ...(tombstones[type] || []),
        ...(local._deletedRecordIds?.[field] || []),
      ]);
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
    remoteRoleContextCache = { userId: "", expiresAt: 0, value: null };
    queueRemotePatch(Object.fromEntries([...COLLECTIONS, ...OBJECTS].map((field) => [field, normalized[field]])));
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

export function deleteBatchRecord(batchId) {
  const id = String(batchId || "");
  const current = readLocal();
  const batch = current.batches.find((record) => String(record.id) === id);
  if (!batch) return { deleted: false, data: current };

  const affectedStudents = current.students.filter((student) =>
    String(student.batchId || student.batch || "") === id
  );
  const students = current.students.map((student) =>
    String(student.batchId || student.batch || "") === id
      ? { ...student, batchId: "", batch: "Unassigned" }
      : student
  );
  const teachers = current.teachers.map((teacher) => {
    const assignments = String(teacher.batch || "").split(",").map((value) => value.trim()).filter(Boolean);
    return assignments.includes(id)
      ? { ...teacher, batch: assignments.filter((value) => value !== id).join(", ") }
      : teacher;
  });
  const attendanceRecords = Object.fromEntries(Object.entries(current.attendanceRecords).filter(([key]) =>
    !String(key).split("::").includes(id)
  ));
  const syllabusProgress = Object.fromEntries(Object.entries(current.syllabusProgress).filter(([key]) => String(key) !== id));
  const assignments = current.assignments.filter((item) =>
    !(item.targetType === "batch" && String(item.targetId || "") === id)
  );
  const result = saveAdminData({
    batches: current.batches.filter((record) => String(record.id) !== id),
    students,
    teachers,
    attendanceRecords,
    syllabusProgress,
    assignments,
  });
  return {
    deleted: true,
    batch,
    unassignedStudentIds: affectedStudents.map((student) => String(student.id ?? student.studentId)),
    data: result.data,
    persisted: result.persisted,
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
  const decisionAt = new Date().toISOString();
  const admissions = current.admissions.map((record) =>
    String(record.id) === id ? {
      ...record,
      status,
      decisionAt,
      rejectedAt: status === "Rejected" || status === "Revoked" ? decisionAt : "",
    } : record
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
  const current = readLocal();
  const clean = {
    name: sanitizePlainText(details?.name, 100),
    father: sanitizePlainText(details?.father, 100),
    email: sanitizePlainText(details?.email, 254).toLowerCase(),
    userId: sanitizePlainText(details?.userId, 100),
    phone: sanitizePlainText(details?.phone, 18),
    dob: sanitizePlainText(details?.dob, 10),
    gender: ["Male", "Female"].includes(details?.gender) ? details.gender : "",
    photoDataUrl: normalizeImageDataUrl(details?.photoDataUrl),
    avatarStyle: ["Male", "Female"].includes(details?.avatarStyle) ? details.avatarStyle : "",
    course: sanitizePlainText(details?.course, 120),
    courseTitle: sanitizePlainText(details?.courseTitle, 120),
    fee: normalizeCourseFee(details?.fee),
    qualification: sanitizePlainText(details?.qualification, 120),
    notes: sanitizePlainText(details?.notes, 2000),
    sessionId: sanitizePlainText(details?.sessionId, 100),
    batch: sanitizePlainText(details?.batch, 120),
    preferredBatch: sanitizePlainText(details?.preferredBatch, 120),
    readinessPercent: Number.isFinite(Number(details?.readinessPercent)) ? Math.max(0, Math.min(100, Number(details.readinessPercent))) : null,
    readinessStatus: sanitizePlainText(details?.readinessStatus, 60),
    skillLevel: sanitizePlainText(details?.skillLevel, 60),
    skillLevelAssessment: sanitizePlainText(details?.skillLevelAssessment, 500),
    prerequisiteCourse: sanitizePlainText(details?.prerequisiteCourse, 120),
    advanced: Boolean(details?.advanced),
    answerScores: details?.answerScores && typeof details.answerScores === "object" ? details.answerScores : {},
    readinessQuestions: Array.isArray(details?.readinessQuestions) ? details.readinessQuestions.slice(0, 3).map((question) => ({
      id: sanitizePlainText(question?.id, 80), prompt: sanitizePlainText(question?.prompt, 300),
    })) : [],
    readinessAnswers: cleanAnswers(details?.readinessAnswers),
  };
  const selectedSession = current.sessions.find((session) => session.id === clean.sessionId)
    || DEFAULT_ACADEMY_SESSIONS.find((session) => session.id === clean.sessionId);
  const validationErrors = validateAdmissionDetails(clean, selectedSession);
  if (clean.readinessPercent === null || clean.readinessQuestions.length !== 3
    || clean.readinessQuestions.some((question) => !clean.readinessAnswers[question.id] || clean.readinessAnswers[question.id].length < 12)) {
    validationErrors.push("Complete all three written readiness answers before submitting.");
  }
  if (validationErrors.length) return { validationErrors };
  const now = new Date();
  const date = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  const request = {
    ...clean,
    id: "ADM-" + now.getTime() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
    date, submittedAt: now.toISOString(), submittedAtLabel: now.toLocaleString("en-PK"), status: "New",
  };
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

export function createProfileEditRequest(details) {
  const current = readLocal();
  const userId = sanitizePlainText(details?.userId, 100);
  const pending = current.profileEditRequests.find((request) =>
    userId && request.userId === userId && ["New", "Under Review"].includes(request.status)
  );
  if (pending) return { request: pending, duplicate: true, persisted: true };

  const now = new Date();
  const request = {
    userId,
    userEmail: sanitizePlainText(details?.userEmail, 254).toLowerCase(),
    studentId: sanitizePlainText(details?.studentId, 100),
    studentName: sanitizePlainText(details?.studentName, 100),
    currentFather: sanitizePlainText(details?.currentFather, 100),
    currentPhone: sanitizePlainText(details?.currentPhone, 18),
    requestedFather: sanitizePlainText(details?.requestedFather, 100),
    requestedPhone: sanitizePlainText(details?.requestedPhone, 18),
    currentGender: ["Male", "Female"].includes(details?.currentGender) ? details.currentGender : "",
    currentPhotoDataUrl: normalizeImageDataUrl(details?.currentPhotoDataUrl),
    requestedPhotoDataUrl: normalizeImageDataUrl(details?.requestedPhotoDataUrl),
    currentAvatarStyle: ["Male", "Female"].includes(details?.currentAvatarStyle) ? details.currentAvatarStyle : "",
    requestedAvatarStyle: ["Male", "Female"].includes(details?.requestedAvatarStyle) ? details.requestedAvatarStyle : "",
    reason: sanitizePlainText(details?.reason, 2000),
    id: `PROFILE-${now.getTime()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    submittedAt: now.toISOString(),
    status: "New",
  };
  const result = saveAdminData({ profileEditRequests: [request, ...current.profileEditRequests] });
  return { request: result.data.profileEditRequests.find((item) => item.id === request.id) || request, duplicate: false, persisted: result.persisted };
}

export function subscribeAdminData(onChange) {
  if (typeof window === "undefined") return () => {};
  const notifyChange = () => onChange(readLocal());
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) {
        remoteRoleContextCache = { userId: "", expiresAt: 0, value: null };
        notifyChange();
      }
    };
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
