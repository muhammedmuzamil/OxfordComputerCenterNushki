
import React, { useEffect, useMemo, useRef, useState } from "react";
import academyLogo from "../assets/oxford-crest-transparent.png";
import PersonAvatar from "../components/PersonAvatar";
import ProfilePhotoPicker from "../components/ProfilePhotoPicker";
import PortalDashboardHeader, { PortalDashboardFooter, PortalSearch } from "../components/PortalDashboardChrome";
import PortalIcon from "../components/PortalIcon";
import RoleAssistant from "../components/RoleAssistant";
import MiniBarChart from "../components/MiniBarChart";
import { compressProfileImage } from "../lib/media";
import { batchMatchesGender, sessionMatchesGender } from "../lib/sessionAudience";
import {
  ACADEMY_LAB_NAME,
  DEFAULT_ACADEMY_COURSES,
  DEFAULT_ACADEMY_SESSIONS,
  formatSessionTime,
  getCourseFee,
  getCourseRecord,
  hasStoredAdminDataField,
  ensureAdminDataReady,
  deleteBatchRecord,
  createCustomCourse,
  deleteCustomCourse,
  deleteStudentRecord,
  loadAdminData,
  revokeAdmissionEnrollment,
  saveAdminData,
  updateOwnProfilePhoto,
  subscribeAdminData,
} from "../lib/admissionsStore";

const COURSE_FEE = 1000;
const SCHOOL_DAYS = "Monday to Friday";
const DEFAULT_SESSION_TIME = formatSessionTime(DEFAULT_ACADEMY_SESSIONS[0]);

