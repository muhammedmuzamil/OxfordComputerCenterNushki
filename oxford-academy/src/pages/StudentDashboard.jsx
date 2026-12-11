import { useEffect, useState } from "react";
import academyLogo from "../assets/oxford-crest-transparent.png";
import developerPortrait from "../assets/dev image .jpg";
import PortalDashboardHeader, { PortalDashboardFooter, PortalSearch } from "../components/PortalDashboardChrome";
import PortalIcon from "../components/PortalIcon";
import PersonAvatar from "../components/PersonAvatar";
import ProfilePhotoPicker from "../components/ProfilePhotoPicker";
import ReadinessCheck from "../components/ReadinessCheck";
import RoleAssistant from "../components/RoleAssistant";
import MiniBarChart from "../components/MiniBarChart";
import { compressProfileImage } from "../lib/media";
import { sessionMatchesGender } from "../lib/sessionAudience";
import { calculateReadiness, createReadinessQuestions } from "../lib/readiness";
import { validateAdmissionDetails, validateProfileContact } from "../lib/admissionValidation";
import { safeApplicationErrorMessage } from "../lib/safeErrors";
import { createAdmissionRequest, createProfileEditRequest, DEFAULT_ACADEMY_COURSES, DEFAULT_ACADEMY_SESSIONS, getCourseFee, loadAdminData, subscribeAdminData, updateOwnProfilePhoto } from "../lib/admissionsStore";

const COURSE_FEE = 1000;
const STATUS_LIST = ["Present", "Absent", "Late", "Excused"];
const UPDATE_TYPES = ["All", "Lab Task", "Assignment", "Exam Notice", "General"];
const TABS = [
  { id: "overview", label: "Overview", icon: "overview" },
  { id: "courses", label: "My Courses & Schedule", icon: "courses" },
  { id: "attendance", label: "Attendance Record", icon: "attendance" },
  { id: "updates", label: "Assignments & Notices", icon: "updates" },
  { id: "fees", label: "Fee & Receipt", icon: "receipt" },
  { id: "profile", label: "My Profile", icon: "profile" },
];
const MOTTO = "\u0631\u0628 \u0632\u062F\u0646\u064A \u0639\u0644\u0645\u0627\u064B · Learn • Grow • Excel";
const DEVELOPER = {
  name: "Muhammed Muzamil",
  specialty: "Web Developer and Software Engineer",
  email: "Muhammedmuzamil104@gmail.com",
  phone: "03196678064",
};
const CSS = [
  "@keyframes studentFadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}",
  "@keyframes studentModalIn{from{opacity:0;transform:translateY(16px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}",
  ".student-enter{animation:studentFadeUp .38s cubic-bezier(.22,1,.36,1) both}",
  ".student-modal{animation:studentModalIn .24s cubic-bezier(.22,1,.36,1) both}",
  ".student-scroll::-webkit-scrollbar{height:5px;width:5px}",
  ".student-scroll::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:99px}",
  "@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}",
  "@media print{body *{visibility:hidden!important}.student-report-area,.student-report-area *, .student-receipt-area,.student-receipt-area *{visibility:visible!important}.student-dashboard[data-print-mode=summary] .student-report-area{display:block!important}.student-dashboard[data-print-mode=receipt] .student-receipt-area{display:block!important}.student-report-area,.student-receipt-area{position:absolute!important;inset:0 auto auto 0!important;left:0!important;width:100%!important;padding:28px!important;background:white!important;color:#0f172a!important}.no-print{display:none!important}}",
].join("\n");

function normalize(value) {
  return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function formatDate(value) {
  if (!value) return "Not recorded";
  const text = String(value);
  const date = new Date(text.length === 10 ? text + "T12:00:00" : text);
  return Number.isNaN(date.getTime())
    ? text
    : date.toLocaleDateString("en-PK", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function getStudentForUser(students, user, profile) {
  const userId = user?.id;
  const metadata = user?.user_metadata || {};
  const byId = students.find((student) => userId && (
    student.id === userId
    || [student.userId, student.user_id, student.authUserId, student.auth_user_id, student.profileId, student.profile_id].includes(userId)
  ));
  if (byId) return byId;

  const email = normalize(user?.email || metadata.email);
  const byEmail = students.find((student) => email && normalize(student.email || student.studentEmail || student.student_email) === email);
  if (byEmail) return byEmail;

  const names = [profile?.full_name, metadata.full_name, metadata.name].map(normalize).filter(Boolean);
  return students.find((student) => names.includes(normalize(student.name))) || null;
}

function getDisplayName(user, profile, student) {
  const metadata = user?.user_metadata || {};
  return student?.name?.trim()
    || profile?.full_name?.trim()
    || metadata.full_name?.trim()
    || metadata.name?.trim()
    || user?.email?.split("@")[0]
    || "Student";
}

function Badge({ value }) {
  const status = normalize(value);
  const color = ["paid", "present", "excellent", "active"].includes(status)
    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : ["due", "late", "on track", "pending"].includes(status)
      ? "border-amber-200 bg-amber-50 text-amber-800"
      : ["absent", "needs practice"].includes(status)
        ? "border-rose-200 bg-rose-50 text-rose-700"
        : "border-slate-200 bg-slate-100 text-slate-600";
  return <span className={"inline-flex max-w-full items-center rounded-full border px-3 py-1 text-xs font-bold " + color}>{value || "Pending"}</span>;
}

function Heading({ eyebrow, title, description, action }) {
  return <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div className="min-w-0">
    {eyebrow && <p className="mb-1 text-[10px] font-black uppercase tracking-[.2em] text-cyan-700">{eyebrow}</p>}
    <h2 className="text-xl font-black tracking-tight text-[#082B59] sm:text-2xl">{title}</h2>
    {description && <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">{description}</p>}
  </div>{action}</div>;
}

function Metric({ label, value, detail, mark, tone = "navy" }) {
  const palette = {
    navy: "border-[#082B59] bg-[#082B59] text-white",
    gold: "border-[#F5B91B]/50 bg-white text-[#082B59]",
    cyan: "border-cyan-200 bg-white text-[#082B59]",
    slate: "border-slate-200 bg-white text-[#082B59]",
  };
  return <article className={"min-w-0 rounded-[22px] border p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg " + palette[tone]}>
    <div className="flex items-start justify-between gap-3"><p className={"text-xs font-black uppercase tracking-wider " + (tone === "navy" ? "text-blue-200" : "text-slate-500")}>{label}</p><span className={"grid h-9 w-9 shrink-0 place-items-center rounded-xl " + (tone === "navy" ? "bg-white/10 text-[#F5B91B]" : "bg-[#082B59]/5 text-cyan-700")}><PortalIcon name={mark} size={18} /></span></div>
    <p className="mt-4 break-words text-2xl font-black tracking-tight sm:text-3xl">{value}</p>
    <p className={"mt-1 break-words text-xs " + (tone === "navy" ? "text-blue-200" : "text-slate-500")}>{detail}</p>
  </article>;
}

function Tile({ label, value }) {
  return <div className="min-w-0 rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-bold text-slate-800">{value || "—"}</p></div>;
}

function Empty({ title, message }) {
  return <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-10 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#082B59]/5 text-sm font-black text-[#082B59]">OA</span><h3 className="mt-3 font-black text-slate-800">{title}</h3><p className="mx-auto mt-1 max-w-xl text-sm leading-6 text-slate-500">{message}</p></div>;
}

function Panel({ children, className = "" }) {
  return <section className={"min-w-0 rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 " + className}>{children}</section>;
}

function Modal({ title, onClose, children }) {
  return <div className="student-backdrop no-print fixed inset-0 z-50 flex items-end justify-center bg-[#04162d]/65 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="student-modal max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]" role="dialog" aria-modal="true" aria-labelledby="student-modal-title">
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:px-6"><h2 id="student-modal-title" className="text-lg font-black text-[#082B59]">{title}</h2><button type="button" onClick={onClose} aria-label="Close dialog" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-xl text-slate-600 transition hover:bg-slate-200">×</button></header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  </div>;
}

const PRIMARY_BUTTON = "inline-flex min-h-11 items-center justify-center rounded-xl bg-[#082B59] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#103d76] active:translate-y-0";
const SECONDARY_BUTTON = "inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#082B59] transition hover:border-cyan-300 hover:bg-cyan-50";

export default function StudentDashboard({ user, profile, onSignOut, isSigningOut = false, signOutError = "" }) {
  const [data, setData] = useState(loadAdminData);
  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [updateType, setUpdateType] = useState("All");
  const [logoFailed, setLogoFailed] = useState(false);
  const [developerPortraitFailed, setDeveloperPortraitFailed] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [printMode, setPrintMode] = useState("");
  const [profileEditForm, setProfileEditForm] = useState({ father: "", phone: "", reason: "", photoDataUrl: "", avatarStyle: "" });
  const [profileMessage, setProfileMessage] = useState("");
  const [profilePhotoMessage, setProfilePhotoMessage] = useState("");
  const [profilePhotoError, setProfilePhotoError] = useState("");
  const [admissionForm, setAdmissionForm] = useState({ name: "", father: "", phone: "", email: "", dob: "", gender: "", course: "", sessionId: "", qualification: "", notes: "", photoDataUrl: "", avatarStyle: "" });
  const [readinessAnswers, setReadinessAnswers] = useState({});
  const [readinessQuestions, setReadinessQuestions] = useState(() => createReadinessQuestions());
  const [admissionError, setAdmissionError] = useState("");
  const [admissionValidationIssues, setAdmissionValidationIssues] = useState([]);
  const [admissionMessage, setAdmissionMessage] = useState("");
  const [admissionPhotoError, setAdmissionPhotoError] = useState("");
  const [admissionSubmitting, setAdmissionSubmitting] = useState(false);
  const [todayLabel] = useState(() => {
    const now = new Date();
    const date = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    return formatDate(date);
  });

  useEffect(() => subscribeAdminData(setData), []);

  useEffect(() => {
    if (!dialog) return undefined;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => { if (event.key === "Escape") setDialog(null); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [dialog]);

  useEffect(() => {
    if (!printMode) return undefined;
    const afterPrint = () => setPrintMode("");
    const timer = window.setTimeout(() => window.print(), 80);
    window.addEventListener("afterprint", afterPrint);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", afterPrint);
    };
  }, [printMode]);

  const metadata = user?.user_metadata || {};
  const studentRecord = getStudentForUser(data.students || [], user, profile);
  const studentName = getDisplayName(user, profile, studentRecord);
  const studentEmail = user?.email || profile?.email || "Email not provided";
  const identityEmail = normalize(user?.email || metadata.email);
  const identityName = normalize(profile?.full_name || metadata.full_name || metadata.name);
  const myProfileRequests = (data.profileEditRequests || []).filter((request) =>
    (user?.id && request.userId === user.id)
    || (studentRecord && request.studentId === studentRecord.id)
    || (identityEmail && normalize(request.userEmail) === identityEmail)
  ).sort((a, b) => String(b.submittedAt || "").localeCompare(String(a.submittedAt || "")));
  const pendingProfileRequest = myProfileRequests.find((request) => ["New", "Pending", "Under Review"].includes(request.status));
  const directAdmissions = (data.admissions || []).filter((item) =>
    (user?.id && item.userId === user.id)
    || (identityEmail && normalize(item.email) === identityEmail)
  );
  const namedAdmissions = directAdmissions.length || !identityName
    ? []
    : (data.admissions || []).filter((item) => normalize(item.name) === identityName);
  const latestAdmission = directAdmissions[0] || (namedAdmissions.length === 1 ? namedAdmissions[0] : null);
  const mayApply = !latestAdmission || ["Rejected", "Revoked"].includes(latestAdmission.status);
  const studentId = studentRecord?.id || profile?.student_id || metadata.student_id || "Pending enrollment";
  const courses = data.courses?.length ? data.courses : DEFAULT_ACADEMY_COURSES;
  const batches = data.batches || [];
  const applicationSessions = data.sessions?.length ? data.sessions : DEFAULT_ACADEMY_SESSIONS;
  const applicationCourses = courses.length ? courses : DEFAULT_ACADEMY_COURSES;
  const applicationReadiness = calculateReadiness(readinessAnswers, admissionForm.course, readinessQuestions);
  const matchingApplicationSessions = applicationSessions.filter((session) => sessionMatchesGender(session, admissionForm.gender));
  const teachers = data.teachers || [];
  const attendanceRecords = data.attendanceRecords || {};
  const syllabusProgress = data.syllabusProgress || {};
  const query = normalize(search);
  const studentCourseNames = [...new Set([
    ...(Array.isArray(studentRecord?.courses) ? studentRecord.courses : []),
    studentRecord?.course,
  ].filter(Boolean))];

  const courseDetails = studentCourseNames.map((name) => {
    const courseInfo = courses.find((course) => normalize(course.name) === normalize(name)) || { name };
    const courseBatches = batches.filter((batch) => normalize(batch.course) === normalize(name));
    const studentBatch = studentRecord?.batch;
    const chosenBatch = courseBatches.find((batch) =>
      [batch.id, batch.name, batch.shift].some((value) => normalize(value) === normalize(studentBatch))
    ) || null;
    const teacher = teachers.find((item) => {
      const teacherCourses = Array.isArray(item.courses) ? item.courses : [item.course].filter(Boolean);
      const teachesCourse = teacherCourses.some((course) => normalize(course) === normalize(name));
      return item.status !== "Archived"
        && (teachesCourse || normalize(item.course) === normalize(name))
        && (!chosenBatch || !item.batch || String(item.batch).split(",").map((part) => part.trim()).includes(chosenBatch.id));
    });
    return { ...courseInfo, name, batch: chosenBatch, teacher };
  });

  const paymentHistory = Array.isArray(studentRecord?.history) ? studentRecord.history : [];
  const feeStatus = studentRecord
    ? (normalize(studentRecord.feeStatus) === "paid" || paymentHistory.length > 0 ? "Paid" : "Due")
    : "Pending";
  const latestPayment = paymentHistory.length ? paymentHistory[paymentHistory.length - 1] : null;
  const courseFeeTotal = studentCourseNames.length
    ? studentCourseNames.reduce((total, name) => total + getCourseFee(name, courses), 0)
    : Number(studentRecord?.fee ?? COURSE_FEE);
  const studentFeeAmount = studentRecord ? courseFeeTotal : COURSE_FEE;
  const receiptAmount = feeStatus === "Paid" && latestPayment
    ? Number(latestPayment.amount ?? studentFeeAmount)
    : studentFeeAmount;
  const pendingAdmissionFee = latestAdmission ? getCourseFee(latestAdmission.course, courses, Number(latestAdmission.fee) || COURSE_FEE) : COURSE_FEE;
  const attendanceHistory = studentRecord
    ? Object.entries(attendanceRecords).flatMap(([key, records]) => {
      const entry = records?.[studentRecord.id];
      if (!entry || !STATUS_LIST.includes(entry.status)) return [];
      const [date, batchId] = key.split("::");
      const batch = batches.find((item) => item.id === batchId);
      return [{ ...entry, date, batchId, batchName: batch?.id || batchId || "Batch not recorded" }];
    }).sort((a, b) => String(b.date).localeCompare(String(a.date)))
    : [];
  const attendanceCounts = STATUS_LIST.reduce((counts, status) => {
    counts[status] = attendanceHistory.filter((entry) => entry.status === status).length;
    return counts;
  }, {});
  const markedAttendance = Object.values(attendanceCounts).reduce((total, count) => total + count, 0);
  const attendanceRate = markedAttendance ? Math.round((attendanceCounts.Present / markedAttendance) * 100) : 0;

  const updates = [
    ...(data.notices || []).map((notice) => ({
      id: "notice-" + notice.id,
      title: notice.title || "Academy notice",
      description: notice.message || notice.description || "",
      type: UPDATE_TYPES.includes(notice.type) ? notice.type : "General",
      targetType: "academy",
      targetName: "All students",
      date: notice.createdAt || notice.date,
      author: notice.author || "Academy Administration",
    })),
    ...(data.assignments || []).map((assignment) => ({
      ...assignment,
      description: assignment.description || "",
      type: UPDATE_TYPES.includes(assignment.type) ? assignment.type : "Assignment",
      date: assignment.createdAt || assignment.date,
      targetName: assignment.targetName || assignment.target || "All academy",
      author: assignment.author || "Faculty",
    })),
  ].filter((item) => {
    if (item.targetType === "course") {
      return studentCourseNames.some((course) => normalize(course) === normalize(item.targetId || item.targetName));
    }
    if (item.targetType === "batch") {
      return Boolean(studentRecord && (
        item.targetId === studentRecord.batch
        || item.targetName === studentRecord.batch
        || courseDetails.some((course) => course.batch?.id === item.targetId || course.batch?.id === item.targetName)
      ));
    }
    return true;
  }).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const visibleCourses = courseDetails.filter((course) => !query || normalize([course.name, course.id, course.batch?.id, course.batch?.days, course.batch?.time, course.teacher?.name].join(" ")).includes(query));
  const visibleUpdates = updates.filter((item) => (updateType === "All" || item.type === updateType)
    && (!query || normalize([item.title, item.description, item.type, item.targetName, item.author].join(" ")).includes(query)));
  const visibleAttendance = attendanceHistory.filter((item) => !query || normalize([item.date, item.status, item.batchName, item.remark].join(" ")).includes(query));
  const feeMatchesSearch = !query || normalize([
    feeStatus,
    studentRecord?.id,
    latestPayment?.id,
    latestPayment?.date,
    ...paymentHistory.flatMap((payment) => [payment.id, payment.date, payment.timestamp]),
    studentCourseNames.join(" "),
    courseFeeTotal,
  ].join(" ")).includes(query);
  const activeUpdates = updates.filter((item) => !item.archived);

  function openAdmissionApplication() {
    const suggestedCourse = latestAdmission?.course || applicationCourses[0]?.name || "Basic Computer";
    setAdmissionForm({
      name: studentRecord?.name || studentName,
      father: studentRecord?.father || latestAdmission?.father || "",
      phone: studentRecord?.phone || latestAdmission?.phone || "",
      email: studentEmail === "Email not provided" ? "" : studentEmail.trim().toLowerCase(),
      dob: studentRecord?.dob || latestAdmission?.dob || "",
      gender: studentRecord?.gender || latestAdmission?.gender || "",
      course: suggestedCourse,
      sessionId: "",
      qualification: studentRecord?.qualification || latestAdmission?.qualification || "",
      notes: "",
      photoDataUrl: studentRecord?.photoDataUrl || latestAdmission?.photoDataUrl || "",
      avatarStyle: studentRecord?.avatarStyle || latestAdmission?.avatarStyle || "",
    });
    setReadinessAnswers({});
    setReadinessQuestions(createReadinessQuestions(suggestedCourse, readinessQuestions));
    setAdmissionError("");
    setAdmissionValidationIssues([]);
    setAdmissionPhotoError("");
    setDialog({ type: "apply" });
  }

  function changeApplicationGender(event) {
    const gender = event.target.value;
    const firstMatchingSession = applicationSessions.find((session) => sessionMatchesGender(session, gender));
    setAdmissionForm((current) => ({ ...current, gender, sessionId: firstMatchingSession?.id || "" }));
    setAdmissionValidationIssues([]);
  }

  function chooseAdmissionAvatar(avatarStyle) {
    setAdmissionForm((current) => ({ ...current, avatarStyle, photoDataUrl: "" }));
  }

  async function changeApplicationPhoto(file) {
    if (!file) return;
    setAdmissionPhotoError("");
    try {
      const photoDataUrl = await compressProfileImage(file);
      setAdmissionForm((current) => ({ ...current, photoDataUrl, avatarStyle: "" }));
    } catch {
      setAdmissionPhotoError("Choose a JPG, PNG, or WebP image smaller than 12 MB.");
    }
  }

  async function submitAdmissionApplication(event) {
    event.preventDefault();
    if (admissionSubmitting) return;
    const selectedSession = matchingApplicationSessions.find((session) => session.id === admissionForm.sessionId);
    const issues = validateAdmissionDetails({
      name: admissionForm.name,
      father: admissionForm.father,
      phone: admissionForm.phone,
      email: admissionForm.email,
      dob: admissionForm.dob,
      qualification: admissionForm.qualification,
      course: admissionForm.course,
      gender: admissionForm.gender,
      notes: admissionForm.notes,
      readinessAnswers,
    }, selectedSession);
    if (applicationReadiness.readinessPercent === null) issues.push("Answer all three course-readiness questions with at least 12 characters each.");
    setAdmissionValidationIssues(issues);
    if (issues.length) return;
    setAdmissionError("");
    setAdmissionSubmitting(true);
    try {
      const result = createAdmissionRequest({
        name: admissionForm.name.trim(),
        father: admissionForm.father.trim(),
        email: admissionForm.email.trim().toLowerCase(),
        userId: user?.id || "",
        phone: admissionForm.phone.trim(),
        dob: admissionForm.dob,
        gender: admissionForm.gender,
        photoDataUrl: admissionForm.photoDataUrl,
        avatarStyle: admissionForm.avatarStyle,
        course: admissionForm.course,
        fee: getCourseFee(admissionForm.course, courses),
        qualification: admissionForm.qualification.trim(),
        notes: admissionForm.notes.trim(),
        sessionId: selectedSession.id,
        batch: selectedSession.name,
        preferredBatch: selectedSession.name,
        ...applicationReadiness,
        readinessQuestions: readinessQuestions.map(({ id, prompt }) => ({ id, prompt })),
        readinessAnswers,
      });
      if (result.validationErrors) {
        setAdmissionValidationIssues(result.validationErrors);
        return;
      }
      setAdmissionMessage(`Application ${result.request.id} has been saved and submitted for review.`);
      setDialog(null);
      void result.syncPromise.then((sync) => {
        if (sync.synced) setAdmissionMessage(`Application ${result.request.id} has been synchronized with the academy.`);
      });
    } catch (error) {
      setAdmissionError(safeApplicationErrorMessage(error));
    } finally {
      setAdmissionSubmitting(false);
    }
  }

  function printStudent(mode) {
    setPrintMode(mode);
  }

  function openProfileEdit() {
    if (!studentRecord) return;
    setProfileEditForm({ father: studentRecord.father || "", phone: studentRecord.phone || "", reason: "", photoDataUrl: studentRecord.photoDataUrl || "", avatarStyle: studentRecord.avatarStyle || "" });
    setProfileMessage("");
    setProfilePhotoMessage("");
    setProfilePhotoError("");
    setDialog({ type: "profileEdit" });
  }

  async function saveStudentProfilePhoto(photoDataUrl, avatarStyle) {
    if (!studentRecord || !user?.id) {
      setProfilePhotoError("A linked student account is required to save a profile photo.");
      return;
    }
    setProfilePhotoError("");
    setProfilePhotoMessage("");
    const result = await updateOwnProfilePhoto({
      role: "student",
      userId: user.id,
      email: user.email || profile?.email || studentRecord.email,
      name: studentRecord.name || studentName,
      photoDataUrl,
      avatarStyle,
    });
    if (result.error) {
      setProfilePhotoError(result.error);
      return;
    }
    setProfilePhotoMessage(result.synced
      ? "Profile photo updated and synchronized."
      : result.persisted
        ? "Profile photo updated on this device. Remote sync is unavailable until the profile-photo migration is applied."
        : "Profile photo updated for this session; browser storage is unavailable.");
  }

  async function chooseStudentProfileAvatar(avatarStyle) {
    setProfileEditForm((current) => ({ ...current, avatarStyle, photoDataUrl: "" }));
    await saveStudentProfilePhoto("", avatarStyle);
  }

  async function changeProfilePhoto(file) {
    if (!file) return;
    setProfilePhotoError("");
    try {
      const photoDataUrl = await compressProfileImage(file);
      setProfileEditForm((current) => ({ ...current, photoDataUrl, avatarStyle: "" }));
      await saveStudentProfilePhoto(photoDataUrl, "");
    } catch {
      setProfilePhotoError("Choose a JPG, PNG, or WebP image smaller than 12 MB.");
    }
  }

  function submitProfileEdit(event) {
    event.preventDefault();
    if (!studentRecord) return;
    const contactIssues = validateProfileContact(profileEditForm.father, profileEditForm.phone);
    if (contactIssues.length) {
      setProfileMessage(contactIssues.join(" "));
      return;
    }
    if (profileEditForm.reason.length > 2000) {
      setProfileMessage("The note must be 2,000 characters or fewer.");
      return;
    }
    const result = createProfileEditRequest({
      userId: user?.id,
      userEmail: user?.email || profile?.email || "",
      studentId: studentRecord.id,
      studentName: studentRecord.name,
      currentFather: studentRecord.father || "",
      currentPhone: studentRecord.phone || "",
      requestedFather: profileEditForm.father.trim(),
      requestedPhone: profileEditForm.phone.trim(),
      currentGender: studentRecord.gender || "",
      currentPhotoDataUrl: studentRecord.photoDataUrl || "",
      requestedPhotoDataUrl: "",
      currentAvatarStyle: studentRecord.avatarStyle || "",
      requestedAvatarStyle: "",
      reason: profileEditForm.reason.trim(),
    });
    setProfileMessage(result.duplicate
      ? "You already have a profile update request under review."
      : `Request ${result.request.id} was sent to the academy office.`);
    setDialog(null);
  }

  return (
    <div className="student-dashboard portal-shell min-h-screen w-full overflow-x-hidden bg-[#f3f6fb] text-slate-800" data-print-mode={printMode}>
      <style>{CSS}</style>
      <PortalDashboardHeader
        tabs={studentRecord ? TABS : []}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        portalLabel="Student Portal"
        onSignOut={onSignOut}
        isSigningOut={isSigningOut}
      />

      {!studentRecord && <>
        <main className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          {signOutError && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{signOutError}</div>}
          <section className="student-enter rounded-[28px] border border-[#F5B91B]/45 bg-white p-6 shadow-sm sm:p-9" role="status">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[.22em] text-cyan-700">Student Portal · Admission status</p>
                <h1 className="mt-2 break-words text-2xl font-black tracking-tight text-[#082B59] sm:text-3xl">Welcome, {studentName}</h1>
                <p className="mt-2 break-words text-sm text-slate-500">{studentEmail} · Student ID: {studentId}</p>
              </div>
              {latestAdmission && <Badge value={latestAdmission.status || "Pending"} />}
            </div>
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="font-black text-[#082B59]">{latestAdmission?.status === "Approved" ? "Approval received — enrollment is being linked" : "Your admission has not been approved yet"}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-700">
                {latestAdmission
                  ? `Application ${latestAdmission.id} for ${latestAdmission.course || "your selected course"} is currently ${String(latestAdmission.status || "Pending").toLowerCase()}. Full student portal access becomes available after an active enrollment record is linked.`
                  : "There is no approved enrollment linked to this account yet. Submit an application or contact academy administration; your full course, attendance, and fee portal will unlock after approval."}
              </p>
              {latestAdmission?.recommendation && <p className="mt-3 rounded-xl border border-cyan-200 bg-white p-3 text-sm leading-6 text-slate-700"><strong className="text-[#082B59]">Academy recommendation:</strong> {latestAdmission.recommendation}</p>}
            </div>
            {admissionMessage && <p role="status" className="mt-4 text-sm font-semibold text-emerald-700">{admissionMessage}</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              {mayApply && <button type="button" onClick={openAdmissionApplication} className={PRIMARY_BUTTON}>Apply for a Course</button>}
              {!mayApply && <span className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-600">Application {latestAdmission?.status || "under review"}</span>}
              <a href="/" className={SECONDARY_BUTTON}>Back to Oxford Computer Center</a>
            </div>
          </section>
          <PortalDashboardFooter portalLabel="Student Admission Status" showDeveloperInfo onDeveloperInfo={() => setDialog({ type: "developer" })} />
        </main>
      </>}

      <main className={`mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8 ${studentRecord ? "" : "hidden"}`}>
        {signOutError && <div role="alert" className="no-print mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{signOutError}</div>}
        <section className="no-print student-enter mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="min-w-0">
            <p className="mb-2 text-[10px] font-black uppercase tracking-[.22em] text-cyan-700">Oxford Academy · Student Learning Portal</p>
            <div className="flex items-center gap-4"><PersonAvatar photo={studentRecord?.photoDataUrl || latestAdmission?.photoDataUrl} gender={studentRecord?.gender || latestAdmission?.gender} avatarStyle={studentRecord?.avatarStyle || latestAdmission?.avatarStyle} name={studentName} className="h-16 w-16 sm:h-[72px] sm:w-[72px]" /><h1 className="min-w-0 break-words text-3xl font-black tracking-tight text-[#082B59] sm:text-4xl">Welcome, {studentName}</h1></div>
            <p className="mt-2 break-words text-sm text-slate-500">Student ID: {studentId} · {studentEmail}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { setActiveTab("fees"); setDialog({ type: "receipt" }); }} disabled={!studentRecord} className={PRIMARY_BUTTON + " disabled:cursor-not-allowed disabled:opacity-50"}>View Fee Receipt</button>
            <button type="button" onClick={() => setActiveTab("attendance")} className={SECONDARY_BUTTON}>Check Attendance</button>
            <button type="button" onClick={() => printStudent("summary")} className={SECONDARY_BUTTON}>Print Student Summary</button>
          </div>
        </section>

        <PortalSearch
          value={search}
          onChange={setSearch}
          placeholder="Search courses, attendance, fees, and class updates"
        />

        {activeTab === "overview" && <section key="overview" className="student-enter space-y-6">
          <div className="no-print grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Enrolled Course(s)" value={studentRecord ? studentCourseNames.length : "—"} detail={studentCourseNames.length ? studentCourseNames.join(", ") : "Waiting for enrollment approval"} mark="courses" tone="navy" />
            <Metric label="Attendance Rate" value={studentRecord && markedAttendance ? String(attendanceRate) + "%" : "—"} detail={(attendanceCounts.Present || 0) + " present · " + markedAttendance + " recorded"} mark="attendance" tone="cyan" />
            <Metric label="Fee Status" value={studentRecord ? "Rs. " + studentFeeAmount.toLocaleString() : "Pending"} detail={studentRecord ? feeStatus : "Shown after enrollment"} mark="money" tone={feeStatus === "Paid" ? "gold" : "slate"} />
            <Metric label="Active Assignments / Notices" value={activeUpdates.length} detail="From faculty and academy administration" mark="updates" tone="slate" />
          </div>

          <MiniBarChart title="Attendance record" description="Your recorded sessions" data={STATUS_LIST.map((status) => ({ label: status, value: attendanceCounts[status] || 0 }))} />
              {!studentRecord && <div className="no-print rounded-[22px] border border-[#F5B91B]/50 bg-amber-50 p-5 sm:p-6" role="status"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F5B91B]/25 font-black text-[#082B59]">i</span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-black text-[#082B59]">{latestAdmission?.status === "Approved" ? "Enrollment is being linked" : "Enrollment is awaiting confirmation"}</h2>{latestAdmission && <Badge value={latestAdmission.status} />}</div><p className="mt-1 text-sm leading-6 text-slate-600">{latestAdmission ? "Application " + latestAdmission.id + " for " + latestAdmission.course + (latestAdmission.preferredBatch || latestAdmission.batch ? " · " + (latestAdmission.preferredBatch || latestAdmission.batch) + " session" : "") + " is " + String(latestAdmission.status || "Pending").toLowerCase() + ". Your student record, attendance, and Rs. " + pendingAdmissionFee.toLocaleString() + " fee account will appear when enrollment is linked." : "Your account is signed in, but there is not yet an approved student record linked to it. Once the academy approves your admission, your course, batch, attendance, and fee information will appear here automatically."}</p></div></div></div>}
          {!studentRecord && <div className="no-print flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0">{latestAdmission?.recommendation && <p className="text-sm leading-6 text-slate-700"><strong className="text-[#082B59]">Academy recommendation:</strong> {latestAdmission.recommendation}</p>}{admissionMessage && <p role="status" className="text-sm font-semibold text-emerald-700">{admissionMessage}</p>}</div><button type="button" onClick={openAdmissionApplication} disabled={!mayApply} className={PRIMARY_BUTTON + " disabled:cursor-not-allowed disabled:opacity-50"}>{mayApply ? "Apply for a Course" : latestAdmission?.status === "Approved" ? "Approval in Progress" : "Application Under Review"}</button></div>}
          <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
            <Panel className="no-print">
              <Heading eyebrow="Academic & fee snapshot" title="My Enrollment" description="Your enrollment details update from the academy register." />
              {studentRecord ? <><div className="grid gap-3 sm:grid-cols-2"><Tile label="Student ID" value={studentId} /><Tile label="Student name" value={studentName} /><Tile label="Course" value={studentCourseNames.join(", ") || "Course pending"} /><Tile label="Batch / session" value={`${studentRecord.batch || "Batch assignment pending"} · ${studentRecord.preferredBatch || "Session pending"}`} /><Tile label="Enrollment date" value={formatDate(studentRecord.enrollmentDate || studentRecord.admissionDate)} /><div className="min-w-0 rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Fee account</p><div className="mt-1 flex flex-wrap items-center gap-2"><span className="text-sm font-bold text-slate-800">Rs. {studentFeeAmount.toLocaleString()}</span><Badge value={feeStatus} /></div></div></div><div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => { setActiveTab("fees"); setDialog({ type: "receipt" }); }} className={PRIMARY_BUTTON}>View Fee Receipt</button><button type="button" onClick={() => setActiveTab("attendance")} className={SECONDARY_BUTTON}>Check Attendance</button></div></> : <Empty title="Student details will appear after approval" message="No student record is being assumed or generated for this account." />}
            </Panel>
            <Panel className="no-print border-[#F5B91B]/35">
              <Heading eyebrow="Classroom noticeboard" title="Latest Updates" description="Recent class assignments and academy announcements." action={<button type="button" onClick={() => setActiveTab("updates")} className="min-h-11 font-black text-cyan-700">View all →</button>} />
              {activeUpdates.length ? <div className="space-y-3">{activeUpdates.slice(0, 4).map((item) => <button key={item.id} type="button" onClick={() => setDialog({ type: "update", item })} className="block w-full rounded-xl border border-slate-100 p-3 text-left transition hover:border-[#F5B91B]/50 hover:bg-slate-50"><div className="flex flex-wrap items-start justify-between gap-2"><span className="break-words text-sm font-black text-[#082B59]">{item.title}</span><Badge value={item.type} /></div><p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{item.description || "Open to view update details."}</p><span className="mt-2 block text-[10px] font-bold text-slate-400">{item.author} · {formatDate(item.date)}</span></button>)}</div> : <Empty title="No current updates" message="New assignments and academy notices will show here." />}
            </Panel>
          </div>
          <Panel className="no-print">
            <Heading eyebrow="Timetable preview" title="Course Schedule" description="Batch timing and lab allocation from the academy schedule." action={<button type="button" onClick={() => setActiveTab("courses")} className="min-h-11 font-black text-cyan-700">My courses →</button>} />
            {courseDetails.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{courseDetails.slice(0, 3).map((course) => <article key={course.name} className="rounded-2xl border border-slate-100 bg-slate-50 p-4"><div className="flex items-start justify-between gap-2"><h3 className="break-words font-black text-[#082B59]">{course.name}</h3><Badge value={feeStatus} /></div><p className="mt-3 text-xs text-slate-600">{course.batch?.sessionName ? `${course.batch.sessionName} · ` : ""}{course.batch?.days || "Schedule pending"} · {course.batch?.time || "Class time pending"}</p><p className="mt-1 text-xs text-slate-500">{course.batch?.room || "Lab allocation pending"}</p></article>)}</div> : <Empty title="No course schedule yet" message="Your schedule will appear when your admission is approved and a course is assigned." />}
          </Panel>
        </section>}

        {activeTab === "courses" && <section key="courses" className="no-print student-enter">
          <Heading eyebrow="Learning plan" title="My Courses & Schedule" description="Your assigned modules, class times, faculty, and standard course fee." />
          {visibleCourses.length ? <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{visibleCourses.map((course) => {
            const completion = course.batch ? Number(syllabusProgress[course.batch.id] || 0) : null;
            return <article key={course.name} className="flex min-w-0 flex-col rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#F5B91B]/50 hover:shadow-lg">
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[10px] font-black uppercase tracking-widest text-cyan-700">Oxford Academy · Enrolled course</p><h3 className="mt-2 break-words text-lg font-black text-[#082B59]">{course.name}</h3></div><Badge value="Active" /></div>
              <div className="mt-4 grid grid-cols-2 gap-2"><Tile label="Batch / session" value={`${course.batch?.id || studentRecord?.batch || "Not assigned"} · ${course.batch?.sessionName || studentRecord?.preferredBatch || "Session pending"}`} /><Tile label="Days" value={course.batch?.days || "To be confirmed"} /><Tile label="Class time" value={course.batch?.time || "To be confirmed"} /><Tile label="Lab / room" value={course.batch?.room || "To be assigned"} /><Tile label="Instructor" value={course.teacher?.name || "Faculty assignment pending"} /><Tile label="Course fee" value={"Rs. " + Number(course.fee ?? getCourseFee(course.name, courses)).toLocaleString()} /></div>
              <div className="mt-4 rounded-xl border border-cyan-100 bg-cyan-50/60 p-4"><div className="flex items-center justify-between gap-2"><p className="text-xs font-black text-[#082B59]">Syllabus progress</p><strong className="text-sm text-cyan-800">{completion === null ? "Not available" : String(completion) + "%"}</strong></div>{completion !== null && <div className="mt-3 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-[#16B8E8] transition-all" style={{ width: Math.max(0, Math.min(100, completion)) + "%" }} /></div>}<p className="mt-2 text-xs text-slate-500">Updated by your instructor.</p></div>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4"><span className="text-xs font-bold text-slate-600">Fee status</span><Badge value={feeStatus} /></div>
            </article>;
          })}</div> : <Empty title={studentRecord ? "No courses match your search" : "No linked enrollment yet"} message={studentRecord ? "Try another course, batch, or instructor search." : "Courses will appear after an administrator approves and links your student record."} />}
        </section>}

        {activeTab === "attendance" && <section key="attendance" className="no-print student-enter">
          <Heading eyebrow="Class participation" title="Attendance Record" description="Attendance is shown from the faculty class register and syncs as it is updated." />
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">{[...STATUS_LIST.map((status) => ({ label: status, value: attendanceCounts[status] || 0 })), { label: "Attendance %", value: markedAttendance ? String(attendanceRate) + "%" : "—" }].map((item) => <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-bold text-slate-500">{item.label}</p><p className="mt-2 text-2xl font-black text-[#082B59]">{item.value}</p></div>)}</div>
          {!studentRecord ? <Empty title="Attendance is not available yet" message="Your attendance record will be linked after your admission is approved." /> : visibleAttendance.length ? <>
            <div className="hidden overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm lg:block"><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left"><thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500"><tr><th className="px-4 py-4">Date</th><th className="px-4 py-4">Course / Batch</th><th className="px-4 py-4">Status</th><th className="px-4 py-4">Remark</th></tr></thead><tbody className="divide-y divide-slate-100">{visibleAttendance.map((entry, index) => <tr key={entry.date + "-" + entry.batchId + "-" + index} className="transition hover:bg-slate-50"><td className="px-4 py-4 text-sm font-semibold">{formatDate(entry.date)}</td><td className="px-4 py-4 text-sm">{entry.batchName}</td><td className="px-4 py-4"><Badge value={entry.status} /></td><td className="max-w-xs px-4 py-4 break-words text-sm text-slate-500">{entry.remark || "—"}</td></tr>)}</tbody></table></div></div>
            <div className="space-y-3 lg:hidden">{visibleAttendance.map((entry, index) => <article key={entry.date + "-" + entry.batchId + "-" + index} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-black text-[#082B59]">{formatDate(entry.date)}</p><p className="mt-1 text-xs text-slate-500">{entry.batchName}</p></div><Badge value={entry.status} /></div>{entry.remark && <p className="mt-3 break-words text-sm leading-6 text-slate-600">{entry.remark}</p>}</article>)}</div>
          </> : <Empty title={query ? "No attendance matches your search" : "No attendance sessions recorded"} message={query ? "Try searching by date, batch, status, or remark." : "Your instructor's attendance entries will appear here after a class is marked."} />}
        </section>}

        {activeTab === "updates" && <section key="updates" className="no-print student-enter">
          <Heading eyebrow="Classroom communication" title="Assignments & Notices" description="Read instructions, class tasks, and academy announcements." />
          <div className="student-scroll mb-5 flex gap-2 overflow-x-auto pb-2" aria-label="Filter update type">{UPDATE_TYPES.map((type) => <button key={type} type="button" onClick={() => setUpdateType(type)} aria-pressed={updateType === type} className={"min-h-11 shrink-0 rounded-full px-4 text-xs font-bold transition " + (updateType === type ? "bg-[#082B59] text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-cyan-300")}>{type}</button>)}</div>
          {visibleUpdates.length ? <div className="grid gap-4 xl:grid-cols-2">{visibleUpdates.map((item) => <article key={item.id} className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#F5B91B]/50 hover:shadow-md"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><Badge value={item.type} /><h3 className="mt-3 break-words text-lg font-black text-[#082B59]">{item.title}</h3></div><button type="button" onClick={() => setDialog({ type: "update", item })} className={SECONDARY_BUTTON}>Read details</button></div><p className="mt-3 line-clamp-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{item.description}</p><div className="mt-4 grid gap-2 sm:grid-cols-3"><Tile label="Target" value={item.targetName} /><Tile label="Posted by" value={item.author} /><Tile label={item.dueDate ? "Due date" : "Posted"} value={formatDate(item.dueDate || item.date)} /></div></article>)}</div> : <Empty title="No updates found" message={query || updateType !== "All" ? "Change the search phrase or update type filter." : "Faculty assignments and academy announcements will appear here."} />}
        </section>}

        {activeTab === "fees" && <section key="fees" className="no-print student-enter">
              <Heading eyebrow="Student account" title="Fee & Receipt" description="Course fees follow the current academy course fee schedule." />
          {!studentRecord ? <Empty title="Fee account is pending enrollment" message="A fee record is created by the academy after your admission is approved." /> : !feeMatchesSearch ? <Empty title="No fee record matches your search" message="Search by payment status, student ID, receipt reference, date, course, or amount." /> : <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
            <Panel className="border-[#F5B91B]/40">
              <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[10px] font-black uppercase tracking-[.2em] text-cyan-700">Course fee</p><h3 className="mt-2 text-3xl font-black tracking-tight text-[#082B59]">Rs. {studentFeeAmount.toLocaleString()}</h3><p className="mt-1 text-sm text-slate-500">PKR {studentFeeAmount.toLocaleString()} · {studentCourseNames.join(", ") || "Course assignment pending"}</p></div><Badge value={feeStatus} /></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2"><Tile label="Student" value={studentName} /><Tile label="Student ID" value={studentId} /><Tile label="Fee status" value={feeStatus} /><Tile label="Payment reference" value={latestPayment?.id || (feeStatus === "Due" ? "No payment receipt issued" : "Payment logged; reference unavailable")} /><Tile label="Payment date" value={latestPayment?.timestamp || (latestPayment?.date ? formatDate(latestPayment.date) : "Not paid yet")} /><Tile label="Course / batch" value={studentCourseNames.join(", ") + " · " + (studentRecord.batch || "Batch pending")} /></div>
              <button type="button" onClick={() => setDialog({ type: "receipt" })} className={PRIMARY_BUTTON + " mt-5"}>Open Printable Fee Receipt</button>
            </Panel>
            <Panel>
              <Heading eyebrow="Payment history" title="Receipts & Status" description="Payment history is preserved in the academy fee ledger." />
              {paymentHistory.length ? <div className="space-y-3">{[...paymentHistory].reverse().map((payment, index) => <article key={payment.id || String(payment.date) + "-" + index} className="rounded-xl border border-slate-100 bg-slate-50 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="break-all text-sm font-black text-[#082B59]">{payment.id || "Payment recorded"}</p><p className="mt-1 text-xs text-slate-500">{payment.timestamp || formatDate(payment.date)}</p></div><Badge value="Paid" /></div><p className="mt-3 text-sm font-bold text-slate-700">Amount: Rs. {Number(payment.amount ?? studentFeeAmount).toLocaleString()}</p></article>)}</div> : <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5"><Badge value={feeStatus} /><p className="mt-3 text-sm leading-6 text-slate-600">{feeStatus === "Due" ? "No payment receipt has been issued yet. Visit the academy office for payment assistance." : "A receipt record will appear here when payment is logged."}</p></div>}
            </Panel>
          </div>}
        </section>}

        {activeTab === "profile" && <section key="profile" className="no-print student-enter">
          <Heading
            eyebrow="Student details"
            title="My Profile"
            description="Review the contact details linked to your student record and request a correction from the academy office."
            action={<button type="button" onClick={openProfileEdit} disabled={!studentRecord} className={PRIMARY_BUTTON + " disabled:cursor-not-allowed disabled:opacity-50"}>Edit Profile</button>}
          />
          {profileMessage && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{profileMessage}</p>}
          {!studentRecord ? <Empty title="Profile details are pending" message="Your student profile becomes available after an administrator approves and links your admission." /> : <div className="grid gap-6 xl:grid-cols-[.9fr_1.1fr]">
            <Panel>
              <div className="mb-4 flex items-center gap-4"><PersonAvatar photo={studentRecord.photoDataUrl} gender={studentRecord.gender} avatarStyle={studentRecord.avatarStyle} name={studentName} className="h-16 w-16" /><div><h3 className="font-black text-[#082B59]">{studentName}</h3><p className="mt-1 text-xs text-slate-500">{studentRecord.gender || "Gender not recorded"}</p></div></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Tile label="Student name" value={studentName} />
                <Tile label="Student ID" value={studentId} />
                <Tile label="Email" value={studentEmail} />
                <Tile label="Guardian" value={studentRecord.father || "Not recorded"} />
                <Tile label="Phone" value={studentRecord.phone || "Not recorded"} />
                <Tile label="Course" value={studentCourseNames.join(", ") || "Not assigned"} />
              </div>
              {pendingProfileRequest && <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900">Your latest contact update request is awaiting review by academy administration.</p>}
            </Panel>
            <Panel>
              <Heading eyebrow="Request history" title="Contact detail updates" description="Requests are reviewed by the academy office before your record changes." />
              {myProfileRequests.length ? <div className="space-y-3">{myProfileRequests.map((request) => <article key={request.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="break-all text-sm font-black text-[#082B59]">{request.id}</p><Badge value={request.status} /></div><p className="mt-2 text-sm text-slate-600">Guardian: {request.currentFather || "Not recorded"} → {request.requestedFather || "Not requested"}</p><p className="mt-1 text-sm text-slate-600">Phone: {request.currentPhone || "Not recorded"} → {request.requestedPhone || "Not requested"}</p><p className="mt-2 text-xs text-slate-500">Submitted {formatDate(request.submittedAt)}</p>{request.reason && <p className="mt-2 break-words text-sm leading-6 text-slate-600">{request.reason}</p>}</article>)}</div> : <Empty title="No update requests yet" message="If your guardian name or phone needs correction, you can send a request for review." />}
            </Panel>
          </div>}
        </section>}

        <PortalDashboardFooter portalLabel="Student Learning Portal" showDeveloperInfo onDeveloperInfo={() => setDialog({ type: "developer" })} />
        <section className="student-report-area hidden bg-white p-8 text-slate-900">
          <header className="border-b-2 border-[#F5B91B] pb-4"><h1 className="text-2xl font-black">Oxford Computer Center & Oxford Academy Nushki</h1><p className="mt-1">Student Academic Summary · {todayLabel}</p><p className="mt-1">{MOTTO}</p></header>
          <h2 className="mt-5 text-xl font-bold">{studentName}</h2><p className="mt-1">{studentEmail} · Student ID: {studentId}</p>
          <h3 className="mt-5 font-bold">Enrollment & Fee</h3><p className="mt-2">Courses: {studentCourseNames.join(", ") || "Awaiting enrollment"}</p><p>Batch: {studentRecord?.batch || "Not assigned"} · Fee: Rs. {studentFeeAmount.toLocaleString()} · Status: {feeStatus}</p>
          <h3 className="mt-5 font-bold">Attendance</h3><p>{attendanceCounts.Present || 0} present, {attendanceCounts.Absent || 0} absent, {attendanceCounts.Late || 0} late, {attendanceCounts.Excused || 0} excused · Overall: {markedAttendance ? String(attendanceRate) + "%" : "No records"}</p>
          <h3 className="mt-5 font-bold">Course Schedule</h3>{courseDetails.map((course) => <p key={course.name} className="mt-2">{course.name} · {course.batch?.id || studentRecord?.batch || "Batch pending"} · {course.batch?.sessionName || studentRecord?.preferredBatch || "Session pending"} · {course.batch?.days || "Schedule pending"} · {course.batch?.time || "Time pending"}</p>)}
          <h3 className="mt-5 font-bold">Assignments & Notices</h3>{activeUpdates.map((item) => <p key={item.id} className="mt-2">{item.type}: {item.title} · {item.targetName} · {formatDate(item.dueDate || item.date)}</p>)}{!activeUpdates.length && <p className="mt-2">No current notices or assignments.</p>}
        </section>

        {printMode === "receipt" && studentRecord && <section className="student-receipt-area hidden bg-white p-8 text-slate-900">
          <header className="flex items-center gap-4 border-b-2 border-[#F5B91B] pb-5"><div className="grid h-20 w-20 shrink-0 place-items-center sm:h-24 sm:w-24">{logoFailed ? <span className="font-black text-[#082B59]">OA</span> : <img src={academyLogo} alt="Oxford Academy crest" className="h-full w-full object-contain drop-shadow-md" onError={() => setLogoFailed(true)} />}</div><div><h1 className="text-xl font-black">Oxford Computer Center & Oxford Academy Nushki</h1><p className="mt-1 text-sm">{MOTTO}</p><p className="mt-1 text-xs">Official Student Fee {feeStatus === "Paid" ? "Receipt" : "Statement"}</p></div></header>
          <h2 className="mt-6 text-2xl font-black">{feeStatus === "Paid" ? "Fee Receipt" : "Fee Statement"}</h2>
          <div className="mt-5 grid grid-cols-2 gap-3">{[
            ["Receipt reference", latestPayment?.id || (feeStatus === "Due" ? "No payment receipt issued" : "Payment reference unavailable")],
            ["Date", latestPayment?.timestamp || (latestPayment?.date ? formatDate(latestPayment.date) : formatDate(studentRecord.enrollmentDate || studentRecord.admissionDate))],
            ["Student name", studentName],
            ["Student ID", studentId],
            ["Course", studentCourseNames.join(", ") || "Course pending"],
            ["Batch", studentRecord.batch || "Not assigned"],
            ["Amount", "Rs. " + receiptAmount.toLocaleString() + " (PKR " + receiptAmount.toLocaleString() + ")"],
            ["Payment status", feeStatus],
          ].map(([label, value]) => <div key={label} className="rounded-lg border border-slate-200 p-3"><p className="text-xs uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 break-words font-bold">{value}</p></div>)}</div>
          <p className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-500">{feeStatus === "Paid" ? "Payment recorded in the Oxford Academy fee ledger." : "This statement confirms the standard fee amount. It is not proof of payment."}</p>
        </section>}
      </main>

      <RoleAssistant role="student" className="!z-40" context={{ student: { name: studentName, email: studentEmail, id: studentRecord?.id || "Pending enrollment", phone: studentRecord?.phone || "", guardian: studentRecord?.father || "", course: studentCourseNames.join(", ") || "Not assigned", batch: studentRecord?.batch || "Not assigned", feeAmount: studentRecord ? studentFeeAmount : null }, courses: courseDetails.map((course) => ({ name: course.name, fee: getCourseFee(course.name, courses) })), sessions: courseDetails.filter((course) => course.batch).map((course) => ({ id: course.batch.id, name: course.batch.sessionName || course.batch.id, course: course.name, days: course.batch.days, time: course.batch.time })), feeStatus, admissionStatus: latestAdmission?.status, recommendation: latestAdmission?.recommendation, attendanceSummary: markedAttendance ? `${attendanceCounts.Present || 0} present, ${attendanceCounts.Absent || 0} absent, ${attendanceCounts.Late || 0} late, ${attendanceCounts.Excused || 0} excused (${attendanceRate}% attendance).` : "No attendance sessions have been recorded for your account yet.", activeUpdates: activeUpdates.map((item) => item.title) }} />

      {studentRecord && dialog?.type === "update" && <Modal title={dialog.item.title} onClose={() => setDialog(null)}>
        <div className="flex flex-wrap items-center gap-2"><Badge value={dialog.item.type} /><span className="text-xs font-semibold text-slate-500">{dialog.item.author} · {formatDate(dialog.item.date)}</span></div>
        <div className="mt-4 rounded-2xl bg-slate-50 p-4"><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{dialog.item.description || "No additional instructions were provided."}</p></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2"><Tile label="Target" value={dialog.item.targetName} /><Tile label={dialog.item.dueDate ? "Due date" : "Posted"} value={formatDate(dialog.item.dueDate || dialog.item.date)} /></div>
      </Modal>}

      {dialog?.type === "apply" && <Modal title="Apply for a Course" onClose={() => setDialog(null)}>
        <p className="mb-3 text-sm leading-6 text-slate-600">Your request will be sent to academy administration. Enrollment appears in your portal after approval.</p>
        <form noValidate onSubmit={submitAdmissionApplication} className="space-y-2.5">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="block text-xs font-bold text-slate-600">Student name<input required value={admissionForm.name} onChange={(event) => { setAdmissionForm((current) => ({ ...current, name: event.target.value })); setAdmissionValidationIssues([]); }} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-cyan-400" /></label>
            <label className="block text-xs font-bold text-slate-600">Father / guardian<input required value={admissionForm.father} onChange={(event) => { setAdmissionForm((current) => ({ ...current, father: event.target.value })); setAdmissionValidationIssues([]); }} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-cyan-400" /></label>
            <label className="block text-xs font-bold text-slate-600">Date of birth<input required type="date" value={admissionForm.dob} onChange={(event) => { setAdmissionForm((current) => ({ ...current, dob: event.target.value })); setAdmissionValidationIssues([]); }} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-cyan-400" /></label>
            <label className="block text-xs font-bold text-slate-600">Email for portal matching<input required type="email" value={admissionForm.email} readOnly className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-700 outline-none" /></label>
            <label className="block text-xs font-bold text-slate-600">Phone / contact<input required type="tel" maxLength={18} value={admissionForm.phone} onChange={(event) => { setAdmissionForm((current) => ({ ...current, phone: event.target.value })); setAdmissionValidationIssues([]); }} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-cyan-400" /></label>
            <label className="block text-xs font-bold text-slate-600">Gender<select required value={admissionForm.gender} onChange={changeApplicationGender} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-cyan-400"><option value="">Choose gender</option><option value="Male">Male</option><option value="Female">Female</option></select></label>
            <label className="block text-xs font-bold text-slate-600">Course<select required value={admissionForm.course} onChange={(event) => { const course = event.target.value; setAdmissionForm((current) => ({ ...current, course, sessionId: "" })); setReadinessQuestions(createReadinessQuestions(course, readinessQuestions)); setReadinessAnswers({}); setAdmissionValidationIssues([]); }} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-cyan-400"><option value="">Choose a course</option>{applicationCourses.map((course) => <option key={course.id || course.name} value={course.name}>{course.name}</option>)}</select></label>
            <label className="block text-xs font-bold text-slate-600">Preferred session<select required value={admissionForm.sessionId} onChange={(event) => { setAdmissionForm((current) => ({ ...current, sessionId: event.target.value })); setAdmissionValidationIssues([]); }} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-cyan-400"><option value="">Choose matching session</option>{matchingApplicationSessions.map((session) => <option key={session.id} value={session.id}>{session.name} · {session.time}</option>)}</select></label>
            <label className="block text-xs font-bold text-slate-600 sm:col-span-2">Qualification / education level<input required value={admissionForm.qualification} onChange={(event) => { setAdmissionForm((current) => ({ ...current, qualification: event.target.value })); setAdmissionValidationIssues([]); }} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-cyan-400" /></label>
          </div>
          <ProfilePhotoPicker name={admissionForm.name || "Student"} gender={admissionForm.gender} avatarStyle={admissionForm.avatarStyle} photo={admissionForm.photoDataUrl} onAvatar={chooseAdmissionAvatar} onGallery={changeApplicationPhoto} error={admissionPhotoError} />
          <ReadinessCheck course={admissionForm.course} answers={readinessAnswers} questions={readinessQuestions} onChange={(question, value) => setReadinessAnswers((current) => ({ ...current, [question]: value }))} onRegenerate={() => { setReadinessQuestions(createReadinessQuestions(admissionForm.course, readinessQuestions)); setReadinessAnswers({}); setAdmissionValidationIssues([]); }} />
          <label className="block text-xs font-bold text-slate-600">Additional details (optional)<textarea rows={2} maxLength={2000} value={admissionForm.notes} onChange={(event) => setAdmissionForm((current) => ({ ...current, notes: event.target.value }))} className="mt-1 w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-cyan-400" /></label>
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-bold text-[#082B59]">Course fee: Rs. {getCourseFee(admissionForm.course, courses).toLocaleString()}</p>
          {admissionValidationIssues.length > 0 && <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900" role="alert" aria-live="assertive"><p>Please complete or correct these details before applying:</p><ul className="mt-2 list-disc space-y-1 pl-5">{admissionValidationIssues.map((issue) => <li key={issue}>{issue}</li>)}</ul></div>}
          {admissionError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{admissionError}</p>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setDialog(null)} className={SECONDARY_BUTTON}>Cancel</button><button type="submit" disabled={admissionSubmitting} className={PRIMARY_BUTTON + " disabled:cursor-wait disabled:opacity-60"}>{admissionSubmitting ? "Submitting…" : "Submit Application"}</button></div>
        </form>
      </Modal>}

      {dialog?.type === "profileEdit" && studentRecord && <Modal title="Edit Student Profile" onClose={() => setDialog(null)}>
        <p className="mb-4 text-sm leading-6 text-slate-600">Your photo or avatar saves immediately. Guardian and contact changes are sent to the academy office for review.</p>
        {profilePhotoMessage && <p role="status" className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{profilePhotoMessage}</p>}
        {pendingProfileRequest && <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">A contact update is already under review. You can still change your photo.</p>}
        {profileMessage && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{profileMessage}</p>}
        <form onSubmit={submitProfileEdit} className="space-y-4">
          <label className="block text-xs font-bold text-slate-600">Father / guardian name<input required value={profileEditForm.father} onChange={(event) => setProfileEditForm((current) => ({ ...current, father: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-cyan-400" /></label>
          <label className="block text-xs font-bold text-slate-600">Phone / contact number<input required type="tel" maxLength={18} value={profileEditForm.phone} onChange={(event) => setProfileEditForm((current) => ({ ...current, phone: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-cyan-400" /></label>
          <ProfilePhotoPicker name={studentName} gender={studentRecord.gender} avatarStyle={profileEditForm.avatarStyle} photo={profileEditForm.photoDataUrl} onAvatar={(avatarStyle) => { void chooseStudentProfileAvatar(avatarStyle); }} onGallery={changeProfilePhoto} error={profilePhotoError} />
          <label className="block text-xs font-bold text-slate-600">Note for the office <textarea rows={3} maxLength={2000} value={profileEditForm.reason} onChange={(event) => setProfileEditForm((current) => ({ ...current, reason: event.target.value }))} className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-cyan-400" placeholder="Optional context for this correction" /></label>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setDialog(null)} className={SECONDARY_BUTTON}>Close</button><button type="submit" className={PRIMARY_BUTTON}>Send Contact Update for Review</button></div>
        </form>
      </Modal>}

      {dialog?.type === "receipt" && studentRecord && <Modal title={feeStatus === "Paid" ? "Printable Fee Receipt" : "Fee Statement Preview"} onClose={() => setDialog(null)}>
        <div className="rounded-2xl border border-[#F5B91B]/45 bg-[#082B59] p-5 text-white"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-black uppercase tracking-[.2em] text-cyan-200">Oxford Academy · Fee ledger</p><h3 className="mt-2 text-2xl font-black">Rs. {receiptAmount.toLocaleString()}</h3><p className="mt-1 text-sm text-blue-100">{studentCourseNames.join(", ") || "Course pending"}</p></div><Badge value={feeStatus} /></div></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2"><Tile label="Receipt reference" value={latestPayment?.id || (feeStatus === "Due" ? "No payment receipt issued" : "Payment reference unavailable")} /><Tile label="Date" value={latestPayment?.timestamp || (latestPayment?.date ? formatDate(latestPayment.date) : formatDate(studentRecord.enrollmentDate || studentRecord.admissionDate))} /><Tile label="Student" value={studentName} /><Tile label="Student ID" value={studentId} /><Tile label="Course & batch" value={studentCourseNames.join(", ") + " · " + (studentRecord.batch || "Not assigned")} /><Tile label="Payment status" value={feeStatus} /></div>
        {feeStatus === "Due" && <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">This is a fee statement preview, not a payment receipt. A receipt reference will appear after the academy records your payment.</p>}
        <div className="mt-5 flex justify-end"><button type="button" onClick={() => printStudent("receipt")} className={PRIMARY_BUTTON}>Print {feeStatus === "Paid" ? "Receipt" : "Statement"}</button></div>
      </Modal>}

      {dialog?.type === "developer" && <Modal title="Developer Profile" onClose={() => setDialog(null)}>
        <div className="text-center">
          <div className="mx-auto h-28 w-28 overflow-hidden rounded-[30px] border-4 border-[#F5B91B]/70 bg-gradient-to-br from-[#082B59] to-[#16B8E8] shadow-lg sm:h-32 sm:w-32">
            {developerPortraitFailed
              ? <div className="grid h-full w-full place-items-center text-4xl font-black text-white">M</div>
              : <img src={developerPortrait} alt={DEVELOPER.name} loading="lazy" decoding="async" className="h-full w-full object-cover" onError={() => setDeveloperPortraitFailed(true)} />}
          </div>
          <h3 className="mt-5 text-2xl font-black text-[#082B59]">{DEVELOPER.name}</h3>
          <p className="mt-2 inline-block rounded-full bg-cyan-50 px-4 py-2 text-xs font-bold text-[#079bc8]">{DEVELOPER.specialty}</p>
          <div className="mt-6 grid gap-3 text-left sm:grid-cols-2">
            <a href={`mailto:${DEVELOPER.email}`} className="min-w-0 rounded-xl bg-slate-50 p-4 transition hover:bg-cyan-50">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Email</span>
              <span className="mt-1 block break-all text-sm font-bold text-[#082B59]">{DEVELOPER.email}</span>
            </a>
            <a href={`tel:${DEVELOPER.phone}`} className="rounded-xl bg-slate-50 p-4 transition hover:bg-cyan-50">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Contact</span>
              <span className="mt-1 block text-sm font-bold text-[#082B59]">{DEVELOPER.phone}</span>
            </a>
          </div>
          <p className="mt-6 text-xs leading-6 text-slate-500">Website design, system architecture, and development.</p>
        </div>
      </Modal>}
    </div>
  );
}