function toLocalDateISO(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// These are the academy's editable reference courses, not student or faculty samples.
const initialCourses = DEFAULT_ACADEMY_COURSES.map((course) => ({ ...course }));

const tabs = [
  { id: "overview", label: "Overview", icon: "overview" },
  { id: "students", label: "Students & Fees", icon: "students" },
  { id: "batches", label: "Batches & Attendance", icon: "calendar" },
  { id: "teachers", label: "Faculty", icon: "teachers" },
  { id: "courses", label: "Courses & Notices", icon: "courses" },
];

const statusStyles = {
  New: "bg-blue-50 text-blue-700 border-blue-100",
  Pending: "bg-blue-50 text-blue-700 border-blue-100",
  "Under Review": "bg-amber-50 text-amber-700 border-amber-100",
  Approved: "bg-emerald-50 text-emerald-700 border-emerald-100",
  Waitlisted: "bg-purple-50 text-purple-700 border-purple-100",
  Rejected: "bg-rose-50 text-rose-700 border-rose-100",
  Revoked: "bg-slate-100 text-slate-700 border-slate-200",
  Paid: "bg-emerald-50 text-emerald-700 border-emerald-100",
  Due: "bg-rose-50 text-rose-700 border-rose-100",
  Present: "bg-emerald-50 text-emerald-700 border-emerald-100",
  Absent: "bg-rose-50 text-rose-700 border-rose-100",
  Late: "bg-amber-50 text-amber-700 border-amber-100",
  Excused: "bg-sky-50 text-sky-700 border-sky-100",
  Active: "bg-emerald-50 text-emerald-700 border-emerald-100",
  "On Leave": "bg-amber-50 text-amber-700 border-amber-100",
  Archived: "bg-slate-100 text-slate-600 border-slate-200",
};

function textValue(value, fallback = "") {
  return value === undefined || value === null ? fallback : String(value);
}

function recordList(value) {
  return Array.isArray(value) ? value.filter((record) => record && typeof record === "object" && !Array.isArray(record)) : [];
}

function hasText(value) {
  return typeof value === "string" ? value.trim().length > 0 : value !== undefined && value !== null && String(value).trim().length > 0;
}

// The shared store validates collection shapes, while older local/remote records
// can still omit individual fields. Normalize the dashboard's render contract at
// its boundary so legacy records cannot crash the admin view.
function normalizeDashboardData(value) {
  const source = value && typeof value === "object" ? value : {};
  const sessions = DEFAULT_ACADEMY_SESSIONS.map((defaults) => {
    const saved = recordList(source.sessions).find((session) => session.id === defaults.id) || {};
    const session = {
      ...saved,
      ...defaults,
      startTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(saved.startTime || "") ? saved.startTime : defaults.startTime,
      endTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(saved.endTime || "") ? saved.endTime : defaults.endTime,
    };
    return { ...session, time: formatSessionTime(session) };
  });
  const sessionById = new Map(sessions.map((session) => [session.id, session]));
  const batches = recordList(source.batches).filter((batch) => hasText(batch.id) && hasText(batch.course)).map((batch, index) => {
    const session = sessionById.get(batch.sessionId) || sessions[index % sessions.length];
    return {
      ...batch,
      id: textValue(batch.id),
      course: textValue(batch.course),
      room: ACADEMY_LAB_NAME,
      sessionId: session.id,
      sessionName: session.name,
      days: SCHOOL_DAYS,
      shift: session.name,
      time: session.time,
      capacity: Number(batch.capacity || 0),
      enrolled: Number(batch.enrolled || 0),
    };
  });
  const getSession = (value, index = 0) => {
    const text = String(value || "").trim().toLowerCase();
    const direct = sessions.find((session) => session.id.toLowerCase() === text || session.name.toLowerCase() === text);
    if (direct) return direct;
    const matchedBatch = batches.find((batch) => batch.id === String(value || ""));
    return matchedBatch ? sessionById.get(matchedBatch.sessionId) : sessions[index % sessions.length];
  };
  const courses = recordList(source.courses).filter((course) => hasText(course.id) && hasText(course.name)).map((course) => ({
    ...course,
    id: textValue(course.id),
    name: textValue(course.name === "MS Office & Digital Productivity" ? "MS Office" : course.name),
    duration: textValue(course.duration),
    fee: Number.isFinite(Number(course.fee)) && Number(course.fee) >= 0 ? Number(course.fee) : COURSE_FEE,
    seats: Number.isFinite(Number(course.seats)) && Number(course.seats) >= 0 ? Math.floor(Number(course.seats)) : 20,
    enrolled: Number.isFinite(Number(course.enrolled)) && Number(course.enrolled) >= 0 ? Math.floor(Number(course.enrolled)) : 0,
    available: course.available !== false,
  }));
  for (const defaultCourse of initialCourses) {
    if (!courses.some((course) => getCourseRecord(defaultCourse.name, [course]))) {
      const usedIds = new Set(courses.map((course) => String(course.id)));
      let id = defaultCourse.id;
      let suffix = 1;
      while (usedIds.has(id)) {
        id = `${defaultCourse.id}-${suffix}`;
        suffix += 1;
      }
      courses.push({ ...defaultCourse, id });
    }
  }
  const students = recordList(source.students).filter((student) => hasText(student.id || student.studentId) && hasText(student.name) && hasText(student.course)).map((student, index) => {
    const actualBatch = student.batchId || student.batch;
    const batch = batches.find((item) => item.id === String(actualBatch || ""));
    const session = getSession(student.sessionId || batch?.sessionId || student.preferredBatch || actualBatch, index);
    return {
      ...student,
      id: textValue(student.id || student.studentId),
      name: textValue(student.name),
      father: textValue(student.father || student.guardianName),
      phone: textValue(student.phone),
      course: textValue(student.course),
      batch: textValue(student.batch || student.batchId || batch?.id || session.name),
      sessionId: session.id,
      preferredBatch: session.name,
      qualification: textValue(student.qualification),
      dob: textValue(student.dob),
      fee: getCourseFee(student.course, courses, Number(student.fee) || COURSE_FEE),
      feeStatus: student.feeStatus === "Paid" ? "Paid" : "Due",
      history: recordList(student.history).map((payment) => ({
        ...payment,
        id: textValue(payment.id, "Payment"),
        date: textValue(payment.date),
        amount: Number.isFinite(Number(payment.amount)) ? Number(payment.amount) : getCourseFee(student.course, courses),
      })),
    };
  });
  const admissions = recordList(source.admissions).filter((applicant) => hasText(applicant.id) && hasText(applicant.name) && hasText(applicant.course)).map((applicant, index) => {
    const session = getSession(applicant.sessionId || applicant.preferredSession || applicant.batch || applicant.preferredBatch, index);
    return {
      ...applicant,
      id: textValue(applicant.id),
      name: textValue(applicant.name),
      father: textValue(applicant.father || applicant.guardianName),
      phone: textValue(applicant.phone),
      course: textValue(applicant.course),
      fee: getCourseFee(applicant.course, courses, Number(applicant.fee) || COURSE_FEE),
      batch: session.name,
      sessionId: session.id,
      preferredBatch: session.name,
      qualification: textValue(applicant.qualification),
      status: textValue(applicant.status, "New"),
    };
  });
  const teachers = recordList(source.teachers).filter((teacher) => hasText(teacher.id) && hasText(teacher.name)).map((teacher) => ({
      ...teacher,
      id: textValue(teacher.id),
      name: textValue(teacher.name),
      phone: textValue(teacher.phone),
      role: textValue(teacher.role, "Instructor"),
      courses: Array.isArray(teacher.courses)
        ? teacher.courses.map((course) => textValue(course)).filter(Boolean)
        : [textValue(teacher.course)].filter(Boolean),
      batch: Array.isArray(teacher.batch) ? teacher.batch.map((item) => textValue(item)).join(", ") : textValue(teacher.batch),
      days: SCHOOL_DAYS,
      time: textValue(teacher.time, DEFAULT_SESSION_TIME),
      qualification: textValue(teacher.qualification),
      status: textValue(teacher.status, "Active"),
      reviewNotes: textValue(teacher.reviewNotes),
    }));
  for (const course of courses) {
    course.enrolled = students.filter((student) => getCourseRecord(course.name, [
      { name: student.course },
      ...(Array.isArray(student.courses) ? student.courses.map((name) => ({ name })) : []),
    ])).length;
  }

  return {
    students,
    admissions,
    batches,
    sessions,
    teachers,
    courses,
    notices: recordList(source.notices).filter((notice) => hasText(notice.id) && hasText(notice.title) && hasText(notice.message)).map((notice) => ({
      ...notice,
      id: textValue(notice.id),
      title: textValue(notice.title),
      message: textValue(notice.message),
      date: textValue(notice.date),
    })),
    profileEditRequests: recordList(source.profileEditRequests).filter((request) => hasText(request.id) && hasText(request.studentName)).map((request) => ({
      ...request,
      id: textValue(request.id),
      studentId: textValue(request.studentId),
      userId: textValue(request.userId),
      userEmail: textValue(request.userEmail),
      studentName: textValue(request.studentName),
      currentFather: textValue(request.currentFather),
      currentPhone: textValue(request.currentPhone),
      requestedFather: textValue(request.requestedFather),
      requestedPhone: textValue(request.requestedPhone),
      reason: textValue(request.reason),
      status: textValue(request.status, "New"),
      submittedAt: textValue(request.submittedAt),
    })),
    profilePhotos: recordList(source.profilePhotos).filter((record) => hasText(record.id || record.userId)).map((record) => ({
      ...record,
      id: textValue(record.id || record.userId),
      userId: textValue(record.userId || record.id),
      email: textValue(record.email).toLowerCase(),
      name: textValue(record.name),
      photoDataUrl: textValue(record.photoDataUrl),
      avatarStyle: ["Male", "Female"].includes(record.avatarStyle) ? record.avatarStyle : "",
    })),
    attendanceRecords: source.attendanceRecords && typeof source.attendanceRecords === "object" && !Array.isArray(source.attendanceRecords)
      ? source.attendanceRecords
      : {},
  };
}

function studentFeeAmount(student, courses) {
  return getCourseFee(student?.course, courses, Number(student?.fee) || COURSE_FEE);
}

function getAttendanceRows(attendanceRecords, students, dateFilter = "All", batchFilter = "All") {
  return Object.entries(attendanceRecords || {}).flatMap(([key, records]) => {
    const [date, batchId] = key.split("::");
    if ((dateFilter !== "All" && date !== dateFilter) || (batchFilter !== "All" && batchId !== batchFilter)) return [];
    return Object.entries(records || {}).flatMap(([studentId, record]) => {
      const student = students.find((item) => item.id === studentId);
      if (!student || !["Present", "Absent", "Late", "Excused"].includes(record?.status)) return [];
      return [{
        id: `${key}::${studentId}`,
        studentId,
        recordKey: key,
        date,
        name: student.name,
        batch: batchId,
        status: record.status,
      }];
    });
  });
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${
        statusStyles[status] || "bg-slate-100 text-slate-600 border-slate-200"
      }`}
    >
      {status}
    </span>
  );
}

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <p className="mb-1 text-[11px] font-black uppercase tracking-[0.2em] text-cyan-600">
            {eyebrow}
          </p>
        )}
        <h2 className="text-2xl font-black tracking-tight text-slate-900">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

function Modal({ title, subtitle, onClose, children, wide = false }) {
  return (
    <div
      className="admin-modal-backdrop fixed inset-0 z-50 flex animate-[backdropIn_.18s_ease-out] items-end justify-center bg-[#061a35]/65 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`admin-modal animate-[modalIn_.25s_ease-out] max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px] ${
          wide ? "max-w-2xl" : "max-w-lg"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="admin-modal-header sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white/95 px-6 py-5 backdrop-blur">
          <div>
            <h3 className="text-lg font-black text-slate-900">{title}</h3>
            {subtitle && (
              <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-lg text-slate-600 transition hover:bg-slate-200"
            aria-label="Close modal"
          >
            ×
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100";

function InfoCell({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-bold text-slate-800">
        {value || "—"}
      </p>
    </div>
  );
}

function KpiCard({ title, value, subtitle, icon, tone, onClick }) {
  const tones = {
    navy: "bg-[#082B59] text-white",
    gold: "bg-[#F5B91B] text-[#082B59]",
    cyan: "bg-[#16B8E8] text-[#082B59]",
    light: "bg-white text-[#082B59] border border-slate-200",
  };

  return (
    <button
      onClick={onClick}
      className={`group relative min-w-0 overflow-hidden rounded-[22px] p-5 text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl ${tones[tone]}`}
    >
      <div className="absolute -right-5 -top-7 h-28 w-28 rounded-full bg-white/10 transition duration-500 group-hover:scale-125" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold opacity-75">{title}</p>
          <p className="mt-3 text-3xl font-black tracking-tight">{value}</p>
          <p className="mt-1 text-xs opacity-70">{subtitle}</p>
        </div>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15 text-xl">
          <PortalIcon name={icon} size={21} />
        </span>
      </div>
      <p className="relative mt-5 text-xs font-bold opacity-80">
        View details <span className="inline-block transition group-hover:translate-x-1">→</span>
      </p>
    </button>
  );
}

function EmptyState({ title, message }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-12 text-center">
      <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white text-cyan-700 shadow-sm"><PortalIcon name="overview" size={22} /></div>
      <p className="font-bold text-slate-700">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{message}</p>
    </div>
  );
}

export default function AdminDashboard({
  user = null,
  profile = null,
  onSignOut,
  isSigningOut = false,
  signOutError = "",
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [sharedData] = useState(() => normalizeDashboardData(loadAdminData()));
  const [students, setStudents] = useState(sharedData.students);
  const [admissions, setAdmissions] = useState(sharedData.admissions);
  const [batches, setBatches] = useState(sharedData.batches);
  const [sessions, setSessions] = useState(sharedData.sessions.length ? sharedData.sessions : DEFAULT_ACADEMY_SESSIONS);
  const [teachers, setTeachers] = useState(sharedData.teachers);
  const [courses, setCourses] = useState(sharedData.courses);
  const [attendanceRecords, setAttendanceRecords] = useState(sharedData.attendanceRecords);
  const [notices, setNotices] = useState(sharedData.notices);
  const [profileEditRequests, setProfileEditRequests] = useState(sharedData.profileEditRequests);
  const [profilePhotos, setProfilePhotos] = useState(sharedData.profilePhotos);

  const [globalSearch, setGlobalSearch] = useState("");
  const [sectionSearch, setSectionSearch] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [feeFilter, setFeeFilter] = useState("All");
  const [courseFilter, setCourseFilter] = useState("All");
  const [admissionFilter, setAdmissionFilter] = useState("All");
  const [teacherSearch, setTeacherSearch] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("All");
  const [attendanceDate, setAttendanceDate] = useState(toLocalDateISO());
  const [attendanceBatch, setAttendanceBatch] = useState("All");
  const [batchView, setBatchView] = useState("Batches");

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedAdmission, setSelectedAdmission] = useState(null);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [modal, setModal] = useState(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [actionNotice, setActionNotice] = useState(null);
  const [courseForm, setCourseForm] = useState({ id: "", name: "", fee: String(COURSE_FEE), seats: "20" });
  const [courseFormError, setCourseFormError] = useState("");
  const [newCourseForm, setNewCourseForm] = useState({ name: "", duration: "", fee: String(COURSE_FEE), seats: "20" });
  const [newCourseError, setNewCourseError] = useState("");
  const [studentFormError, setStudentFormError] = useState("");
  const [admissionRecommendation, setAdmissionRecommendation] = useState("");
  const [profilePhotoError, setProfilePhotoError] = useState("");
  const [adminPhotoForm, setAdminPhotoForm] = useState({ photoDataUrl: "", avatarStyle: "" });
  const [adminPhotoMessage, setAdminPhotoMessage] = useState("");
  const [adminPhotoBusy, setAdminPhotoBusy] = useState(false);
  const [admissionExpiryNow, setAdmissionExpiryNow] = useState(() => Date.now());
  const approvalLocks = useRef(new Set());
  const studentIdSequence = useRef(students.length);
  const [noticeForm, setNoticeForm] = useState({ title: "", message: "" });
  const [studentForm, setStudentForm] = useState({
    name: "",
    father: "",
    phone: "",
    email: "",
    gender: "",
    photoDataUrl: "",
    avatarStyle: "",
    course: "Basic Computer",
    batch: "",
    qualification: "Matric",
    fee: String(COURSE_FEE),
  });
  const [studentPhotoForm, setStudentPhotoForm] = useState({ photoDataUrl: "", avatarStyle: "" });
  const [teacherForm, setTeacherForm] = useState({
    name: "",
    email: "",
    phone: "",
    gender: "",
    photoDataUrl: "",
    avatarStyle: "",
    role: "Instructor",
    course: "Basic Computer",
    batch: "",
    days: SCHOOL_DAYS,
    time: DEFAULT_SESSION_TIME,
    qualification: "",
    status: "Active",
    reviewRating: 5,
    reviewNotes: "",
  });
  const [teacherReviewForm, setTeacherReviewForm] = useState({
    name: "",
    email: "",
    phone: "",
    gender: "",
    photoDataUrl: "",
    avatarStyle: "",
    role: "Instructor",
    course: "Basic Computer",
    batch: "",
    days: SCHOOL_DAYS,
    time: DEFAULT_SESSION_TIME,
    qualification: "",
    status: "Active",
    reviewRating: 5,
    reviewNotes: "",
  });
  const [batchForm, setBatchForm] = useState({
    id: "",
    course: "Basic Computer",
    room: ACADEMY_LAB_NAME,
    sessionId: "boys-1",
    days: SCHOOL_DAYS,
    time: DEFAULT_SESSION_TIME,
    capacity: "20",
  });
  const [sessionForm, setSessionForm] = useState(() => DEFAULT_ACADEMY_SESSIONS.map(({ id, startTime, endTime }) => ({ id, startTime, endTime })));
  const [sessionFormError, setSessionFormError] = useState("");

  useEffect(() => {
    if (!modal) return undefined;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setModal(null);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [modal]);

  useEffect(() => {
    let active = true;
    ensureAdminDataReady().then(() => {
      if (!active) return;
      const defaults = {};
      if (!hasStoredAdminDataField("sessions")) defaults.sessions = sessions;
      if (!hasStoredAdminDataField("batches")) defaults.batches = batches;
      if (!hasStoredAdminDataField("teachers")) defaults.teachers = teachers;
      if (!hasStoredAdminDataField("courses")) defaults.courses = courses;
      if (!hasStoredAdminDataField("notices")) defaults.notices = notices;
      if (!hasStoredAdminDataField("profileEditRequests")) defaults.profileEditRequests = profileEditRequests;
      if (Object.keys(defaults).length) saveAdminData(defaults);
    });
    return () => { active = false; };
  }, [batches, sessions, teachers, courses, notices, profileEditRequests]);

  useEffect(() => subscribeAdminData((data) => {
    const safeData = normalizeDashboardData(data);
    setAdmissions(safeData.admissions);
    setStudents(safeData.students);
    setBatches(safeData.batches);
    setSessions(safeData.sessions);
    setTeachers(safeData.teachers);
    setCourses(safeData.courses);
    setNotices(safeData.notices);
    setProfileEditRequests(safeData.profileEditRequests);
    setProfilePhotos(safeData.profilePhotos);
    setAttendanceRecords(safeData.attendanceRecords);
  }), []);

  useEffect(() => {
    const timer = window.setInterval(() => setAdmissionExpiryNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  function applyDataSnapshot(data) {
    const safeData = normalizeDashboardData(data);
    setAdmissions(safeData.admissions);
    setStudents(safeData.students);
    setBatches(safeData.batches);
    setSessions(safeData.sessions);
    setTeachers(safeData.teachers);
    setCourses(safeData.courses);
    setNotices(safeData.notices);
    setProfileEditRequests(safeData.profileEditRequests);
    setProfilePhotos(safeData.profilePhotos);
    setAttendanceRecords(safeData.attendanceRecords);
  }

  const adminUserId = String(user?.id || profile?.id || "");
  const adminEmail = String(user?.email || profile?.email || "").trim().toLowerCase();
  const adminName = String(profile?.full_name || user?.user_metadata?.full_name || user?.user_metadata?.name || adminEmail || "Administrator");
  const ownPhotoRecord = profilePhotos.find((record) => String(record.userId || record.id) === adminUserId
    || (adminEmail && String(record.email || "").trim().toLowerCase() === adminEmail));

  function openAdminProfile() {
    setAdminPhotoForm({ photoDataUrl: ownPhotoRecord?.photoDataUrl || "", avatarStyle: ownPhotoRecord?.avatarStyle || "" });
    setAdminPhotoMessage("");
    setProfilePhotoError("");
    setModal("adminProfile");
  }

  async function saveAdminPhoto(photoDataUrl, avatarStyle) {
    if (!adminUserId) {
      setProfilePhotoError("The signed-in administrator profile is not available yet.");
      return;
    }
    setAdminPhotoBusy(true);
    setProfilePhotoError("");
    setAdminPhotoMessage("");
    const result = await updateOwnProfilePhoto({ role: "admin", userId: adminUserId, email: adminEmail, name: adminName, photoDataUrl, avatarStyle });
    setAdminPhotoBusy(false);
    if (result.error) {
      setProfilePhotoError(result.error);
      return;
    }
    const normalized = normalizeDashboardData(result.data);
    setProfilePhotos(normalized.profilePhotos);
    setAdminPhotoMessage(result.synced
      ? "Profile photo updated and synchronized."
      : result.persisted
        ? "Profile photo updated on this device. Remote sync is unavailable until the profile-photo migration is applied."
        : "Profile photo updated for this session; browser storage is unavailable.");
  }

  async function changeAdminGalleryPhoto(file) {
    if (!file) return;
    setProfilePhotoError("");
    try {
      const photoDataUrl = await compressProfileImage(file);
      setAdminPhotoForm({ photoDataUrl, avatarStyle: "" });
      await saveAdminPhoto(photoDataUrl, "");
    } catch {
      setProfilePhotoError("Choose a JPG, PNG, or WebP image smaller than 12 MB.");
    }
  }

  const today = toLocalDateISO();
  const visibleAdmissions = admissions.filter((admission) => {
    if (admission.status !== "Rejected" || !admission.rejectedAt) return true;
    const rejectedAt = Date.parse(admission.rejectedAt);
    return !Number.isFinite(rejectedAt) || admissionExpiryNow - rejectedAt < 24 * 60 * 60 * 1000;
  });
  const academicYear = Number(today.slice(0, 4));
  const currentDateLabel = new Date(`${today}T12:00:00`).toLocaleDateString("en-PK", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const search = studentSearch.toLowerCase().trim();
      const matchesSearch =
        !search ||
        student.name.toLowerCase().includes(search) ||
        student.course.toLowerCase().includes(search) ||
        student.id.toLowerCase().includes(search) ||
        student.phone.includes(search);

      const matchesFee =
        feeFilter === "All" || student.feeStatus === feeFilter;
      const matchesCourse =
        courseFilter === "All" || student.course === courseFilter;

      const matchesGlobal =
        !globalSearch ||
        `${student.name} ${student.course} ${student.id}`
          .toLowerCase()
          .includes(globalSearch.toLowerCase());

      return matchesSearch && matchesFee && matchesCourse && matchesGlobal;
    });
  }, [students, studentSearch, feeFilter, courseFilter, globalSearch]);

  const dueStudents = students.filter((s) => s.feeStatus === "Due");
  const newAdmissions = visibleAdmissions.filter((a) => a.status === "New" || a.status === "Pending").length;
  const eligibleStudentBatches = batches.filter((batch) => batch.course === studentForm.course && batchMatchesGender(batch, studentForm.gender, sessions));
  const activeTeachers = useMemo(
    () => teachers.filter((teacher) => teacher.status !== "Archived"),
    [teachers]
  );
  const filteredTeachers = (teacherFilter === "Archived" ? teachers.filter((teacher) => teacher.status === "Archived") : activeTeachers).filter((teacher) => {
    const term = teacherSearch.trim().toLowerCase();
    const searchable = [
      teacher.name,
      teacher.id,
      teacher.phone,
      teacher.role,
      teacher.qualification,
      teacher.batch,
      teacher.days,
      teacher.time,
      ...(teacher.courses || []),
    ]
      .join(" ")
      .toLowerCase();
    return (
      (!term || searchable.includes(term)) &&
      (teacherFilter === "All" || teacher.status === teacherFilter)
    );
  });
  const todayPayments = students.flatMap((student) =>
    (student.history || []).filter((payment) => payment.date === today)
  );
  const collectedToday = todayPayments.reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0
  );
  const activeBatchLoad = batches.reduce(
    (total, batch) => total + Number(batch.enrolled || 0),
    0
  );
  const activeBatchCapacity = batches.reduce(
    (total, batch) => total + Number(batch.capacity || 0),
    0
  );

  const filteredAttendance = useMemo(
    () => getAttendanceRows(attendanceRecords, students, attendanceDate, attendanceBatch),
    [attendanceRecords, students, attendanceDate, attendanceBatch],
  );
  const todayAttendance = getAttendanceRows(attendanceRecords, students, today);
  const todayAttendanceCounts = ["Present", "Absent", "Late", "Excused"].map((status) => ({
    label: status,
    value: todayAttendance.filter((item) => item.status === status).length,
  }));
  const selectedStudentAttendance = useMemo(
    () => selectedStudent
      ? getAttendanceRows(attendanceRecords, students).filter((record) => record.studentId === selectedStudent.id)
      : [],
    [attendanceRecords, students, selectedStudent],
  );

  const attendanceCounts = ["Present", "Absent", "Late", "Excused"].map(
    (status) => ({
      status,
      count: filteredAttendance.filter((item) => item.status === status).length,
    })
  );

  const sectionQuery = sectionSearch.trim().toLowerCase();
  const matchingCourses = courses.filter((course) => !sectionQuery || `${course.name} ${course.id} ${course.duration} ${(course.modules || []).join(" ")}`.toLowerCase().includes(sectionQuery));
  const matchingNotices = notices.filter((notice) => !sectionQuery || `${notice.title} ${notice.message} ${notice.date}`.toLowerCase().includes(sectionQuery));
  const matchingBatches = batches.filter((batch) => !sectionQuery || `${batch.id} ${batch.course} ${batch.sessionName} ${batch.days} ${batch.time} ${batch.room}`.toLowerCase().includes(sectionQuery));
  const matchingSessions = sessions.filter((session) => !sectionQuery || `${session.id} ${session.name} ${session.audience} ${session.days} ${session.time}`.toLowerCase().includes(sectionQuery));

  const globalResults = !globalSearch.trim() ? [] : (() => {
    const term = globalSearch.trim().toLowerCase();
    return [
      ...students
        .filter((s) => `${s.name} ${s.father} ${s.phone} ${s.email} ${s.id} ${s.course} ${s.batch}`.toLowerCase().includes(term))
        .map((s) => ({ type: "Student", label: s.name, id: s.id })),
      ...visibleAdmissions
        .filter((a) => `${a.name} ${a.father} ${a.phone} ${a.email} ${a.id} ${a.course} ${a.batch} ${a.qualification}`.toLowerCase().includes(term))
        .map((a) => ({ type: "Admission", label: a.name, id: a.id })),
      ...activeTeachers
        .filter((teacher) =>
          `${teacher.name} ${teacher.id} ${teacher.email} ${teacher.phone} ${teacher.role} ${(teacher.courses || []).join(" ")}`
            .toLowerCase()
            .includes(term)
        )
        .map((teacher) => ({ type: "Teacher", label: teacher.name, id: teacher.id })),
      ...courses
        .filter((course) => `${course.name} ${course.id} ${course.duration}`.toLowerCase().includes(term))
        .map((course) => ({ type: "Course", label: course.name, id: course.id })),
      ...batches
        .filter((batch) => `${batch.id} ${batch.course} ${batch.sessionName} ${batch.days} ${batch.time}`.toLowerCase().includes(term))
        .map((batch) => ({ type: "Batch", label: `${batch.id} · ${batch.course}`, id: batch.id })),
      ...sessions
        .filter((session) => `${session.id} ${session.name} ${session.audience} ${session.days} ${session.time}`.toLowerCase().includes(term))
        .map((session) => ({ type: "Session", label: session.name, id: session.id })),
      ...notices
        .filter((notice) => `${notice.title} ${notice.message} ${notice.date}`.toLowerCase().includes(term))
        .map((notice) => ({ type: "Notice", label: notice.title, id: notice.id })),
    ].slice(0, 8);
  })();

  function selectGlobalResult(result) {
    setGlobalSearch("");
    if (result.type === "Student") {
      setActiveTab("students");
      setStudentSearch(result.label);
      return;
    }
    if (result.type === "Admission") {
      const applicant = admissions.find((item) => item.id === result.id);
      if (applicant) {
        openAdmissionDetails(applicant);
      }
      setActiveTab("overview");
      return;
    }
    if (result.type === "Teacher") {
      setActiveTab("teachers");
      setTeacherSearch(result.label);
      return;
    }
    if (result.type === "Course" || result.type === "Notice") setActiveTab("courses");
    if (result.type === "Batch" || result.type === "Session") {
      setActiveTab("batches");
      setBatchView("Batches");
    }
    setSectionSearch(result.type === "Batch" ? result.id : result.label);
  }

  function createStudentId(records = loadAdminData().students) {
    const year = new Date().getFullYear();
    const prefix = `OXF-${year}-`;
    const reservedIds = new Set(loadAdminData()._deletedStudentIds || []);
    const highestExisting = records.reduce((highest, student) => {
      if (!student.id.startsWith(prefix)) return highest;
      const sequence = Number(student.id.slice(prefix.length));
      return Number.isFinite(sequence) ? Math.max(highest, sequence) : highest;
    }, 0);
    let sequence = Math.max(studentIdSequence.current, highestExisting) + 1;
    let id = `${prefix}${String(sequence).padStart(3, "0")}`;
    while (records.some((student) => student.id === id) || reservedIds.has(id)) {
      sequence += 1;
      id = `${prefix}${String(sequence).padStart(3, "0")}`;
    }
    studentIdSequence.current = sequence;
    return id;
  }

  function openTeacherReview(teacher) {
    setSelectedTeacher(teacher);
    setTeacherReviewForm({
      name: teacher.name || "",
      email: teacher.email || "",
      phone: teacher.phone || "",
      role: teacher.role || "Instructor",
      gender: teacher.gender || "",
      photoDataUrl: teacher.photoDataUrl || "",
      avatarStyle: teacher.avatarStyle || "",
      course: teacher.courses?.[0] || "Basic Computer",
      batch: teacher.batch || "",
      days: SCHOOL_DAYS,
      time: teacher.time || DEFAULT_SESSION_TIME,
      qualification: teacher.qualification || "",
      status: teacher.status || "Active",
      reviewRating: teacher.reviewRating || 5,
      reviewNotes: teacher.reviewNotes || "",
    });
    setModal("teacherReview");
  }

  async function selectProfilePhoto(file, setForm) {
    if (!file) return;
    setProfilePhotoError("");
    try {
      const photoDataUrl = await compressProfileImage(file);
      setForm((current) => ({ ...current, photoDataUrl, avatarStyle: "" }));
    } catch {
      setProfilePhotoError("Choose a JPG, PNG, or WebP image smaller than 12 MB.");
    }
  }

  function openStudentPhotoEditor() {
    if (!selectedStudent) return;
    setStudentPhotoForm({
      photoDataUrl: selectedStudent.photoDataUrl || "",
      avatarStyle: selectedStudent.avatarStyle || "",
    });
    setProfilePhotoError("");
    setModal("studentPhoto");
  }

  function saveStudentPhoto(event) {
    event.preventDefault();
    if (!selectedStudent) return;
    const current = loadAdminData();
    const nextStudents = current.students.map((student) => student.id === selectedStudent.id
      ? { ...student, ...studentPhotoForm }
      : student);
    const saved = saveAdminData({ students: nextStudents });
    const updatedStudent = saved.data.students.find((student) => student.id === selectedStudent.id);
    applyDataSnapshot(saved.data);
    setSelectedStudent(updatedStudent || null);
    setActionNotice({ type: "success", message: saved.persisted ? "Student profile photo updated." : "Photo updated for this session; browser storage is unavailable." });
    setModal("student");
  }

  function updateStudentGender(gender) {
    const firstEligibleBatch = batches.find((batch) => batch.course === studentForm.course && batchMatchesGender(batch, gender, sessions));
    setStudentForm((current) => ({ ...current, gender, batch: firstEligibleBatch?.id || "" }));
    setStudentFormError("");
  }

  function updateStudentCourse(course) {
    const firstEligibleBatch = batches.find((batch) => batch.course === course && batchMatchesGender(batch, studentForm.gender, sessions));
    setStudentForm((current) => ({ ...current, course, batch: firstEligibleBatch?.id || "" }));
    setStudentFormError("");
  }

  function openAdmissionDetails(admission) {
    setSelectedAdmission(admission);
    setAdmissionRecommendation(admission.recommendation || "");
    setModal("admission");
  }

  function saveAdmissionRecommendation() {
    if (!selectedAdmission) return;
    const recommendation = admissionRecommendation.trim();
    const nextAdmissions = admissions.map((item) => item.id === selectedAdmission.id ? { ...item, recommendation, recommendationUpdatedAt: new Date().toISOString() } : item);
    setAdmissions(nextAdmissions);
    saveAdminData({ admissions: nextAdmissions });
    setSelectedAdmission((current) => current?.id === selectedAdmission.id ? { ...current, recommendation } : current);
    setActionNotice({ type: "success", message: "Course recommendation saved. It is visible in the applicant's student portal." });
  }

  function updateAdmissionStatus(id, status) {
    const savedData = loadAdminData();
    const applicant = savedData.admissions.find((item) => String(item.id) === String(id))
      || admissions.find((item) => String(item.id) === String(id));
    if (!applicant) return;
    const currentCourses = savedData.courses.length ? savedData.courses : courses;
    const applicantCourse = getCourseRecord(applicant.course, currentCourses);

    if (status === "Rejected" || status === "Revoked") {
      const result = revokeAdmissionEnrollment(id, status);
      if (!result.found) return;
      approvalLocks.current.delete(id);
      applyDataSnapshot(result.data);
      setSelectedAdmission(result.data.admissions.find((item) => String(item.id) === String(id)) || null);
      return;
    }

    const savedStudents = savedData.students;
    const alreadyEnrolled = savedStudents.some(
      (student) => String(student.admissionId || "") === String(id)
    );

    if (
      status === "Approved" &&
      !approvalLocks.current.has(id) &&
      !alreadyEnrolled
    ) {
      const courseSeatLimit = Number(applicantCourse?.seats ?? 25);
      const courseEnrolled = Number(applicantCourse?.enrolled ?? students.filter((student) => getCourseRecord(applicant.course, [{ name: student.course }])).length);
      if (applicantCourse?.available === false || courseEnrolled >= courseSeatLimit) {
        setActionNotice({
          type: "error",
          message: `${applicantCourse?.name || applicant.course} has reached its seat limit or is closed. Update its seats or reopen admissions before approving this request.`,
        });
        return;
      }
      approvalLocks.current.add(id);
      const currentBatches = savedData.batches.length ? savedData.batches : batches;
      const courseName = applicantCourse?.name || applicant.course;
      const courseBatches = currentBatches.filter((batch) => getCourseRecord(courseName, [{ name: batch.course }]) !== null);
      const eligibleSessions = sessions.filter((session) => sessionMatchesGender(session, applicant.gender));
      const requestedSessionId = eligibleSessions.some((session) => session.id === applicant.sessionId)
        ? applicant.sessionId
        : eligibleSessions[0]?.id;
      if (!requestedSessionId) {
        setActionNotice({ type: "error", message: "No session matches this applicant's selected gender. Update the application session before approval." });
        return;
      }
      let assignedBatch = courseBatches
        .filter((batch) => batch.sessionId === requestedSessionId && Number(batch.enrolled || 0) < Number(batch.capacity || 0))
        .slice().sort((left, right) => Number(left.enrolled || 0) - Number(right.enrolled || 0))[0];
      let nextBatches = [...currentBatches];
      if (!assignedBatch) {
        const session = sessions.find((item) => item.id === requestedSessionId) || sessions[0];
        const prefix = applicant.course.split(/\s+/).map((part) => part[0]).join("").toUpperCase().slice(0, 3) || "OXF";
        let sequence = 1;
        let batchId = prefix + "-" + String(sequence).padStart(2, "0");
        while (nextBatches.some((batch) => batch.id === batchId)) {
          sequence += 1;
          batchId = prefix + "-" + String(sequence).padStart(2, "0");
        }
        assignedBatch = {
          id: batchId, course: courseName, room: ACADEMY_LAB_NAME,
          sessionId: session.id,
          sessionName: session.name,
          days: SCHOOL_DAYS,
          shift: session.name,
          time: session.time,
          capacity: Math.max(1, Math.min(25, courseSeatLimit - courseEnrolled)), enrolled: 0,
        };
        nextBatches.push(assignedBatch);
      }
      const enrolledStudent = {
        id: createStudentId(savedStudents),
        admissionId: id,
        email: applicant.email || "",
        userId: applicant.userId || "",
        name: applicant.name,
        father: applicant.father || "",
        phone: applicant.phone || "",
        gender: applicant.gender || "",
        photoDataUrl: applicant.photoDataUrl || "",
        avatarStyle: applicant.avatarStyle || "",
        dob: applicant.dob || "",
        qualification: applicant.qualification || "",
        readinessStatus: applicant.readinessStatus || "Not assessed",
        readinessPercent: applicant.readinessPercent ?? null,
        skillLevel: applicant.skillLevel || "Not assessed",
        skillLevelAssessment: applicant.skillLevelAssessment || "",
        answerScores: applicant.answerScores || {},
        readinessQuestions: applicant.readinessQuestions || [],
        readinessAnswers: applicant.readinessAnswers || {},
        prerequisiteCourse: applicant.prerequisiteCourse || "",
        course: courseName,
        batch: assignedBatch.id,
        batchId: assignedBatch.id,
        sessionId: assignedBatch.sessionId,
        preferredBatch: assignedBatch.sessionName,
        admissionDate: applicant.date || today,
        enrollmentDate: today,
        fee: getCourseFee(courseName, currentCourses),
        feeStatus: "Due",
        dueDate: today,
        history: [],
      };
      const nextStudents = [enrolledStudent, ...savedStudents];
      setStudents(nextStudents);
      saveAdminData({ students: nextStudents });
      nextBatches = nextBatches.map((batch) =>
        batch.id === enrolledStudent.batchId
          ? { ...batch, enrolled: Math.min(batch.capacity, Number(batch.enrolled || 0) + 1) }
          : batch
      );
      setBatches(nextBatches);
      let nextCourses = currentCourses.map((course) =>
        course.name === enrolledStudent.course
          ? { ...course, enrolled: Number(course.enrolled || 0) + 1 }
          : course
      );
      if (!nextCourses.some((course) => course.name === enrolledStudent.course)) {
        let sequence = nextCourses.length + 1;
        while (nextCourses.some((course) => course.id === `C-AUTO-${sequence}`)) sequence += 1;
        nextCourses = [...nextCourses, { id: `C-AUTO-${sequence}`, name: enrolledStudent.course, duration: "3 Months", fee: getCourseFee(enrolledStudent.course, currentCourses), seats: courseSeatLimit, enrolled: 1, available: true }];
      }
      setCourses(nextCourses);
      saveAdminData({ batches: nextBatches, courses: nextCourses });
    }

    const currentAdmissions = savedData.admissions.length ? savedData.admissions : admissions;
    const nextAdmissions = currentAdmissions.map((item) => item.id === id ? {
      ...item,
      fee: getCourseFee(item.course, currentCourses),
      status,
      rejectedAt: "",
      decisionAt: new Date().toISOString(),
    } : item);
    setActionNotice(null);
    setAdmissions(nextAdmissions);
    saveAdminData({ admissions: nextAdmissions });
    setSelectedAdmission((current) =>
      current?.id === id ? { ...current, status, rejectedAt: "", decisionAt: new Date().toISOString() } : current
    );
  }

  function handleDeleteStudent(student = selectedStudent) {
    if (!student?.id) return;
    const result = deleteStudentRecord(student.id);
    if (!result.deleted) return;
    applyDataSnapshot(result.data);
    if (student.admissionId) approvalLocks.current.delete(student.admissionId);
    setSelectedStudent(null);
    setModal(null);
  }

  function handleDeleteBatch(batch = selectedBatch) {
    if (!batch?.id) return;
    const result = deleteBatchRecord(batch.id);
    if (!result.deleted) return;
    applyDataSnapshot(result.data);
    setActionNotice({
      type: "success",
      message: `${batch.id} was removed. ${result.unassignedStudentIds.length} enrolled student${result.unassignedStudentIds.length === 1 ? " remains" : "s remain"} in the course roster as unassigned.`,
    });
    setSelectedBatch(null);
    setModal(null);
  }

  function markPaid(student) {
    if (!student || student.feeStatus !== "Due") return;

    const now = new Date();
    const date = toLocalDateISO(now);
    const receiptId = `OXF-${now.getFullYear()}${String(
      now.getMonth() + 1
    ).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${Math.random()
      .toString(36)
      .slice(2, 7)
      .toUpperCase()}`;

    const amount = getCourseFee(student.course, courses, Number(student.fee) || COURSE_FEE);
    const payment = {
      id: receiptId,
      amount,
      date,
      timestamp: now.toLocaleString("en-PK"),
    };

    const updatedStudent = {
      ...student,
      fee: amount,
      feeStatus: "Paid",
      history: [...(student.history || []), payment],
    };

    const nextStudents = students.map((currentStudent) =>
      currentStudent.id === student.id ? updatedStudent : currentStudent
    );
    setStudents(nextStudents);
    saveAdminData({ students: nextStudents });
    setSelectedStudent(updatedStudent);
    setReceipt({ ...payment, student: updatedStudent });
    setModal("receipt");
  }

  function addStudent(e) {
    e.preventDefault();
    setProfilePhotoError("");
    if (!studentForm.name.trim() || !studentForm.phone.trim()) return;
    const studentEmail = studentForm.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentEmail)) {
      setStudentFormError("Enter a valid email address so portal access details can be prepared.");
      return;
    }
    if (!studentForm.gender) {
      setStudentFormError("Choose the student's gender so only the matching session can be assigned.");
      return;
    }
    const studentCourse = getCourseRecord(studentForm.course, courses);
    if (studentCourse && (!studentCourse.available || studentCourse.enrolled >= studentCourse.seats)) {
      setStudentFormError(`${studentCourse.name} has reached its seat limit or is closed. Update its seat limit or reopen admissions first.`);
      return;
    }
    const assignedBatch = batches.find((batch) => batch.id === studentForm.batch && batchMatchesGender(batch, studentForm.gender, sessions));
    if (!assignedBatch) {
      setStudentFormError("Create and select a batch before adding a student.");
      return;
    }
    if (assignedBatch && Number(assignedBatch.enrolled || 0) >= Number(assignedBatch.capacity || 0)) {
      setStudentFormError(`${assignedBatch.id} is at capacity. Select another batch or update the batch capacity.`);
      return;
    }
    setStudentFormError("");

    const newStudent = {
      ...studentForm,
      email: studentEmail,
      id: createStudentId(),
      dob: "",
      enrollmentDate: today,
      fee: getCourseFee(studentForm.course, courses),
      feeStatus: "Due",
      dueDate: today,
      history: [],
    };

    const nextStudents = [newStudent, ...students];
    const nextBatches = batches.map((batch) => batch.id === newStudent.batch
      ? { ...batch, enrolled: Number(batch.enrolled || 0) + 1 }
      : batch);
    setStudents(nextStudents);
    setBatches(nextBatches);
    saveAdminData({ students: nextStudents, batches: nextBatches });
    setStudentForm({
      name: "",
      father: "",
      phone: "",
      email: "",
      gender: "",
      photoDataUrl: "",
      avatarStyle: "",
      course: "Basic Computer",
      batch: "",
      qualification: "Matric",
      fee: String(COURSE_FEE),
    });
    setModal(null);
    setActiveTab("students");
  }

  function addTeacher(e) {
    e.preventDefault();
    setProfilePhotoError("");
    if (!teacherForm.name.trim() || !teacherForm.phone.trim()) return;
    const notificationEmail = teacherForm.email.trim();

    const nextTeachers = [
      ...teachers,
      {
        ...teacherForm,
        id: `T-${Date.now()}`,
        courses: [teacherForm.course],
      },
    ];
    setTeachers(nextTeachers);
    saveAdminData({ teachers: nextTeachers });
    setTeacherForm({
      name: "",
      email: "",
      phone: "",
      gender: "",
      photoDataUrl: "",
      avatarStyle: "",
      role: "Instructor",
      course: "Basic Computer",
      batch: "",
      days: SCHOOL_DAYS,
      time: DEFAULT_SESSION_TIME,
      qualification: "",
      status: "Active",
      reviewRating: 5,
      reviewNotes: "",
    });
    setModal(null);
    setActiveTab("teachers");
    if (notificationEmail) {
      setActionNotice({ type: "success", message: `Teacher profile added. Email contact on file: ${notificationEmail}.` });
    }
  }

  function saveTeacherReview(event) {
    event.preventDefault();
    if (!selectedTeacher || !teacherReviewForm.name.trim()) return;
    const updatedTeacher = {
      ...selectedTeacher,
      ...teacherReviewForm,
      courses: [teacherReviewForm.course],
      reviewRating: Number(teacherReviewForm.reviewRating),
    };
    const nextTeachers = teachers.map((teacher) =>
      teacher.id === selectedTeacher.id ? updatedTeacher : teacher
    );
    setTeachers(nextTeachers);
    saveAdminData({ teachers: nextTeachers });
    setSelectedTeacher(updatedTeacher);
    setModal(null);
  }

  function archiveTeacher() {
    if (!selectedTeacher) return;
    const nextTeachers = teachers.map((teacher) =>
      teacher.id === selectedTeacher.id
        ? { ...teacher, status: "Archived", archivedAt: today }
        : teacher
    );
    setTeachers(nextTeachers);
    saveAdminData({ teachers: nextTeachers });
    setSelectedTeacher(null);
    setModal(null);
    setTeacherFilter("All");
  }

  function restoreTeacher(teacher) {
    if (!teacher || teacher.status !== "Archived") return;
    const nextTeachers = teachers.map((item) => {
      if (item.id !== teacher.id) return item;
      const restored = { ...item };
      delete restored.archivedAt;
      return { ...restored, status: "Active" };
    });
    setTeachers(nextTeachers);
    saveAdminData({ teachers: nextTeachers });
    setTeacherFilter("All");
    setActionNotice({ type: "success", message: `${teacher.name} restored to the active faculty roster.` });
  }

  function openSessionEditor() {
    setSessionForm(sessions.map(({ id, startTime, endTime }) => ({ id, startTime, endTime })));
    setSessionFormError("");
    setModal("sessionTimings");
  }

  function saveSessionTimings(event) {
    event.preventDefault();
    const hasInvalidRange = sessionForm.some(({ startTime, endTime }) => {
      if (!startTime || !endTime) return true;
      const startMinutes = Number(startTime.slice(0, 2)) * 60 + Number(startTime.slice(3, 5));
      const endMinutes = Number(endTime.slice(0, 2)) * 60 + Number(endTime.slice(3, 5));
      return endMinutes <= startMinutes;
    });
    if (hasInvalidRange) {
      setSessionFormError("Each session needs a valid start and end time, with the end after the start.");
      return;
    }
    const nextSessions = DEFAULT_ACADEMY_SESSIONS.map((defaults) => {
      const edited = sessionForm.find((session) => session.id === defaults.id);
      const session = { ...defaults, startTime: edited?.startTime || defaults.startTime, endTime: edited?.endTime || defaults.endTime };
      return { ...session, time: formatSessionTime(session) };
    });
    const snapshot = normalizeDashboardData(saveAdminData({ sessions: nextSessions }).data);
    setSessions(snapshot.sessions);
    setBatches(snapshot.batches);
    setTeachers(snapshot.teachers);
    setModal(null);
  }

  function addBatch(e) {
    e.preventDefault();
    if (!batchForm.id.trim()) return;
    const normalizedId = batchForm.id.trim().toUpperCase();
    if (batches.some((batch) => String(batch.id).trim().toUpperCase() === normalizedId)) {
      setActionNotice({ type: "error", message: `Batch ID ${normalizedId} is already in use. Choose a unique ID.` });
      return;
    }
    const session = sessions.find((item) => item.id === batchForm.sessionId) || sessions[0];

    const nextBatches = [
      ...batches,
      {
        ...batchForm,
        id: normalizedId,
        sessionId: session.id,
        sessionName: session.name,
        shift: session.name,
        days: SCHOOL_DAYS,
        time: session.time,
        capacity: Number(batchForm.capacity),
        enrolled: 0,
      },
    ];
    setBatches(nextBatches);
    saveAdminData({ batches: nextBatches });
    setBatchForm({
      id: "",
      course: "Basic Computer",
      room: ACADEMY_LAB_NAME,
      sessionId: "boys-1",
      days: SCHOOL_DAYS,
      time: DEFAULT_SESSION_TIME,
      capacity: "20",
    });
    setModal(null);
  }

  function addNotice(e) {
    e.preventDefault();
    if (!noticeForm.title.trim() || !noticeForm.message.trim()) return;

    const nextNotices = [
      {
        id: Date.now(),
        ...noticeForm,
        date: today,
        source: "administration",
      },
      ...notices,
    ];
    setNotices(nextNotices);
    saveAdminData({ notices: nextNotices });
    setNoticeForm({ title: "", message: "" });
  }

  function toggleCourseAvailability(courseId) {
    const nextCourses = courses.map((course) =>
      course.id === courseId ? { ...course, available: !course.available } : course
    );
    setCourses(nextCourses);
    saveAdminData({ courses: nextCourses });
  }

  function openCourseEditor(course) {
    setCourseForm({ id: course.id, name: course.name, fee: String(course.fee), seats: String(course.seats) });
    setCourseFormError("");
    setModal("editCourse");
  }

  function openAddStudent() {
    setStudentFormError("");
    setModal("addStudent");
  }

  function saveCourseSettings(event) {
    event.preventDefault();
    const fee = Number(courseForm.fee);
    const seats = Number(courseForm.seats);
    if (!courseForm.fee.trim() || !courseForm.seats.trim() || !Number.isFinite(fee) || fee < 0 || !Number.isInteger(seats) || seats < 0) {
      setCourseFormError("Enter a valid non-negative fee and a whole-number seat limit.");
      return;
    }
    const nextCourses = courses.map((course) => course.id === courseForm.id ? { ...course, fee, seats } : course);
    const snapshot = normalizeDashboardData(saveAdminData({ courses: nextCourses }).data);
    setCourses(snapshot.courses);
    setStudents(snapshot.students);
    setAdmissions(snapshot.admissions);
    setSelectedStudent((current) => current ? snapshot.students.find((student) => student.id === current.id) || current : null);
    setActionNotice({ type: "success", message: `${courseForm.name} fee and seat limit updated.` });
    setModal(null);
  }

  function addCustomCourse(event) {
    event.preventDefault();
    const fee = Number(newCourseForm.fee);
    const seats = Number(newCourseForm.seats);
    if (!newCourseForm.name.trim() || !Number.isFinite(fee) || fee < 0 || !Number.isInteger(seats) || seats < 0) {
      setNewCourseError("Enter a course name, a valid non-negative fee, and a whole-number seat limit.");
      return;
    }
    const result = createCustomCourse({ ...newCourseForm, fee, seats });
    if (result.error) {
      setNewCourseError(result.error);
      return;
    }
    const snapshot = normalizeDashboardData(loadAdminData());
    setCourses(snapshot.courses);
    setNewCourseForm({ name: "", duration: "", fee: String(COURSE_FEE), seats: "20" });
    setNewCourseError("");
    setActionNotice({ type: "success", message: `${result.course.name} added to the course catalog.` });
    setModal(null);
  }

  function confirmDeleteCustomCourse() {
    if (!selectedCourse) return;
    const result = deleteCustomCourse(selectedCourse.id);
    if (result.error) {
      setActionNotice({ type: "error", message: result.error });
      setModal(null);
      setSelectedCourse(null);
      return;
    }
    setCourses(normalizeDashboardData(loadAdminData()).courses);
    setActionNotice({ type: "success", message: `${selectedCourse.name} removed from the catalog.` });
    setSelectedCourse(null);
    setModal(null);
  }

  function removeNotice(noticeId) {
    const nextNotices = notices.filter((notice) => notice.id !== noticeId);
    setNotices(nextNotices);
    saveAdminData({ notices: nextNotices });
  }

  function resolveProfileEditRequest(requestId, status) {
    const request = profileEditRequests.find((item) => item.id === requestId);
    if (!request || !["Approved", "Declined"].includes(status)) return;
    let nextStudents = students;
    if (status === "Approved") {
      if (!students.some((student) => String(student.id) === String(request.studentId))) {
        setActionNotice({ type: "error", message: "This request no longer matches an active student record." });
        return;
      }
      nextStudents = students.map((student) => String(student.id) === String(request.studentId)
        ? { ...student, father: request.requestedFather, phone: request.requestedPhone, ...(request.requestedPhotoDataUrl ? { photoDataUrl: request.requestedPhotoDataUrl, avatarStyle: "" } : request.requestedAvatarStyle ? { avatarStyle: request.requestedAvatarStyle, photoDataUrl: "" } : {}) }
        : student);
      setStudents(nextStudents);
    }
    const nextRequests = profileEditRequests.map((item) => item.id === requestId
      ? { ...item, status, reviewedAt: new Date().toISOString() }
      : item);
    setProfileEditRequests(nextRequests);
    saveAdminData({ students: nextStudents, profileEditRequests: nextRequests });
    setActionNotice({ type: "success", message: `Profile update request ${status.toLowerCase()}.` });
  }

  function changeAttendance(id, status) {
    const item = filteredAttendance.find((row) => row.id === id);
    if (!item) return;
    const nextRecords = {
      ...attendanceRecords,
      [item.recordKey]: {
        ...(attendanceRecords[item.recordKey] || {}),
        [item.studentId]: { ...(attendanceRecords[item.recordKey]?.[item.studentId] || {}), status, markedAt: new Date().toISOString() },
      },
    };
    setAttendanceRecords(nextRecords);
    saveAdminData({ attendanceRecords: nextRecords });
  }

  function handleSignOut() {
    if (typeof onSignOut === "function") {
      onSignOut();
    } else {
      window.location.assign("/login");
    }
  }

  function printReceipt() {
    window.print();
  }

  function printAttendance() {
    window.print();
  }

  function printReport() {
    setModal("summary");
  }

  function printSummary() {
    window.print();
  }

  const totalDue = dueStudents.reduce((total, student) => total + studentFeeAmount(student, courses), 0);

  return (
    <div className="admin-dashboard portal-shell min-h-screen bg-[#f3f6fb] text-slate-800">
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes modalIn {
          from { opacity: 0; transform: translateY(16px) scale(.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes backdropIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .admin-enter { animation: fadeUp .4s cubic-bezier(.2,.8,.2,1) both; }
        .admin-scroll::-webkit-scrollbar { height: 5px; width: 5px; }
        .admin-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
        }
        @media print {
          body * { visibility: hidden !important; }
          .print-area, .print-area * { visibility: visible !important; }
          .print-area { position: absolute; inset: 0; width: 100%; padding: 24px; }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* Header */}
      <PortalDashboardHeader
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        portalLabel="Administration Portal"
        onSignOut={handleSignOut}
        isSigningOut={isSigningOut}
      />

      <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {signOutError && (
          <div
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
            role="alert"
          >
            {signOutError}
          </div>
        )}

        {/* Welcome */}
        <div className="admin-enter mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="flex min-w-0 items-center gap-4">
            {adminUserId && <button type="button" onClick={openAdminProfile} aria-label="Edit administrator profile photo" className="shrink-0 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500"><PersonAvatar photo={ownPhotoRecord?.photoDataUrl} avatarStyle={ownPhotoRecord?.avatarStyle} name={adminName} className="h-14 w-14 sm:h-16 sm:w-16" /></button>}
            <div className="min-w-0">
              <p className="mb-2 text-xs font-black uppercase tracking-[.22em] text-cyan-600">
                Oxford Academy · Est. 2015
              </p>
              <h1 className="text-3xl font-black tracking-tight text-[#082B59] sm:text-4xl">
                Academy overview
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Review admissions and keep courses, faculty, and student records up to date.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={openAddStudent}
              className="rounded-xl bg-[#082B59] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/10 transition hover:-translate-y-0.5 hover:bg-[#103d76]"
            >
              + Add Student
            </button>
            <button
              onClick={() => setModal("addTeacher")}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-[#082B59] transition hover:-translate-y-0.5 hover:border-cyan-300"
            >
              + Add Teacher
            </button>
            <button
              onClick={printReport}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Print Summary
            </button>
          </div>
        </div>

        <PortalSearch
          value={globalSearch}
          onChange={setGlobalSearch}
          placeholder="Search students, admissions, and teachers"
          results={globalResults}
          onSelect={selectGlobalResult}
        />

        {/* KPI cards */}
        <section className="admin-enter mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Total Students"
            value={students.length}
            subtitle="Registered student records"
            icon="students"
            tone="navy"
            onClick={() => setActiveTab("students")}
          />
          <KpiCard
            title="Active Batches"
            value={batches.length}
            subtitle="Currently listed batches"
            icon="calendar"
            tone="cyan"
            onClick={() => {
              setActiveTab("batches");
              setBatchView("Batches");
            }}
          />
          <KpiCard
            title="Fee Due"
            value={`Rs. ${totalDue.toLocaleString()}`}
            subtitle={`${dueStudents.length} students with outstanding fees`}
            icon="money"
            tone="gold"
            onClick={() => {
              setActiveTab("students");
              setFeeFilter("Due");
            }}
          />
          <KpiCard
            title="New Admissions"
            value={newAdmissions}
            subtitle="Applications awaiting review"
            icon="admissions"
            tone="light"
            onClick={() => setActiveTab("overview")}
          />
        </section>

        {actionNotice && (
          <div role="status" className={`mb-6 rounded-xl border px-4 py-3 text-sm ${actionNotice.type === "error" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
            {actionNotice.message}
          </div>
        )}

        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <div key="overview" className="admin-enter space-y-6">
            <section className="grid gap-4 md:grid-cols-3">
              <div className="rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-sm">
                <p className="text-xs font-black uppercase tracking-[.16em] text-cyan-700">Today&apos;s attendance</p>
                <p className="mt-3 text-3xl font-black text-[#082B59]">{todayAttendance.filter((item) => item.status === "Present").length}<span className="text-base font-bold text-slate-400"> / {todayAttendance.length}</span></p>
                <p className="mt-1 text-xs text-slate-500">Marked present · {currentDateLabel}</p>
              </div>
              <div className="rounded-[22px] border border-[#F5B91B]/30 bg-white p-5 shadow-sm">
                <p className="text-xs font-black uppercase tracking-[.16em] text-amber-700">Fee collection today</p>
                <p className="mt-3 text-3xl font-black text-[#082B59]">Rs. {collectedToday.toLocaleString()}</p>
                <p className="mt-1 text-xs text-slate-500">{todayPayments.length} receipt{todayPayments.length === 1 ? "" : "s"} recorded</p>
              </div>
              <div className="rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-sm">
                <p className="text-xs font-black uppercase tracking-[.16em] text-cyan-700">Active batch load</p>
                <p className="mt-3 text-3xl font-black text-[#082B59]">{activeBatchLoad}<span className="text-base font-bold text-slate-400"> / {activeBatchCapacity}</span></p>
                <p className="mt-1 text-xs text-slate-500">Enrolled seats across {batches.length} batches</p>
              </div>
            </section>

            <MiniBarChart title="Today's attendance" description="Live status counts" data={todayAttendanceCounts} />

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-[1.6fr_1fr]">
              <section className="rounded-[24px] border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6">
                <SectionHeading
                  eyebrow="Admissions desk"
                  title="Recent Admissions"
                  description="Review new applications and update their status."
                />
                <div className="mb-3 flex justify-end">
                  <select
                    value={admissionFilter}
                    onChange={(event) => setAdmissionFilter(event.target.value)}
                    aria-label="Filter admissions by status"
                    className={`${inputClass} max-w-52`}
                  >
                    {["All", "New", "Pending", "Under Review", "Approved", "Waitlisted", "Rejected", "Revoked"].map((status) => (
                      <option key={status} value={status}>{status === "All" ? "All statuses" : status}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-3">
                  {visibleAdmissions.filter((item) => admissionFilter === "All" || item.status === admissionFilter).slice(0, 5).map((admission) => (
                    <div
                      key={admission.id}
                      className="flex flex-col gap-3 rounded-2xl border border-slate-100 p-4 transition hover:border-cyan-200 hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <PersonAvatar photo={admission.photoDataUrl} gender={admission.gender} avatarStyle={admission.avatarStyle} name={admission.name} className="h-12 w-12" />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-800">
                            {admission.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {admission.course} · {admission.batch}
                          </p>
                          <p className="mt-1 truncate text-[11px] text-slate-500">{admission.days} · {admission.time}</p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {admission.phone} · {admission.qualification || "Qualification pending"}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400">Applied {admission.date || "Date not recorded"}</p>
                          {admission.status === "Rejected" && admission.rejectedAt && <p className="mt-1 text-[10px] text-rose-600">Rejected {new Date(admission.rejectedAt).toLocaleString("en-PK")} · hidden after 24 hours</p>}
                          {admission.readinessPercent != null && <p className="mt-1 text-[11px] font-bold text-cyan-800">{admission.readinessStatus} · {admission.readinessPercent}% ready{admission.prerequisiteCourse ? ` · Suggested: ${admission.prerequisiteCourse}` : ""}</p>}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={admission.status} />
                        <button
                          onClick={() => openAdmissionDetails(admission)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-cyan-300 hover:text-cyan-700"
                        >
                          Inspect Details
                        </button>
                        <button
                          onClick={() => updateAdmissionStatus(admission.id, "Under Review")}
                          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100"
                        >
                          Under Review
                        </button>
                        <button
                          onClick={() => updateAdmissionStatus(admission.id, "Waitlisted")}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                        >
                          Waitlist
                        </button>
                        <button
                          onClick={() => updateAdmissionStatus(admission.id, "Approved")}
                          disabled={(() => { const course = getCourseRecord(admission.course, courses); return Boolean(course && (!course.available || course.enrolled >= course.seats)); })()}
                          title="Approval requires an open course with remaining seats."
                          className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => updateAdmissionStatus(admission.id, "Rejected")}
                          className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                  {!visibleAdmissions.filter((item) => admissionFilter === "All" || item.status === admissionFilter).length && (
                    <EmptyState title="No admissions in this view" message="New applications will appear here." />
                  )}
                </div>
              </section>

              <section className="overflow-hidden rounded-[24px] bg-[#082B59] p-6 text-white shadow-xl shadow-blue-950/10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[.2em] text-cyan-300">
                      Academy identity
                    </p>
                    <h3 className="mt-2 text-2xl font-black">Oxford Academy</h3>
                    <p className="mt-1 text-sm text-blue-200">Nushki · Established 2015</p>
                  </div>
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-[#F5B91B]"><PortalIcon name="overview" size={28} /></span>
                </div>
                <div className="my-7 rounded-2xl border border-white/10 bg-white/5 p-5">
                  <p className="text-right text-2xl font-bold text-[#F5B91B]">رب زدني علماً</p>
                  <p className="mt-3 text-sm font-semibold tracking-wide text-blue-100">
                    Learn <span className="text-[#F5B91B]">•</span> Grow{" "}
                    <span className="text-[#F5B91B]">•</span> Excel
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/10 p-4">
                    <p className="text-2xl font-black">{courses.length}</p>
                    <p className="mt-1 text-xs text-blue-200">Courses listed</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-4">
                    <p className="text-2xl font-black">{teachers.length}</p>
                    <p className="mt-1 text-xs text-blue-200">Teachers listed</p>
                  </div>
                </div>
              </section>
            </div>

            <section className="rounded-[24px] border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6">
              <SectionHeading
                eyebrow="Quick overview"
                title="Academy Activity"
                description="A quick snapshot of the current local dashboard data."
              />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["Approved applications", visibleAdmissions.filter((a) => a.status === "Approved").length, "attendance"],
                  ["Applications in review", visibleAdmissions.filter((a) => a.status === "Under Review").length, "admissions"],
                  ["Paid student accounts", students.filter((s) => s.feeStatus === "Paid").length, "money"],
                  ["Open course seats", courses.reduce((n, c) => n + Math.max(0, c.seats - c.enrolled), 0), "courses"],
                ].map(([label, value, icon]) => (
                  <div key={label} className="rounded-2xl bg-slate-50 p-4">
                    <PortalIcon name={icon} size={21} className="text-cyan-600" />
                    <p className="mt-3 text-2xl font-black text-[#082B59]">{value}</p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">{label}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* STUDENTS & FEES */}
        {activeTab === "students" && (
          <div key="students" className="admin-enter">
            <SectionHeading
              eyebrow="Student administration"
              title="Students & Fees"
              description="Search student records, inspect profiles and manage fee payments."
              action={
                <button
                  onClick={openAddStudent}
                  className="rounded-xl bg-[#082B59] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#103d76]"
                >
                  + Add Student
                </button>
              }
            />

            <section className="mb-6 rounded-2xl border border-[#F5B91B]/35 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[.18em] text-cyan-700">Student self-service</p>
                  <h3 className="mt-1 text-lg font-black text-[#082B59]">Profile Update Requests</h3>
                </div>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                  {profileEditRequests.filter((request) => ["New", "Under Review"].includes(request.status)).length} awaiting review
                </span>
              </div>
              {profileEditRequests.length ? (
                <div className="space-y-3">
                  {profileEditRequests.map((request) => (
                    <article key={request.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="break-words font-black text-slate-800">{request.studentName} · {request.studentId}</p>
                          <p className="mt-1 break-all text-xs text-slate-500">{request.userEmail || "Email not provided"} · {request.submittedAt ? new Date(request.submittedAt).toLocaleString("en-PK") : "Date unavailable"}</p>
                        </div>
                        <StatusBadge status={request.status} />
                      </div>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <InfoCell label="Guardian name" value={`${request.currentFather || "Not provided"} → ${request.requestedFather || "Not provided"}`} />
                        <InfoCell label="Phone number" value={`${request.currentPhone || "Not provided"} → ${request.requestedPhone || "Not provided"}`} />
                      </div>
                      {(request.requestedPhotoDataUrl || request.requestedAvatarStyle) && <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"><PersonAvatar photo={request.currentPhotoDataUrl} gender={request.currentGender} avatarStyle={request.currentAvatarStyle} name={request.studentName} className="h-11 w-11" /><span aria-hidden="true" className="font-bold text-slate-400">→</span><PersonAvatar photo={request.requestedPhotoDataUrl} gender={request.currentGender} avatarStyle={request.requestedAvatarStyle} name={request.studentName} className="h-11 w-11" /><p className="text-xs font-semibold text-slate-600">Requested profile picture update</p></div>}
                      {request.reason && <p className="mt-3 break-words text-sm leading-6 text-slate-600">{request.reason}</p>}
                      {["New", "Under Review"].includes(request.status) && (
                        <div className="mt-4 flex flex-wrap justify-end gap-2">
                          <button type="button" onClick={() => resolveProfileEditRequest(request.id, "Declined")} className="min-h-11 rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50">Decline</button>
                          <button type="button" onClick={() => resolveProfileEditRequest(request.id, "Approved")} className="min-h-11 rounded-xl bg-[#082B59] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#103d76]">Approve & Update</button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState title="No profile requests" message="Student contact update requests will appear here for review." />
              )}
            </section>

            <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
              <input
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search by student, course, phone or ID..."
                className={`${inputClass} flex-1`}
              />
              <select
                value={courseFilter}
                onChange={(event) => setCourseFilter(event.target.value)}
                aria-label="Filter students by course"
                className={`${inputClass} sm:max-w-56`}
              >
                <option value="All">All courses</option>
                {courses.map((course) => <option key={course.id} value={course.name}>{course.name}</option>)}
              </select>
              <div className="flex gap-2">
                {["All", "Paid", "Due"].map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setFeeFilter(filter)}
                    className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      feeFilter === filter
                        ? "bg-[#082B59] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-[#082B59] p-4 text-white">
                <p className="text-xs text-blue-200">Total students</p>
                <p className="mt-1 text-2xl font-black">{students.length}</p>
              </div>
              <div className="rounded-2xl bg-emerald-600 p-4 text-white">
                <p className="text-xs text-emerald-100">Paid accounts</p>
                <p className="mt-1 text-2xl font-black">{students.filter((s) => s.feeStatus === "Paid").length}</p>
              </div>
              <div className="rounded-2xl bg-[#F5B91B] p-4 text-[#082B59]">
                <p className="text-xs font-semibold opacity-70">Outstanding amount</p>
                <p className="mt-1 text-2xl font-black">Rs. {totalDue.toLocaleString()}</p>
              </div>
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm lg:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Student</th>
                      <th className="px-5 py-4">Course / Batch</th>
                      <th className="px-5 py-4">Monthly fee</th>
                      <th className="px-5 py-4">Due date</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.map((student) => (
                      <tr key={student.id} className="transition hover:bg-slate-50/80">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <PersonAvatar photo={student.photoDataUrl} gender={student.gender} avatarStyle={student.avatarStyle} name={student.name} className="h-11 w-11" />
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800">{student.name}</p>
                              <p className="mt-1 text-xs text-slate-400">{student.id} · {student.phone}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold">{student.course}</p>
                          <p className="mt-1 text-xs text-slate-400">{student.batch}</p>
                        </td>
                        <td className="px-5 py-4 text-sm font-bold">Rs. {studentFeeAmount(student, courses).toLocaleString()}</td>
                        <td className="px-5 py-4 text-sm text-slate-500">{student.dueDate || "—"}</td>
                        <td className="px-5 py-4"><StatusBadge status={student.feeStatus} /></td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => {
                                setSelectedStudent(student);
                                setModal("student");
                              }}
                              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold hover:border-cyan-300 hover:text-cyan-700"
                            >
                              Profile
                            </button>
                            {student.feeStatus === "Due" && (
                              <button
                                onClick={() => markPaid(student)}
                                className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                              >
                                Mark Paid
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!filteredStudents.length && (
                <div className="p-5"><EmptyState title="No students found" message="Try changing your search or fee filter." /></div>
              )}
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 lg:hidden">
              {filteredStudents.map((student) => (
                <div key={student.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <PersonAvatar photo={student.photoDataUrl} gender={student.gender} avatarStyle={student.avatarStyle} name={student.name} className="h-12 w-12" />
                      <div className="min-w-0">
                        <p className="font-black text-slate-800">{student.name}</p>
                        <p className="mt-1 text-xs text-slate-400">{student.id}</p>
                      </div>
                    </div>
                    <StatusBadge status={student.feeStatus} />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <InfoCell label="Course" value={student.course} />
                    <InfoCell label="Batch" value={student.batch} />
                    <InfoCell label="Monthly fee" value={`Rs. ${studentFeeAmount(student, courses).toLocaleString()}`} />
                    <InfoCell label="Due date" value={student.dueDate} />
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => {
                        setSelectedStudent(student);
                        setModal("student");
                      }}
                      className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold"
                    >
                      View Profile
                    </button>
                    {student.feeStatus === "Due" && (
                      <button
                        onClick={() => markPaid(student)}
                        className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white"
                      >
                        Mark Paid
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {!filteredStudents.length && (
                <EmptyState title="No students found" message="Try changing your search or fee filter." />
              )}
            </div>
          </div>
        )}

        {/* BATCHES & ATTENDANCE */}
        {activeTab === "batches" && (
          <div key="batches" className="admin-enter">
            <SectionHeading
              eyebrow="Academic operations"
              title="Batches & Attendance"
              description="Manage class groups, attendance registers and teacher assignments."
            />

            <div className="admin-scroll mb-6 flex gap-2 overflow-x-auto rounded-2xl bg-white p-2 shadow-sm">
              {["Batches", "Attendance"].map((view) => (
                <button
                  key={view}
                  onClick={() => setBatchView(view)}
                  className={`shrink-0 rounded-xl px-5 py-3 text-sm font-bold transition ${
                    batchView === view
                      ? "bg-[#082B59] text-white shadow-md"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  {view}
                </button>
              ))}
            </div>

            {batchView === "Batches" && (
              <section>
                <SectionHeading
                  title="Active Batches"
                  description="Weekday course schedules, session assignments and available seats."
                  action={
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={openSessionEditor}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-[#082B59] transition hover:border-[#F5B91B]"
                      >
                        Edit Session Timings
                      </button>
                      <button
                        type="button"
                        onClick={() => setModal("addBatch")}
                        className="rounded-xl bg-[#082B59] px-4 py-3 text-sm font-bold text-white"
                      >
                        + Create Batch
                      </button>
                    </div>
                  }
                />
                <label className="mb-4 flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-500">
                  <PortalIcon name="search" size={17} />
                  <span className="sr-only">Search sessions and batches</span>
                  <input value={sectionSearch} onChange={(event) => setSectionSearch(event.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-800 outline-none" placeholder="Search sessions and batches" />
                </label>
                <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {matchingSessions.map((session) => {
                    const concurrentCourses = [...new Set(batches.filter((batch) => batch.sessionId === session.id).map((batch) => batch.course))];
                    return (
                      <article key={session.id} className="rounded-[22px] border border-[#F5B91B]/35 bg-white p-5 shadow-sm">
                        <p className="text-xs font-black uppercase tracking-wider text-cyan-700">{session.audience} · {session.days}</p>
                        <h3 className="mt-2 text-lg font-black text-[#082B59]">{session.name}</h3>
                        <p className="mt-1 text-sm font-semibold text-slate-600">{session.time}</p>
                        <p className="mt-4 text-[10px] font-black uppercase tracking-wider text-slate-400">Courses in this session</p>
                        <p className="mt-1 break-words text-sm font-semibold text-slate-700">{concurrentCourses.length ? concurrentCourses.join(" · ") : "No courses assigned yet"}</p>
                      </article>
                    );
                  })}
                  {!matchingSessions.length && <EmptyState title="No sessions found" message="No sessions match this search." />}
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {matchingBatches.map((batch) => (
                    <div key={batch.id} className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-black uppercase tracking-wider text-cyan-600">{batch.id}</p>
                          <h3 className="mt-2 text-lg font-black text-[#082B59]">{batch.course}</h3>
                        </div>
                        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#082B59]/5 text-cyan-700"><PortalIcon name="courses" size={19} /></span>
                      </div>
                      <div className="mt-5 space-y-3 text-sm">
                      <div className="flex justify-between gap-3"><span className="text-slate-400">Session</span><b className="text-right">{batch.sessionName}</b></div>
                        <div className="flex justify-between gap-3"><span className="text-slate-400">Room / Lab</span><b>{batch.room}</b></div>
                        <div className="flex justify-between gap-3"><span className="text-slate-400">Days</span><b className="text-right">{batch.days}</b></div>
                        <div className="flex justify-between gap-3"><span className="text-slate-400">Time</span><b className="text-right">{batch.time}</b></div>
                        <div className="flex justify-between gap-3 border-t border-slate-100 pt-3"><span className="text-slate-400">Course fee</span><b className="text-[#082B59]">Rs. {getCourseFee(batch.course, courses).toLocaleString()}</b></div>
                      </div>
                      <div className="mt-5 border-t border-slate-100 pt-4">
                        <div className="mb-2 flex justify-between text-xs font-bold">
                          <span className="text-slate-500">Enrolled students</span>
                          <span className="text-[#082B59]">{batch.enrolled} / {batch.capacity}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-cyan-500"
                            style={{ width: `${Math.min(100, (batch.enrolled / batch.capacity) * 100)}%` }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setSelectedBatch(batch); setModal("confirmBatchDelete"); }}
                        className="mt-4 min-h-11 w-full rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50"
                        aria-label={`Remove ${batch.id} batch`}
                      >
                        Remove Batch
                      </button>
                    </div>
                  ))}
                  {!matchingBatches.length && <EmptyState title="No batches found" message="No batches match this search." />}
                </div>
              </section>
            )}

            {batchView === "Attendance" && (
              <section>
                <SectionHeading
                  title="Attendance Register"
                  description="Update each student's daily attendance status."
                  action={
                    <button onClick={printAttendance} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold">
                      Print Register
                    </button>
                  }
                />
                <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
                  <Field label="Attendance date">
                    <input
                      type="date"
                      value={attendanceDate}
                      onChange={(e) => setAttendanceDate(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Filter by batch">
                    <select value={attendanceBatch} onChange={(e) => setAttendanceBatch(e.target.value)} className={inputClass}>
                      <option>All</option>
                      {batches.map((batch) => <option key={batch.id}>{batch.id}</option>)}
                    </select>
                  </Field>
                </div>

                <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {attendanceCounts.map((item) => (
                    <div key={item.status} className="rounded-2xl border border-slate-200 bg-white p-4">
                      <StatusBadge status={item.status} />
                      <p className="mt-3 text-2xl font-black text-[#082B59]">{item.count}</p>
                      <p className="text-xs text-slate-400">Students</p>
                    </div>
                  ))}
                </div>

                <div className="print-area space-y-3">
                  <div className="hidden print:block">
                    <h2 className="text-xl font-black">Oxford Academy — Attendance Register</h2>
                    <p>{attendanceDate} · {attendanceBatch}</p>
                  </div>
                  {filteredAttendance.map((item) => (
                    <div key={item.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
                      <div>
                        <p className="font-bold">{item.name}</p>
                        <p className="mt-1 text-xs text-slate-400">{item.id} · {item.batch}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {["Present", "Absent", "Late", "Excused"].map((status) => (
                          <button
                            key={status}
                            onClick={() => changeAttendance(item.id, status)}
                            className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                              item.status === status
                                ? "bg-[#082B59] text-white"
                                : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                            }`}
                          >
                            {status}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  {!filteredAttendance.length && (
                    <EmptyState title="No attendance records" message="No students are listed for this batch." />
                  )}
                </div>
              </section>
            )}

            {batchView === "Teachers" && (
              <section>
                <SectionHeading
                  title="Teacher Directory"
                  description="View teaching assignments and weekly timetable summaries."
                  action={
                    <button onClick={() => setModal("addTeacher")} className="rounded-xl bg-[#082B59] px-4 py-3 text-sm font-bold text-white">
                      + Add Teacher
                    </button>
                  }
                />
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {teachers.map((teacher) => (
                    <div key={teacher.id} className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center gap-3">
                        <PersonAvatar photo={teacher.photoDataUrl} gender={teacher.gender} avatarStyle={teacher.avatarStyle} name={teacher.name} className="h-14 w-14" />
                        <div>
                          <h3 className="font-black text-[#082B59]">{teacher.name}</h3>
                          <p className="text-xs text-slate-400">{teacher.id} · Teacher</p>
                        </div>
                      </div>
                      <div className="mt-5">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Assigned courses</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {teacher.courses.map((course) => (
                            <span key={course} className="rounded-lg bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-700">{course}</span>
                          ))}
                        </div>
                      </div>
                      <div className="mt-4 rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-bold text-slate-500">Weekly timetable</p>
                        <p className="mt-1 text-sm font-bold text-slate-800">{teacher.days}</p>
                        <p className="mt-1 text-xs text-slate-500">{teacher.time}</p>
                      </div>
                      <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
                        Access scope: teacher timetable and assigned class records only. Configure actual permissions through your authentication and database policies.
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* FACULTY DIRECTORY */}
        {activeTab === "teachers" && (
          <div key="teachers" className="admin-enter space-y-6">
            <SectionHeading
              eyebrow="Academic team"
              title="Teachers & Faculty"
              description="Review faculty assignments, schedules, contact details and performance notes."
              action={
                <button
                  type="button"
                  onClick={() => setModal("addTeacher")}
                  className="min-h-11 rounded-xl bg-[#082B59] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#103d76]"
                >
                  + Add Teacher
                </button>
              }
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Active faculty</p>
                <p className="mt-2 text-2xl font-black text-[#082B59]">{activeTeachers.filter((teacher) => teacher.status === "Active").length}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">On leave</p>
                <p className="mt-2 text-2xl font-black text-amber-600">{activeTeachers.filter((teacher) => teacher.status === "On Leave").length}</p>
              </div>
              <div className="rounded-2xl border border-[#F5B91B]/40 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Faculty records</p>
                <p className="mt-2 text-2xl font-black text-[#082B59]">{activeTeachers.length}</p>
              </div>
            </div>

            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <input
                value={teacherSearch}
                onChange={(event) => setTeacherSearch(event.target.value)}
                placeholder="Search faculty, course, phone, batch or qualification..."
                aria-label="Search teachers"
                className={inputClass}
              />
              <div className="admin-scroll flex gap-2 overflow-x-auto">
                {["All", "Active", "On Leave", "Archived"].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setTeacherFilter(status)}
                    className={`min-h-11 shrink-0 rounded-xl px-4 text-xs font-bold transition ${teacherFilter === status ? "bg-[#082B59] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredTeachers.length ? (
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {filteredTeachers.map((teacher) => (
                  <article key={teacher.id} className="flex min-w-0 flex-col rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#F5B91B]/50 hover:shadow-lg">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <PersonAvatar photo={teacher.photoDataUrl} gender={teacher.gender} avatarStyle={teacher.avatarStyle} name={teacher.name || "Faculty"} className="h-14 w-14" />
                        <div className="min-w-0">
                          <h3 className="truncate font-black text-[#082B59]">{teacher.name}</h3>
                          <p className="mt-0.5 text-xs text-slate-500">{teacher.role || "Instructor"} · {teacher.id}</p>
                        </div>
                      </div>
                      <StatusBadge status={teacher.status || "Active"} />
                    </div>

                    <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                      <InfoCell label="Phone / Contact" value={teacher.phone || "Not provided"} />
                      <InfoCell label="Qualification" value={teacher.qualification || "Not provided"} />
                    </div>
                    <div className="mt-3 rounded-xl bg-slate-50 p-3">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Assigned courses</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(teacher.courses || [teacher.course].filter(Boolean)).map((course) => (
                          <span key={course} className="rounded-lg bg-cyan-50 px-2.5 py-1.5 text-xs font-bold text-cyan-800">{course}</span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-3 rounded-xl border border-slate-100 p-3">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Assigned batch & schedule</p>
                      <p className="mt-2 break-words text-sm font-bold text-slate-700">{teacher.batch || "Batch to be assigned"}</p>
                      <p className="mt-1 text-xs text-slate-500">{teacher.days || "Schedule pending"} · {teacher.time || "Time pending"}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between rounded-xl bg-amber-50/70 px-3 py-2.5">
                      <span className="text-xs font-bold text-slate-600">Review summary</span>
                      <span className="inline-flex items-center gap-1 text-sm font-black text-amber-700"><PortalIcon name="star" size={15} />{Number(teacher.reviewRating || 0).toFixed(1)} / 5</span>
                    </div>
                    <p className="mt-3 min-h-10 break-words text-xs leading-relaxed text-slate-500">{teacher.reviewNotes || "No review notes recorded."}</p>
                    <div className="mt-auto flex gap-2 pt-4">
                      <button type="button" onClick={() => openTeacherReview(teacher)} className="min-h-11 flex-1 rounded-xl bg-[#082B59] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#103d76]">Review / Edit</button>
                      {teacher.status === "Archived"
                        ? <button type="button" onClick={() => restoreTeacher(teacher)} className="min-h-11 rounded-xl border border-emerald-200 px-3 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50">Restore</button>
                        : <button type="button" onClick={() => { setSelectedTeacher(teacher); setModal("removeTeacher"); }} className="min-h-11 rounded-xl border border-rose-200 px-3 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50">Remove</button>}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState title="No faculty found" message="Try another search or add a teacher to the directory." />
            )}
          </div>
        )}

        {/* COURSES & NOTICES */}
        {activeTab === "courses" && (
          <div key="courses" className="admin-enter space-y-8">
            <section>
              <SectionHeading
                eyebrow="Academic catalogue"
                title="Courses & Seat Availability"
                description="Manage the courses offered by Oxford Computer Center."
                action={<button type="button" onClick={() => { setNewCourseError(""); setModal("addCustomCourse"); }} className="min-h-11 rounded-xl bg-[#082B59] px-4 py-3 text-xs font-black text-white transition hover:bg-[#103d76]">+ Add Custom Course</button>}
              />
              <label className="mb-4 flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-500">
                <PortalIcon name="search" size={17} />
                <span className="sr-only">Search courses and notices</span>
                <input value={sectionSearch} onChange={(event) => setSectionSearch(event.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-800 outline-none" placeholder="Search courses and notices" />
              </label>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {matchingCourses.map((course) => {
                  const remaining = Math.max(0, course.seats - course.enrolled);
                  return (
                    <div key={course.id} className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
                      <div className="flex items-start justify-between gap-3">
                        <span className="rounded-xl bg-[#082B59] px-3 py-2 text-xs font-black text-white">{course.id}</span>
                        <span className={`rounded-full px-3 py-1 text-[10px] font-black ${course.available && remaining > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                          {course.available && remaining > 0 ? "Enrolling" : "Closed"}
                        </span>
                      </div>
                      <h3 className="mt-5 min-h-12 text-lg font-black leading-snug text-[#082B59]">{course.name}</h3>
                      <p className="mt-2 text-xs text-slate-400">{course.duration} · Rs. {Number(course.fee).toLocaleString()}</p>
                      <div className="mt-5 rounded-xl bg-slate-50 p-3">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-500">Seats remaining</span>
                          <b className="text-[#082B59]">{remaining}</b>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                          <div className="h-full rounded-full bg-cyan-500" style={{ width: `${course.seats > 0 ? Math.min(100, (course.enrolled / course.seats) * 100) : 0}%` }} />
                        </div>
                        <p className="mt-2 text-[10px] text-slate-400">{course.enrolled} enrolled of {course.seats} seats</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCourseEditor(course)}
                        className="mt-4 w-full rounded-xl border border-cyan-200 bg-cyan-50 py-3 text-xs font-black text-cyan-800 transition hover:border-cyan-300 hover:bg-cyan-100"
                      >
                        Edit Fee &amp; Seats
                      </button>
                      <button
                        onClick={() => toggleCourseAvailability(course.id)}
                        className={`mt-4 w-full rounded-xl py-3 text-xs font-black transition ${
                          course.available
                            ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                            : "bg-emerald-600 text-white hover:bg-emerald-700"
                        }`}
                      >
                        {course.available ? "Close Admissions" : "Open Admissions"}
                      </button>
                      {String(course.id).startsWith("CUSTOM-COURSE-") && <button type="button" onClick={() => { setSelectedCourse(course); setModal("confirmCourseDelete"); }} className="mt-2 min-h-11 w-full rounded-xl border border-rose-200 px-3 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50">Remove Custom Course</button>}
                    </div>
                  );
                })}
                {!matchingCourses.length && <EmptyState title="No courses found" message="No courses match this search." />}
              </div>
            </section>

            <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <SectionHeading
                eyebrow="Academy communication"
                title="Announcements & Notices"
                description="Publish important updates for students and teachers."
              />
              <form onSubmit={addNotice} className="mb-6 grid gap-3 rounded-2xl bg-slate-50 p-4">
                <Field label="Notice title">
                  <input
                    value={noticeForm.title}
                    onChange={(e) => setNoticeForm((v) => ({ ...v, title: e.target.value }))}
                    placeholder="e.g. New admissions announcement"
                    className={inputClass}
                    required
                  />
                </Field>
                <Field label="Notice message">
                  <textarea
                    value={noticeForm.message}
                    onChange={(e) => setNoticeForm((v) => ({ ...v, message: e.target.value }))}
                    placeholder="Write your announcement..."
                    className={`${inputClass} min-h-24 resize-y`}
                    required
                  />
                </Field>
                <div className="flex justify-end">
                  <button type="submit" className="rounded-xl bg-[#082B59] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#103d76]">
                    Publish Notice
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {matchingNotices.map((notice) => (
                  <div key={notice.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-100 p-4 sm:flex-row sm:items-start">
                    <div className="flex gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-lg text-amber-600">✦</div>
                      <div>
                        <h3 className="font-black text-slate-800">{notice.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-500">{notice.message}</p>
                        <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">{notice.date}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeNotice(notice.id)}
                      className="self-start rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {!notices.length && (
                  <EmptyState title="No announcements" message="Publish a notice to display it here." />
                )}
                {notices.length > 0 && !matchingNotices.length && <EmptyState title="No notices found" message="No notices match this search." />}
              </div>
            </section>
          </div>
        )}

        <PortalDashboardFooter portalLabel="Administration Control Center" />
      </main>

      {/* STUDENT PROFILE MODAL */}
      {modal === "student" && selectedStudent && (
        <Modal
          title="Student Profile"
          subtitle={`${selectedStudent.id} · Student record`}
          onClose={() => setModal(null)}
          wide
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#082B59] p-5 text-white">
            <div className="flex min-w-0 items-center gap-4">
              <PersonAvatar photo={selectedStudent.photoDataUrl} gender={selectedStudent.gender} avatarStyle={selectedStudent.avatarStyle} name={selectedStudent.name} className="h-16 w-16" />
              <div className="min-w-0">
                <h3 className="break-words text-xl font-black">{selectedStudent.name}</h3>
                <p className="mt-1 text-xs text-blue-200">{selectedStudent.course} · {selectedStudent.batch}</p>
              </div>
            </div>
            <button type="button" onClick={openStudentPhotoEditor} className="min-h-11 rounded-xl border border-white/25 px-4 text-sm font-bold text-white transition hover:bg-white/10">Edit Photo</button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <InfoCell label="Father / Guardian" value={selectedStudent.father} />
            <InfoCell label="Date of birth" value={selectedStudent.dob} />
            <InfoCell label="Qualification" value={selectedStudent.qualification} />
            <InfoCell label="Phone" value={selectedStudent.phone} />
            <InfoCell label="Email" value={selectedStudent.email || "Not recorded"} />
            <InfoCell label="Course" value={selectedStudent.course} />
            <InfoCell label="Batch" value={selectedStudent.batch} />
            <InfoCell label="Monthly fee" value={`Rs. ${studentFeeAmount(selectedStudent, courses).toLocaleString()}`} />
            <InfoCell label="Due date" value={selectedStudent.dueDate} />
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Fee status</p>
              <div className="mt-2"><StatusBadge status={selectedStudent.feeStatus} /></div>
            </div>
          </div>

          {selectedStudent.email && <div className="mt-4 rounded-xl border border-cyan-200 bg-cyan-50 p-4">
            <p className="text-sm font-bold text-[#082B59]">Portal access email</p>
            <p className="mt-1 text-xs leading-5 text-slate-600">This opens the device email app with a draft. No email delivery service is configured in this project, so review and send the message from your email account.</p>
            <a className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-[#082B59] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#103d76]" href={`mailto:${selectedStudent.email}?subject=${encodeURIComponent("Oxford Academy portal access")}&body=${encodeURIComponent(`Hello ${selectedStudent.name},\n\nYour student record is ready at Oxford Computer Center & Oxford Academy Nushki.\nStudent ID: ${selectedStudent.id}\nPortal: ${window.location.origin}/login\n\nSign in or create your account using this email address. Contact the academy office if you need help linking your portal account.\n\nOxford Academy`)}`}>
              Draft Portal Access Email
            </a>
          </div>}

          <div className="mt-6">
            <h4 className="mb-3 font-black text-slate-800">Payment History</h4>
            {selectedStudent.history?.length ? (
              <div className="space-y-2">
                {selectedStudent.history.map((payment) => (
                  <div key={payment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-3">
                    <div>
                      <p className="text-sm font-bold">{payment.id}</p>
                      <p className="mt-1 text-xs text-slate-400">{payment.date}</p>
                    </div>
                    <p className="font-black text-emerald-700">Rs. {Number(payment.amount ?? studentFeeAmount(selectedStudent, courses)).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No payment history recorded yet.</p>
            )}
          </div>

          {selectedStudent.feeStatus === "Due" && (
            <button
              onClick={() => markPaid(selectedStudent)}
              className="mt-6 w-full rounded-xl bg-emerald-600 py-3.5 text-sm font-black text-white transition hover:bg-emerald-700"
            >
              Mark Fee as Paid
            </button>
          )}
          <button
            onClick={() => setModal("confirmStudentDelete")}
            className="mt-3 w-full rounded-xl border border-rose-200 bg-rose-50 py-3.5 text-sm font-black text-rose-700 transition hover:border-rose-300 hover:bg-rose-100"
          >
            Delete Student Record
          </button>
        </Modal>
      )}

      {modal === "studentPhoto" && selectedStudent && (
        <Modal title="Update Student Photo" subtitle={`${selectedStudent.id} · ${selectedStudent.name}`} onClose={() => setModal("student")}>
          <form onSubmit={saveStudentPhoto} className="space-y-4">
            <p className="text-sm leading-6 text-slate-600">Choose a male or female avatar, or select a compressed image from the device gallery. The preview changes immediately.</p>
            <ProfilePhotoPicker
              name={selectedStudent.name}
              gender={selectedStudent.gender}
              photo={studentPhotoForm.photoDataUrl}
              avatarStyle={studentPhotoForm.avatarStyle}
              onAvatar={(avatarStyle) => setStudentPhotoForm({ avatarStyle, photoDataUrl: "" })}
              onGallery={(file) => selectProfilePhoto(file, setStudentPhotoForm)}
              error={profilePhotoError}
            />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setModal("student")} className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50">Cancel</button>
              <button type="submit" className="min-h-11 rounded-xl bg-[#082B59] px-4 text-sm font-bold text-white transition hover:bg-[#103d76]">Save Photo</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === "confirmStudentDelete" && selectedStudent && (
        <Modal
          title="Delete student record?"
          subtitle={selectedStudent.id}
          onClose={() => setModal("student")}
        >
          <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4">
            <p className="font-bold text-slate-800">Remove {selectedStudent.name} from the active roster?</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              This removes the student&apos;s fee record, attendance, evaluation, and batch enrollment count. A linked approved admission will be marked Revoked.
            </p>
          </div>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              onClick={() => setModal("student")}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
            >
              Keep Student
            </button>
            <button
              onClick={() => handleDeleteStudent(selectedStudent)}
              className="rounded-xl bg-rose-600 px-4 py-3 text-sm font-black text-white transition hover:bg-rose-700"
            >
              Delete Student
            </button>
          </div>
        </Modal>
      )}

      {modal === "confirmBatchDelete" && selectedBatch && (
        <Modal
          title="Remove this batch?"
          subtitle={`${selectedBatch.id} · ${selectedBatch.course}`}
          onClose={() => { setSelectedBatch(null); setModal(null); }}
        >
          <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4">
            <p className="font-bold text-slate-800">Remove {selectedBatch.id} from the active schedule?</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {batches.filter((batch) => String(batch.id) === String(selectedBatch.id)).length > 1
                ? "This ID is duplicated. Every matching batch row and its batch-linked records will be removed."
                : "Enrolled students stay in the course roster and become unassigned. Batch attendance, syllabus progress, teacher assignment references, and batch-targeted assignments are removed."}
            </p>
          </div>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => { setSelectedBatch(null); setModal(null); }}
              className="min-h-11 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
            >
              Keep Batch
            </button>
            <button
              type="button"
              onClick={() => handleDeleteBatch(selectedBatch)}
              className="min-h-11 rounded-xl bg-rose-600 px-4 py-3 text-sm font-black text-white transition hover:bg-rose-700"
            >
              Remove Batch
            </button>
          </div>
        </Modal>
      )}

      {/* ADMISSION DETAILS MODAL */}
      {modal === "admission" && selectedAdmission && (
        <Modal
          title="Admission Application"
          subtitle={selectedAdmission.id}
          onClose={() => setModal(null)}
        >
          <div className="mb-5 flex items-center gap-3 rounded-2xl bg-slate-50 p-4">
            <PersonAvatar photo={selectedAdmission.photoDataUrl} gender={selectedAdmission.gender} avatarStyle={selectedAdmission.avatarStyle} name={selectedAdmission.name} className="h-14 w-14" />
            <div>
              <p className="font-black text-slate-800">{selectedAdmission.name}</p>
              <p className="text-xs text-slate-500">{selectedAdmission.course}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InfoCell label="Father / Guardian" value={selectedAdmission.father} />
            <InfoCell label="Phone" value={selectedAdmission.phone} />
            <InfoCell label="Date of birth" value={selectedAdmission.dob} />
            <InfoCell label="Qualification" value={selectedAdmission.qualification} />
            <InfoCell label="Applicant notes" value={selectedAdmission.notes} />
            <InfoCell label="Course fee" value={`Rs. ${getCourseFee(selectedAdmission.course, courses, Number(selectedAdmission.fee) || COURSE_FEE).toLocaleString()}`} />
            <InfoCell label="Seat availability" value={(() => { const course = getCourseRecord(selectedAdmission.course, courses); return course ? `${Math.max(0, course.seats - course.enrolled)} of ${course.seats} remaining` : "To be confirmed"; })()} />
            <InfoCell label="Preferred session" value={selectedAdmission.preferredBatch || selectedAdmission.batch} />
            <InfoCell label="Class days" value={selectedAdmission.days || SCHOOL_DAYS} />
            <InfoCell label="Session time" value={selectedAdmission.time || "To be confirmed"} />
            <InfoCell label="Application date" value={selectedAdmission.date} />
            <InfoCell label="Submitted at" value={selectedAdmission.submittedAtLabel || selectedAdmission.submittedAt} />
            <InfoCell label="Current status" value={selectedAdmission.status} />
            <InfoCell label="Email" value={selectedAdmission.email || "Not provided"} />
            <InfoCell label="Gender" value={selectedAdmission.gender || "Not specified"} />
            <InfoCell label="Readiness" value={selectedAdmission.readinessStatus ? `${selectedAdmission.readinessStatus} · ${selectedAdmission.readinessPercent ?? 0}% able` : "Not assessed"} />
            <InfoCell label="Estimated skill level" value={selectedAdmission.skillLevel || "Not assessed"} />
            {selectedAdmission.skillLevelAssessment && <div className="col-span-2 rounded-xl border border-cyan-200 bg-cyan-50 p-3 text-xs leading-5 text-slate-700">{selectedAdmission.skillLevelAssessment}</div>}
            {selectedAdmission.prerequisiteCourse && <InfoCell label="Suggested prerequisite" value={selectedAdmission.prerequisiteCourse} />}
          </div>
          {Array.isArray(selectedAdmission.readinessQuestions) && selectedAdmission.readinessQuestions.length > 0 && <section className="mt-4 space-y-2" aria-label="Applicant readiness responses">
            <h3 className="text-xs font-black uppercase tracking-wide text-slate-500">Applicant&apos;s written readiness answers</h3>
            {selectedAdmission.readinessQuestions.map((question, index) => <article key={question.id || index} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="text-xs font-bold text-[#082B59]">{index + 1}. {question.prompt}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{selectedAdmission.readinessAnswers?.[question.id] || "No answer recorded."}</p><p className="mt-1 text-[11px] font-semibold text-slate-500">Response estimate: {selectedAdmission.answerScores?.[question.id] ?? "—"}%</p></article>)}
          </section>}
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <label className="block text-xs font-black text-slate-700" htmlFor="admission-recommendation">Recommendation for the applicant</label>
            <p className="mt-1 text-xs leading-5 text-slate-600">For example: complete Basic Computer first, then apply for Web Development.</p>
            <textarea id="admission-recommendation" rows={3} value={admissionRecommendation} onChange={(event) => setAdmissionRecommendation(event.target.value)} className={`${inputClass} mt-2 resize-y`} placeholder="Optional course preparation recommendation" />
            <button type="button" onClick={saveAdmissionRecommendation} className="mt-3 min-h-11 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-black text-[#082B59] transition hover:bg-amber-100">Save Recommendation</button>
          </div>
          <div className="mt-6">
            <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-400">Update application status</p>
            <div className="grid grid-cols-2 gap-2">
              {["Under Review", "Approved", "Waitlisted", "Rejected", "Revoked"].map((status) => (
                <button
                  key={status}
                  onClick={() => updateAdmissionStatus(selectedAdmission.id, status)}
                  disabled={status === "Approved" && (() => { const course = getCourseRecord(selectedAdmission.course, courses); return Boolean(course && (!course.available || course.enrolled >= course.seats)); })()}
                  title={status === "Approved" ? "Approval requires an open course with remaining seats." : undefined}
                  className="rounded-xl border border-slate-200 px-3 py-3 text-xs font-bold transition hover:border-cyan-300 hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}

      {modal === "adminProfile" && (
        <Modal title="Administrator Profile Photo" subtitle="Your avatar is saved to your own account immediately." onClose={() => setModal(null)}>
          <div className="mb-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <PersonAvatar photo={ownPhotoRecord?.photoDataUrl} avatarStyle={ownPhotoRecord?.avatarStyle} name={adminName} className="h-14 w-14" />
            <div className="min-w-0"><p className="break-words font-black text-[#082B59]">{adminName}</p><p className="break-all text-xs text-slate-500">{adminEmail || "Administrator account"}</p></div>
          </div>
          {adminPhotoMessage && <p role="status" className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{adminPhotoMessage}</p>}
          <ProfilePhotoPicker
            name={adminName}
            avatarStyle={adminPhotoForm.avatarStyle}
            photo={adminPhotoForm.photoDataUrl}
            onAvatar={(avatarStyle) => { setAdminPhotoForm({ photoDataUrl: "", avatarStyle }); void saveAdminPhoto("", avatarStyle); }}
            onGallery={changeAdminGalleryPhoto}
            error={profilePhotoError}
          />
          {adminPhotoBusy && <p role="status" className="mt-3 text-sm font-semibold text-cyan-800">Saving profile photo…</p>}
        </Modal>
      )}

      {modal === "summary" && (
        <Modal
          title="Academy Summary"
          subtitle={`${currentDateLabel} · Academic session ${academicYear}`}
          onClose={() => setModal(null)}
          wide
        >
          <div className="print-area rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex flex-col items-center border-b border-slate-200 pb-5 text-center sm:flex-row sm:justify-between sm:text-left">
              <div>
                <p className="text-xs font-black uppercase tracking-[.2em] text-cyan-700">Oxford Computer Center</p>
                <h3 className="mt-1 text-xl font-black text-[#082B59]">Oxford Academy Nushki</h3>
                <p className="mt-1 text-xs text-slate-500">Established 2015 · Session {academicYear}</p>
              </div>
              <div className="mt-3 text-center sm:mt-0 sm:text-right">
                <p dir="rtl" className="text-lg font-bold text-[#082B59]">رب زدني علماً</p>
                <p className="mt-1 text-xs font-semibold tracking-wide text-slate-500">Learn • Grow • Excel</p>
              </div>
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-400">Academy snapshot · {currentDateLabel}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <InfoCell label="Total students" value={students.length} />
              <InfoCell label="Active batches" value={batches.length} />
              <InfoCell label="New admissions" value={newAdmissions} />
              <InfoCell label="Fee outstanding" value={`Rs. ${totalDue.toLocaleString()}`} />
              <InfoCell label="Fee collected today" value={`Rs. ${collectedToday.toLocaleString()}`} />
              <InfoCell label="Active faculty" value={activeTeachers.length} />
              <InfoCell label="Course fee schedule" value={courses.map((course) => `${course.name}: Rs. ${Number(course.fee).toLocaleString()}`).join(" · ")} />
              <InfoCell label="Attendance present" value={`${selectedStudentAttendance.filter((item) => item.status === "Present").length} / ${selectedStudentAttendance.length}`} />
            </div>
          </div>
          <button
            type="button"
            onClick={printSummary}
            className="no-print mt-5 w-full rounded-xl bg-[#082B59] py-3.5 text-sm font-black text-white transition hover:bg-[#103d76] active:scale-[.99]"
          >
            Print Summary
          </button>
        </Modal>
      )}

      {/* RECEIPT PREVIEW */}
      {modal === "receipt" && receipt && (
        <Modal
          title="Payment Receipt Preview"
          subtitle="Review the receipt before printing."
          onClose={() => setModal(null)}
        >
          <div className="print-area rounded-2xl border-2 border-dashed border-slate-300 bg-white p-5">
            <div className="text-center">
              <div className="mx-auto mb-3 grid h-20 w-20 place-items-center sm:h-24 sm:w-24">
                {logoFailed ? (
                  <span className="grid h-full w-full place-items-center rounded-lg bg-[#F5B91B] text-xs font-black text-[#082B59]">OA</span>
                ) : (
                  <img
                    src={academyLogo}
                    alt="Oxford Academy crest"
                    className="h-full w-full object-contain drop-shadow-md"
                    onError={() => setLogoFailed(true)}
                  />
                )}
              </div>
              <h3 className="text-lg font-black text-[#082B59]">OXFORD COMPUTER CENTER</h3>
              <p className="text-xs font-semibold text-slate-500">Oxford Academy · Nushki</p>
              <p className="mt-1 text-xs text-slate-400">Established 2015</p>
              <div className="my-4 border-t border-dashed border-slate-300" />
              <p className="text-sm font-black uppercase tracking-widest text-emerald-700">Payment Receipt</p>
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-3"><span className="text-slate-500">Receipt ID</span><b className="text-right">{receipt.id}</b></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500">Student</span><b>{receipt.student.name}</b></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500">Student ID</span><b>{receipt.student.id}</b></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500">Course</span><b className="text-right">{receipt.student.course}</b></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500">Batch</span><b>{receipt.student.batch}</b></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500">Payment date</span><b>{receipt.date}</b></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500">Date / time</span><b className="text-right">{receipt.timestamp || receipt.date}</b></div>
              <div className="my-3 border-t border-dashed border-slate-300" />
              <div className="flex justify-between gap-3 text-base">
                <span className="font-bold">Amount received</span>
                <b className="text-emerald-700">Rs. {receipt.amount.toLocaleString()}</b>
              </div>
              <div className="flex justify-between gap-3"><span className="text-slate-500">Payment status</span><StatusBadge status="Paid" /></div>
            </div>

            <div className="mt-6 border-t border-dashed border-slate-300 pt-4 text-center">
              <p className="text-xs font-bold text-slate-700">Thank you for choosing Oxford Academy.</p>
              <p className="mt-1 text-[10px] text-slate-400">Learn • Grow • Excel</p>
            </div>
          </div>
          <button
            onClick={printReceipt}
            className="no-print mt-5 w-full rounded-xl bg-[#082B59] py-3.5 text-sm font-black text-white transition hover:bg-[#103d76]"
          >
            Print Receipt
          </button>
        </Modal>
      )}

      {/* ADD STUDENT */}
      {modal === "addStudent" && (
        <Modal title="Add New Student" subtitle="Create a student record." onClose={() => setModal(null)}>
          <form onSubmit={addStudent} className="space-y-4">
            <Field label="Student name">
              <input className={inputClass} value={studentForm.name} onChange={(e) => setStudentForm((v) => ({ ...v, name: e.target.value }))} required placeholder="Enter full name" />
            </Field>
            <Field label="Father / Guardian name">
              <input className={inputClass} value={studentForm.father} onChange={(e) => setStudentForm((v) => ({ ...v, father: e.target.value }))} placeholder="Enter guardian name" />
            </Field>
            <Field label="Phone number">
              <input className={inputClass} value={studentForm.phone} onChange={(e) => setStudentForm((v) => ({ ...v, phone: e.target.value }))} required placeholder="03XXXXXXXXX" />
            </Field>
            <Field label="Email for portal access">
              <input type="email" className={inputClass} value={studentForm.email} onChange={(e) => { setStudentForm((v) => ({ ...v, email: e.target.value })); setStudentFormError(""); }} required autoComplete="email" placeholder="student@example.com" />
            </Field>
            <p className="-mt-2 text-xs leading-5 text-slate-500">After saving, use the student profile&apos;s “Draft Portal Access Email” action to prepare a message in your email app.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Gender">
                <select className={inputClass} value={studentForm.gender} onChange={(e) => updateStudentGender(e.target.value)} required>
                  <option value="">Choose gender</option><option value="Male">Male</option><option value="Female">Female</option>
                </select>
              </Field>
              <div><span className="mb-1.5 block text-xs font-bold text-slate-600">Student photo (optional)</span><ProfilePhotoPicker name={studentForm.name || "Student"} gender={studentForm.gender} photo={studentForm.photoDataUrl} avatarStyle={studentForm.avatarStyle} onAvatar={(avatarStyle) => setStudentForm((current) => ({ ...current, avatarStyle, photoDataUrl: "" }))} onGallery={(file) => selectProfilePhoto(file, setStudentForm)} error={profilePhotoError} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Course">
                <select className={inputClass} value={studentForm.course} onChange={(e) => updateStudentCourse(e.target.value)}>
                  {courses.map((c) => <option key={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Batch">
                <select className={inputClass} value={studentForm.batch} onChange={(e) => { setStudentForm((v) => ({ ...v, batch: e.target.value })); setStudentFormError(""); }}>
                  {!eligibleStudentBatches.length && <option value="">Choose gender and create a matching course/session batch</option>}
                  {eligibleStudentBatches.map((b) => <option key={b.id} value={b.id}>{b.id} · {b.sessionName}</option>)}
                </select>
              </Field>
              <Field label="Qualification">
                <select className={inputClass} value={studentForm.qualification} onChange={(e) => setStudentForm((v) => ({ ...v, qualification: e.target.value }))}>
                  <option>Matric</option>
                  <option>Intermediate</option>
                  <option>Graduate</option>
                  <option>Other</option>
                </select>
              </Field>
              <Field label="Course fee">
                <div className={`${inputClass} flex items-center justify-between bg-slate-50 font-black text-[#082B59]`}>
                  <span>Rs. {getCourseFee(studentForm.course, courses).toLocaleString()}</span>
                  <span className="text-xs font-semibold text-slate-500">PKR</span>
                </div>
              </Field>
            </div>
            {studentFormError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{studentFormError}</p>}
            <button type="submit" className="w-full rounded-xl bg-[#082B59] py-3.5 text-sm font-black text-white hover:bg-[#103d76]">
              Create Student Record
            </button>
          </form>
        </Modal>
      )}

      {/* ADD TEACHER */}
      {modal === "addTeacher" && (
        <Modal title="Add Teacher" subtitle="Create a complete faculty directory entry." onClose={() => setModal(null)} wide>
          <form onSubmit={addTeacher} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <input className={inputClass} value={teacherForm.name} onChange={(e) => setTeacherForm((v) => ({ ...v, name: e.target.value }))} required placeholder="Enter full name" />
              </Field>
              <Field label="Phone / contact">
                <input className={inputClass} value={teacherForm.phone} onChange={(e) => setTeacherForm((v) => ({ ...v, phone: e.target.value }))} required placeholder="03XXXXXXXXX" />
              </Field>
              <Field label="Gender (for profile avatar)">
                <select className={inputClass} value={teacherForm.gender} onChange={(e) => setTeacherForm((v) => ({ ...v, gender: e.target.value }))}><option value="">Not specified</option><option value="Male">Male</option><option value="Female">Female</option></select>
              </Field>
              <div><span className="mb-1.5 block text-xs font-bold text-slate-600">Faculty photo (optional)</span><ProfilePhotoPicker name={teacherForm.name || "Faculty"} gender={teacherForm.gender} photo={teacherForm.photoDataUrl} avatarStyle={teacherForm.avatarStyle} onAvatar={(avatarStyle) => setTeacherForm((current) => ({ ...current, avatarStyle, photoDataUrl: "" }))} onGallery={(file) => selectProfilePhoto(file, setTeacherForm)} error={profilePhotoError} /></div>
              <Field label="Email (optional, for faculty profile matching)">
                <input type="email" className={inputClass} value={teacherForm.email} onChange={(e) => setTeacherForm((v) => ({ ...v, email: e.target.value }))} placeholder="teacher@example.com" />
              </Field>
              <Field label="Role / designation">
                <input className={inputClass} value={teacherForm.role} onChange={(e) => setTeacherForm((v) => ({ ...v, role: e.target.value }))} placeholder="Instructor" />
              </Field>
              <Field label="Assigned course">
                <select className={inputClass} value={teacherForm.course} onChange={(e) => setTeacherForm((v) => ({ ...v, course: e.target.value }))}>
                  {courses.map((course) => <option key={course.id} value={course.name}>{course.name}</option>)}
                </select>
              </Field>
              <Field label="Assigned batch">
                <select className={inputClass} value={teacherForm.batch} onChange={(e) => setTeacherForm((v) => ({ ...v, batch: e.target.value }))}>
                  {!batches.length && <option value="">Unassigned</option>}
                  {batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.id} · {batch.course} · {batch.sessionName}</option>)}
                </select>
              </Field>
              <Field label="Teaching days">
                <input className={inputClass} value={SCHOOL_DAYS} readOnly />
              </Field>
              <Field label="Schedule / timings">
                <input className={inputClass} value={batches.find((batch) => batch.id === teacherForm.batch)?.time || DEFAULT_SESSION_TIME} readOnly aria-label="Assigned session timings" />
              </Field>
              <Field label="Status">
                <select className={inputClass} value={teacherForm.status} onChange={(e) => setTeacherForm((v) => ({ ...v, status: e.target.value }))}>
                  <option>Active</option>
                  <option>On Leave</option>
                </select>
              </Field>
              <Field label="Qualification / notes">
                <input className={inputClass} value={teacherForm.qualification} onChange={(e) => setTeacherForm((v) => ({ ...v, qualification: e.target.value }))} placeholder="Degree, certification or notes" />
              </Field>
            </div>
            <Field label="Initial review notes">
              <textarea className={`${inputClass} min-h-20 resize-y`} value={teacherForm.reviewNotes} onChange={(e) => setTeacherForm((v) => ({ ...v, reviewNotes: e.target.value }))} placeholder="Optional performance or onboarding notes" />
            </Field>
            <button type="submit" className="w-full rounded-xl bg-[#082B59] py-3.5 text-sm font-black text-white">
              Add Teacher
            </button>
          </form>
        </Modal>
      )}

      {/* FACULTY REVIEW / EDIT */}
      {modal === "teacherReview" && selectedTeacher && (
        <Modal title="Faculty Review" subtitle={`${selectedTeacher.id} · Review profile, assignment and status.`} onClose={() => setModal(null)} wide>
          <form onSubmit={saveTeacherReview} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <input className={inputClass} value={teacherReviewForm.name} onChange={(e) => setTeacherReviewForm((v) => ({ ...v, name: e.target.value }))} required />
              </Field>
              <Field label="Phone / contact">
                <input className={inputClass} value={teacherReviewForm.phone} onChange={(e) => setTeacherReviewForm((v) => ({ ...v, phone: e.target.value }))} required />
              </Field>
              <Field label="Gender (for profile avatar)">
                <select className={inputClass} value={teacherReviewForm.gender} onChange={(e) => setTeacherReviewForm((v) => ({ ...v, gender: e.target.value }))}><option value="">Not specified</option><option value="Male">Male</option><option value="Female">Female</option></select>
              </Field>
              <div><span className="mb-1.5 block text-xs font-bold text-slate-600">Faculty photo (optional)</span><ProfilePhotoPicker name={teacherReviewForm.name || "Faculty"} gender={teacherReviewForm.gender} photo={teacherReviewForm.photoDataUrl} avatarStyle={teacherReviewForm.avatarStyle} onAvatar={(avatarStyle) => setTeacherReviewForm((current) => ({ ...current, avatarStyle, photoDataUrl: "" }))} onGallery={(file) => selectProfilePhoto(file, setTeacherReviewForm)} error={profilePhotoError} /></div>
              <Field label="Email (optional)">
                <input type="email" className={inputClass} value={teacherReviewForm.email} onChange={(e) => setTeacherReviewForm((v) => ({ ...v, email: e.target.value }))} />
              </Field>
              <Field label="Role / designation">
                <input className={inputClass} value={teacherReviewForm.role} onChange={(e) => setTeacherReviewForm((v) => ({ ...v, role: e.target.value }))} />
              </Field>
              <Field label="Assigned course">
                <select className={inputClass} value={teacherReviewForm.course} onChange={(e) => setTeacherReviewForm((v) => ({ ...v, course: e.target.value }))}>
                  {courses.map((course) => <option key={course.id} value={course.name}>{course.name}</option>)}
                </select>
              </Field>
              <Field label="Assigned batch">
                <select className={inputClass} value={teacherReviewForm.batch} onChange={(e) => setTeacherReviewForm((v) => ({ ...v, batch: e.target.value }))}>
                  {batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.id} · {batch.course} · {batch.sessionName}</option>)}
                  {!batches.some((batch) => batch.id === teacherReviewForm.batch) && teacherReviewForm.batch && <option value={teacherReviewForm.batch}>{teacherReviewForm.batch}</option>}
                </select>
              </Field>
              <Field label="Teaching days">
                <input className={inputClass} value={SCHOOL_DAYS} readOnly />
              </Field>
              <Field label="Schedule / timings">
                <input className={inputClass} value={batches.find((batch) => batch.id === teacherReviewForm.batch.split(",")[0].trim())?.time || DEFAULT_SESSION_TIME} readOnly aria-label="Assigned session timings" />
              </Field>
              <Field label="Status">
                <select className={inputClass} value={teacherReviewForm.status} onChange={(e) => setTeacherReviewForm((v) => ({ ...v, status: e.target.value }))}>
                  <option>Active</option>
                  <option>On Leave</option>
                </select>
              </Field>
              <Field label="Qualification">
                <input className={inputClass} value={teacherReviewForm.qualification} onChange={(e) => setTeacherReviewForm((v) => ({ ...v, qualification: e.target.value }))} />
              </Field>
              <Field label="Review rating (0-5)">
                <input type="number" min="0" max="5" step="0.1" className={inputClass} value={teacherReviewForm.reviewRating} onChange={(e) => setTeacherReviewForm((v) => ({ ...v, reviewRating: e.target.value }))} />
              </Field>
            </div>
            <Field label="Review notes / remarks">
              <textarea className={`${inputClass} min-h-24 resize-y`} value={teacherReviewForm.reviewNotes} onChange={(e) => setTeacherReviewForm((v) => ({ ...v, reviewNotes: e.target.value }))} placeholder="Record review summary and follow-up notes" />
            </Field>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setModal(null)} className="min-h-11 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600">Cancel</button>
              <button type="submit" className="min-h-11 rounded-xl bg-[#082B59] px-5 py-3 text-sm font-black text-white transition hover:bg-[#103d76]">Save Faculty Review</button>
            </div>
          </form>
        </Modal>
      )}

      {/* FACULTY REMOVE CONFIRMATION */}
      {modal === "removeTeacher" && selectedTeacher && (
        <Modal title="Remove Faculty Member" subtitle="Confirm this roster change." onClose={() => setModal(null)}>
          <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4">
            <p className="font-black text-slate-800">Archive {selectedTeacher.name} from the active roster?</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">This removes the teacher from the active faculty list and global search. The record remains archived in this dashboard session.</p>
          </div>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setModal(null)} className="min-h-11 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600">Cancel</button>
            <button type="button" onClick={archiveTeacher} className="min-h-11 rounded-xl bg-rose-600 px-5 py-3 text-sm font-black text-white transition hover:bg-rose-700">Confirm Remove</button>
          </div>
        </Modal>
      )}

      {modal === "addCustomCourse" && (
        <Modal title="Add Custom Course" subtitle="New courses appear in the catalog and admission selectors." onClose={() => setModal(null)}>
          <form onSubmit={addCustomCourse} className="space-y-4">
            <Field label="Course name">
              <input className={inputClass} value={newCourseForm.name} onChange={(event) => { setNewCourseForm((current) => ({ ...current, name: event.target.value })); setNewCourseError(""); }} required maxLength={80} placeholder="e.g. Digital Marketing" />
            </Field>
            <Field label="Duration">
              <input className={inputClass} value={newCourseForm.duration} onChange={(event) => setNewCourseForm((current) => ({ ...current, duration: event.target.value }))} maxLength={60} placeholder="e.g. 8 Weeks" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Course fee (PKR)">
                <input type="number" min="0" step="1" className={inputClass} value={newCourseForm.fee} onChange={(event) => { setNewCourseForm((current) => ({ ...current, fee: event.target.value })); setNewCourseError(""); }} required />
              </Field>
              <Field label="Course seats">
                <input type="number" min="0" step="1" className={inputClass} value={newCourseForm.seats} onChange={(event) => { setNewCourseForm((current) => ({ ...current, seats: event.target.value })); setNewCourseError(""); }} required />
              </Field>
            </div>
            {newCourseError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{newCourseError}</p>}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setModal(null)} className="min-h-11 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600">Cancel</button><button type="submit" className="min-h-11 rounded-xl bg-[#082B59] px-5 py-3 text-sm font-black text-white transition hover:bg-[#103d76]">Add Course</button></div>
          </form>
        </Modal>
      )}

      {modal === "confirmCourseDelete" && selectedCourse && (
        <Modal title="Remove custom course?" subtitle={selectedCourse.name} onClose={() => { setSelectedCourse(null); setModal(null); }}>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4"><p className="font-bold text-slate-800">Remove {selectedCourse.name} from the course catalog?</p><p className="mt-2 text-sm leading-6 text-slate-600">Courses that have students, active applications, batches, teacher assignments, or targeted assignments cannot be removed. Default academy courses are protected.</p></div>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => { setSelectedCourse(null); setModal(null); }} className="min-h-11 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600">Keep Course</button><button type="button" onClick={confirmDeleteCustomCourse} className="min-h-11 rounded-xl bg-rose-600 px-4 py-3 text-sm font-black text-white">Remove Course</button></div>
        </Modal>
      )}

      {modal === "editCourse" && (
        <Modal title="Edit Course Fee & Seats" subtitle={courseForm.name} onClose={() => setModal(null)}>
          <form onSubmit={saveCourseSettings} className="space-y-4">
            <Field label="Course name">
              <input className={inputClass} value={courseForm.name} readOnly />
            </Field>
            <Field label="Course fee (PKR)">
              <input type="number" min="0" step="1" className={inputClass} value={courseForm.fee} onChange={(event) => { setCourseForm((current) => ({ ...current, fee: event.target.value })); setCourseFormError(""); }} required />
            </Field>
            <Field label="Course seats">
              <input type="number" min="0" step="1" className={inputClass} value={courseForm.seats} onChange={(event) => { setCourseForm((current) => ({ ...current, seats: event.target.value })); setCourseFormError(""); }} required />
            </Field>
            {courseFormError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{courseFormError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModal(null)} className="min-h-11 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600">Cancel</button>
              <button type="submit" className="min-h-11 rounded-xl bg-[#082B59] px-5 py-3 text-sm font-black text-white transition hover:bg-[#103d76]">Save Course</button>
            </div>
          </form>
        </Modal>
      )}

      {/* EDIT SESSION TIMINGS */}
      {modal === "sessionTimings" && (
        <Modal title="Edit Session Timings" subtitle="Timing changes apply to every course assigned to that session." onClose={() => setModal(null)} wide>
          <form onSubmit={saveSessionTimings} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              {sessions.map((session) => {
                const edited = sessionForm.find((item) => item.id === session.id) || session;
                return (
                  <section key={session.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <h3 className="font-black text-[#082B59]">{session.name}</h3>
                    <p className="mt-1 text-xs text-slate-500">{session.days} · {session.audience}</p>
                    <label className="mt-4 block text-xs font-bold text-slate-600">
                      Start time
                      <input
                        type="time"
                        required
                        value={edited.startTime}
                        onChange={(event) => {
                          setSessionForm((current) => current.map((item) => item.id === session.id ? { ...item, startTime: event.target.value } : item));
                          setSessionFormError("");
                        }}
                        className={`${inputClass} mt-1.5`}
                      />
                    </label>
                    <label className="mt-3 block text-xs font-bold text-slate-600">
                      End time
                      <input
                        type="time"
                        required
                        value={edited.endTime}
                        onChange={(event) => {
                          setSessionForm((current) => current.map((item) => item.id === session.id ? { ...item, endTime: event.target.value } : item));
                          setSessionFormError("");
                        }}
                        className={`${inputClass} mt-1.5`}
                      />
                    </label>
                  </section>
                );
              })}
            </div>
            {sessionFormError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{sessionFormError}</p>}
            <div className="flex justify-end">
              <button type="submit" className="min-h-11 rounded-xl bg-[#082B59] px-5 py-3 text-sm font-black text-white transition hover:bg-[#103d76]">Save Session Timings</button>
            </div>
          </form>
        </Modal>
      )}

      {/* CREATE BATCH */}
      {modal === "addBatch" && (
        <Modal title="Create New Batch" subtitle="Add a course batch and schedule." onClose={() => setModal(null)}>
          <form onSubmit={addBatch} className="space-y-4">
            <Field label="Batch ID">
              <input className={inputClass} value={batchForm.id} onChange={(e) => setBatchForm((v) => ({ ...v, id: e.target.value.toUpperCase() }))} required placeholder="e.g. WD-02" />
            </Field>
            <Field label="Course">
              <select className={inputClass} value={batchForm.course} onChange={(e) => setBatchForm((v) => ({ ...v, course: e.target.value }))}>
                {courses.map((c) => <option key={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Room / Lab">
              <input className={inputClass} value={ACADEMY_LAB_NAME} readOnly aria-label="Academy computer lab" />
            </Field>
            <Field label="Session">
              <select className={inputClass} value={batchForm.sessionId} onChange={(e) => setBatchForm((v) => ({ ...v, sessionId: e.target.value }))}>
                {sessions.map((session) => <option key={session.id} value={session.id}>{session.name} · {session.time}</option>)}
              </select>
            </Field>
            <Field label="Class days">
              <input className={inputClass} value={SCHOOL_DAYS} readOnly />
            </Field>
            <Field label="Class time">
              <input className={inputClass} value={sessions.find((session) => session.id === batchForm.sessionId)?.time || DEFAULT_SESSION_TIME} readOnly aria-label="Selected session timings" />
            </Field>
            <Field label="Capacity">
              <input type="number" min="1" className={inputClass} value={batchForm.capacity} onChange={(e) => setBatchForm((v) => ({ ...v, capacity: e.target.value }))} />
            </Field>
            <button type="submit" className="w-full rounded-xl bg-[#082B59] py-3.5 text-sm font-black text-white">
              Create Batch
            </button>
          </form>
        </Modal>
      )}
      <RoleAssistant
        role="admin"
        className="!z-40"
        context={{
          courses: courses.map((course) => ({ name: course.name, fee: course.fee, seats: course.seats })),
          sessions,
          students: students.length,
          teachers: teachers.length,
          admissions: admissions.length,
        }}
      />
    </div>
  );
}
