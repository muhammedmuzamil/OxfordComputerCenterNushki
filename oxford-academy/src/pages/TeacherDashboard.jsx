import { useEffect, useState } from "react";
import PortalDashboardHeader, { PortalDashboardFooter, PortalSearch } from "../components/PortalDashboardChrome";
import PortalIcon from "../components/PortalIcon";
import PersonAvatar from "../components/PersonAvatar";
import ProfilePhotoPicker from "../components/ProfilePhotoPicker";
import RoleAssistant from "../components/RoleAssistant";
import MiniBarChart from "../components/MiniBarChart";
import { getCourseFee, loadAdminData, saveAdminData, subscribeAdminData, updateOwnTeacherProfile } from "../lib/admissionsStore";
import { compressProfileImage } from "../lib/media";

const TABS = [
  { id: "overview", label: "Overview", icon: "overview" },
  { id: "batches", label: "My Batches & Syllabus", icon: "courses" },
  { id: "attendance", label: "Attendance Register", icon: "attendance" },
  { id: "students", label: "Students & Practical Performance", icon: "students" },
  { id: "updates", label: "Assignments & Notices", icon: "updates" },
];

const ATTENDANCE_STATUSES = ["Present", "Absent", "Late", "Excused"];
const EVALUATION_STATUSES = ["Excellent", "On Track", "Needs Practice", "Not Evaluated"];
const ASSIGNMENT_TYPES = ["Lab Task", "Assignment", "Exam Notice", "General"];
const INPUT_CLASS = "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100";

function toLocalDateISO(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDate(date) {
  if (!date) return "Not set";
  const parsed = new Date(`${date.slice(0, 10)}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString("en-PK", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function attendanceKey(date, batchId) {
  return `${date}::${batchId}`;
}

function StatusPill({ value }) {
  const styles = {
    Present: "border-emerald-200 bg-emerald-50 text-emerald-700",
    Excellent: "border-emerald-200 bg-emerald-50 text-emerald-700",
    Active: "border-emerald-200 bg-emerald-50 text-emerald-700",
    Absent: "border-rose-200 bg-rose-50 text-rose-700",
    "Needs Practice": "border-rose-200 bg-rose-50 text-rose-700",
    Late: "border-amber-200 bg-amber-50 text-amber-800",
    "On Track": "border-amber-200 bg-amber-50 text-amber-800",
    Pending: "border-amber-200 bg-amber-50 text-amber-800",
    Excused: "border-sky-200 bg-sky-50 text-sky-700",
    "Not Evaluated": "border-slate-200 bg-slate-100 text-slate-600",
  };
  return <span className={`inline-flex max-w-full items-center rounded-full border px-3 py-1 text-xs font-bold ${styles[value] || "border-slate-200 bg-slate-100 text-slate-600"}`}>{value || "Not Evaluated"}</span>;
}

function PanelHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-[10px] font-black uppercase tracking-[.2em] text-cyan-700">{eyebrow}</p>}
        <h2 className="text-xl font-black tracking-tight text-[#082B59] sm:text-2xl">{title}</h2>
        {description && <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function InfoTile({ label, value }) {
  return (
    <div className="min-w-0 rounded-xl bg-slate-50 p-3">
      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-bold text-slate-800">{value || "—"}</p>
    </div>
  );
}

function EmptyState({ title, message, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-10 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#082B59]/5 text-xl text-[#082B59]">✦</div>
      <h3 className="mt-3 font-black text-slate-800">{title}</h3>
      <p className="mx-auto mt-1 max-w-xl text-sm leading-6 text-slate-500">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

function MetricCard({ label, value, caption, mark, tone = "navy" }) {
  const tones = {
    navy: "bg-[#082B59] text-white border-[#082B59]",
    gold: "bg-white text-[#082B59] border-[#F5B91B]/50",
    cyan: "bg-white text-[#082B59] border-cyan-200",
    slate: "bg-white text-[#082B59] border-slate-200",
  };
  return (
    <article className={`min-w-0 rounded-[22px] border p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg ${tones[tone]}`}>
      <div className="flex items-start justify-between gap-3">
        <p className={`text-xs font-black uppercase tracking-wider ${tone === "navy" ? "text-blue-200" : "text-slate-500"}`}>{label}</p>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${tone === "navy" ? "bg-white/10 text-[#F5B91B]" : "bg-[#082B59]/5 text-cyan-700"}`}><PortalIcon name={mark} size={18} /></span>
      </div>
      <p className="mt-4 break-words text-3xl font-black tracking-tight">{value}</p>
      <p className={`mt-1 text-xs ${tone === "navy" ? "text-blue-200" : "text-slate-500"}`}>{caption}</p>
    </article>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div
      className="teacher-backdrop fixed inset-0 z-50 flex items-end justify-center bg-[#04162d]/65 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section className="teacher-modal max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]" role="dialog" aria-modal="true" aria-labelledby="teacher-modal-title">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:px-6">
          <h2 id="teacher-modal-title" className="text-lg font-black text-[#082B59]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-xl text-slate-600 transition hover:bg-slate-200">×</button>
        </header>
        <div className="p-5 sm:p-6">{children}</div>
      </section>
    </div>
  );
}

export default function TeacherDashboard({
  user,
  profile,
  onSignOut,
  isSigningOut = false,
  signOutError = "",
}) {
  const [adminData, setAdminData] = useState(loadAdminData);
  const [activeTab, setActiveTab] = useState("overview");
  const [globalSearch, setGlobalSearch] = useState("");
  const [studentCourseFilter, setStudentCourseFilter] = useState("All");
  const [rosterBatchFilter, setRosterBatchFilter] = useState("All");
  const [attendanceCourse, setAttendanceCourse] = useState("All");
  const [attendanceBatchId, setAttendanceBatchId] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(toLocalDateISO());
  const [showArchived, setShowArchived] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [evaluationForm, setEvaluationForm] = useState({ score: "", status: "Not Evaluated", feedback: "" });
  const [assignmentForm, setAssignmentForm] = useState({ title: "", target: "All academy", dueDate: "", type: "Assignment", description: "" });
  const [photoError, setPhotoError] = useState("");
  const [photoMessage, setPhotoMessage] = useState("");
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [teacherProfileForm, setTeacherProfileForm] = useState({ name: "", phone: "", gender: "", photoDataUrl: "", avatarStyle: "", qualification: "", role: "" });
  const [refreshNotice, setRefreshNotice] = useState("");
  const [attendanceNotice, setAttendanceNotice] = useState("");

  useEffect(() => subscribeAdminData(setAdminData), []);

  useEffect(() => {
    if (!selectedStudent && !pendingDelete && !profileModalOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedStudent(null);
        setPendingDelete(null);
        setProfileModalOpen(false);
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedStudent, pendingDelete, profileModalOpen]);

  const today = toLocalDateISO();
  const todayLabel = formatDate(today);
  const query = normalize(globalSearch);
  const courses = adminData.courses;
  const batches = adminData.batches;
  const students = adminData.students;
  const teachers = adminData.teachers;
  const notices = adminData.notices;
  const assignments = adminData.assignments;
  const attendanceRecords = adminData.attendanceRecords;
  const syllabusProgress = adminData.syllabusProgress;
  const studentEvaluations = adminData.studentEvaluations;

  const userMetadata = user?.user_metadata || {};
  const teacherName = profile?.full_name?.trim() || userMetadata.full_name?.trim() || userMetadata.name?.trim() || user?.email?.split("@")[0] || "Teacher";
  const teacherEmail = user?.email || profile?.email || "Email not provided";
  const teacherRecord = teachers.find((teacher) => user?.id && String(teacher.userId || "") === String(user.id))
    || teachers.find((teacher) => user?.email && normalize(teacher.email) === normalize(user.email));
  const designation = teacherRecord?.role || profile?.designation || userMetadata.designation || "Faculty";
  const assignedCourses = teacherRecord?.courses?.length
    ? teacherRecord.courses
    : teacherRecord?.course
      ? [teacherRecord.course]
      : [];
  const assignedBatchIds = String(teacherRecord?.batch || "").split(",").map((part) => part.trim()).filter(Boolean);
  const hasFacultyAssignment = Boolean(teacherRecord && (assignedCourses.length || assignedBatchIds.length));
  const assignedCourseNames = new Set(assignedCourses.map(normalize));
  const assignedBatches = batches.filter((batch) => assignedBatchIds.includes(batch.id) || assignedCourseNames.has(normalize(batch.course)));
  const scheduleBatches = assignedBatches;

  const matchesStudentBatch = (student, batch) => {
    if (!batch) return false;
    const actualBatch = student.batchId || student.batch;
    if (actualBatch === batch.id) return true;
    if (student.batchId) return false;
    if (student.course !== batch.course) return false;
    return true;
  };

  const facultyStudents = hasFacultyAssignment
    ? students.filter((student) => assignedCourseNames.has(normalize(student.course)) || assignedBatchIds.includes(student.batchId || student.batch))
    : [];
  const assignedCourseOptions = [...new Set([
    ...assignedCourses,
    ...assignedBatches.map((batch) => batch.course),
  ].filter(Boolean))];

  const allUpdates = [
    ...notices.map((notice) => ({
      id: `notice-${notice.id}`,
      sourceId: notice.id,
      source: "notice",
      title: notice.title,
      description: notice.message,
      type: notice.source === "faculty" ? "Class Notice" : "Academy Notice",
      targetName: "All academy",
      date: notice.date,
      archived: false,
      author: notice.author || "Academy Administration",
    })),
    ...assignments.map((assignment) => ({
      ...assignment,
      source: "assignment",
      description: assignment.description,
      date: assignment.createdAt || assignment.date,
      targetName: assignment.targetName || assignment.target || "All academy",
      author: assignment.author || teacherName,
    })),
  ].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

  const visibleUpdates = allUpdates.filter((item) => {
    const isVisible = showArchived || !item.archived;
    const matchesQuery = !query || normalize(`${item.title} ${item.description} ${item.type} ${item.targetName} ${item.author}`).includes(query);
    return isVisible && matchesQuery;
  });
  const assistantUpdates = allUpdates.filter((item) => {
    if (item.source === "notice") return true;
    if (item.authorId === user?.id || item.targetType === "academy") return true;
    if (item.targetType === "batch") return assignedBatchIds.includes(String(item.targetId));
    if (item.targetType === "course") return assignedCourseNames.has(normalize(item.targetId));
    return false;
  }).filter((item) => !item.archived).slice(0, 8).map((item) => item.title);

  const visibleBatches = assignedBatches.filter((batch) => !query || normalize(`${batch.id} ${batch.course} ${batch.room} ${batch.sessionName} ${batch.days} ${batch.time}`).includes(query));
  const visibleRoster = facultyStudents.filter((student) => {
    const searchable = `${student.id} ${student.name} ${student.father} ${student.phone} ${student.course} ${student.batch} ${student.qualification}`;
    return (!query || normalize(searchable).includes(query)) &&
      (studentCourseFilter === "All" || student.course === studentCourseFilter) &&
      (rosterBatchFilter === "All" || matchesStudentBatch(student, batches.find((batch) => batch.id === rosterBatchFilter)));
  });

  const activeAttendanceBatches = attendanceCourse === "All"
    ? assignedBatches
    : assignedBatches.filter((batch) => normalize(batch.course) === normalize(attendanceCourse));
  const selectedAttendanceBatch = activeAttendanceBatches.find((batch) => batch.id === attendanceBatchId) || activeAttendanceBatches[0] || null;
  const selectedAttendanceKey = selectedAttendanceBatch ? attendanceKey(attendanceDate, selectedAttendanceBatch.id) : "";
  const selectedAttendanceRecords = selectedAttendanceKey ? attendanceRecords[selectedAttendanceKey] || {} : {};
  const attendanceStudents = facultyStudents.filter((student) =>
    selectedAttendanceBatch && matchesStudentBatch(student, selectedAttendanceBatch) &&
    (!query || normalize(`${student.id} ${student.name} ${student.phone} ${student.course}`).includes(query))
  );
  const attendanceCounts = ATTENDANCE_STATUSES.reduce((counts, status) => {
    counts[status] = attendanceStudents.filter((student) => selectedAttendanceRecords[student.id]?.status === status).length;
    return counts;
  }, {});
  const markedAttendanceCount = Object.values(attendanceCounts).reduce((total, count) => total + count, 0);
  const attendanceRate = markedAttendanceCount ? Math.round((attendanceCounts.Present / markedAttendanceCount) * 100) : 0;

  const todayAttendanceEntries = Object.entries(attendanceRecords)
    .filter(([key]) => key.startsWith(`${today}::`))
    .flatMap(([, records]) => Object.values(records || {}));
  const todayMarkedCount = todayAttendanceEntries.filter((record) => ATTENDANCE_STATUSES.includes(record.status)).length;
  const todayPresentCount = todayAttendanceEntries.filter((record) => record.status === "Present").length;
  const todayAttendanceRate = todayMarkedCount ? Math.round((todayPresentCount / todayMarkedCount) * 100) : 0;
  const todayAttendanceCounts = ATTENDANCE_STATUSES.map((status) => ({
    label: status,
    value: todayAttendanceEntries.filter((record) => record.status === status).length,
  }));

  const selectedEvaluation = selectedStudent ? studentEvaluations[selectedStudent.id] || { score: "", status: "Not Evaluated", feedback: "" } : null;
  const selectedStudentAttendance = selectedStudent
    ? Object.entries(attendanceRecords).flatMap(([key, records]) => records?.[selectedStudent.id] ? [{ key, ...records[selectedStudent.id] }] : [])
    : [];
  const selectedStudentPresent = selectedStudentAttendance.filter((record) => record.status === "Present").length;
  const selectedStudentAttendanceRate = selectedStudentAttendance.length
    ? Math.round((selectedStudentPresent / selectedStudentAttendance.length) * 100)
    : 0;

  function updateShared(patch) {
    return saveAdminData(patch);
  }

  function refreshSharedData() {
    setAdminData(loadAdminData());
    setRefreshNotice("Academy roster, batches, and class updates have been refreshed.");
  }

  function openTeacherProfile() {
    if (!user?.id) {
      setPhotoError("Your signed-in teacher account could not be verified. Sign in again and retry.");
      setPhotoMessage("");
      return;
    }
    setTeacherProfileForm({
      name: teacherRecord?.name || teacherName,
      phone: teacherRecord?.phone || "",
      gender: teacherRecord?.gender || "",
      photoDataUrl: teacherRecord?.photoDataUrl || "",
      avatarStyle: teacherRecord?.avatarStyle || "",
      qualification: teacherRecord?.qualification || "",
      role: teacherRecord?.role || designation,
    });
    setPhotoError("");
    setPhotoMessage("");
    setProfileModalOpen(true);
  }

  async function changeTeacherGalleryPhoto(file) {
    if (!file) return;
    setPhotoError("");
    setPhotoMessage("");
    try {
      const photoDataUrl = await compressProfileImage(file);
      setTeacherProfileForm((current) => ({ ...current, photoDataUrl, avatarStyle: "" }));
      await saveTeacherPhoto(photoDataUrl, "");
    } catch {
      setPhotoError("Choose a JPG, PNG, or WebP image smaller than 12 MB.");
    }
  }

  async function persistTeacherProfile(values, closeOnSuccess = false) {
    if (!user?.id) {
      setPhotoError("Your signed-in teacher account could not be verified. Sign in again and retry.");
      return false;
    }
    setPhotoError("");
    setPhotoMessage("Saving your changes on this device and syncing securely…");
    setIsSavingProfile(true);
    try {
      const result = await updateOwnTeacherProfile({
      userId: user.id,
        email: user.email || profile?.email || teacherRecord?.email,
        name: values.name,
        phone: values.phone,
        gender: values.gender,
        qualification: values.qualification,
        designation: values.role,
        photoDataUrl: values.photoDataUrl,
        avatarStyle: values.avatarStyle,
      });
      if (result.error || result.validationErrors?.length) {
        setPhotoError(result.error || result.validationErrors.join(" "));
        setPhotoMessage("");
        return false;
      }
      if (result.data) setAdminData(result.data);

      const sync = result.syncPromise ? await result.syncPromise : { configured: false, synced: false };
      if (sync.synced) {
        setPhotoMessage("Your profile and photo were saved and synchronized.");
        if (closeOnSuccess) setProfileModalOpen(false);
      } else if (sync.configured) {
        setPhotoMessage("Your changes are visible and saved on this device. Secure account sync did not complete; check the teacher-profile migration and connection, then retry.");
      } else if (result.persisted) {
        setPhotoMessage("Your profile and photo were saved on this device. Supabase is not configured in this environment.");
        if (closeOnSuccess) setProfileModalOpen(false);
      } else {
        setPhotoMessage("Your changes are visible for this session, but browser storage is unavailable.");
        if (closeOnSuccess) setProfileModalOpen(false);
      }
      return true;
    } catch {
      setPhotoError("Your profile could not be synchronized. Your local changes are still visible; check your connection and retry.");
      return false;
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function saveTeacherPhoto(photoDataUrl, avatarStyle) {
    const values = {
      ...teacherProfileForm,
      name: teacherProfileForm.name || teacherRecord?.name || teacherName,
      phone: teacherProfileForm.phone || teacherRecord?.phone || "",
      photoDataUrl,
      avatarStyle,
    };
    await persistTeacherProfile(values);
  }

  async function chooseTeacherAvatar(avatarStyle) {
    setTeacherProfileForm((current) => ({ ...current, avatarStyle, photoDataUrl: "" }));
    await saveTeacherPhoto("", avatarStyle);
  }

  async function saveTeacherProfile(event) {
    event.preventDefault();
    if (isSavingProfile) return;
    await persistTeacherProfile(teacherProfileForm, true);
  }

  function setSyllabusPercent(batchId, value) {
    const next = { ...syllabusProgress, [batchId]: Number(value) };
    updateShared({ syllabusProgress: next });
  }

  function takeAttendance(batch) {
    setAttendanceCourse(batch?.course || "All");
    setAttendanceBatchId(batch?.id || "");
    setActiveTab("attendance");
  }

  function viewBatchStudents(batch) {
    setRosterBatchFilter(batch.id);
    setStudentCourseFilter("All");
    setActiveTab("students");
  }

  function setAttendanceForStudent(studentId, status) {
    if (!selectedAttendanceKey || !ATTENDANCE_STATUSES.includes(status)
      || !attendanceStudents.some((student) => String(student.id) === String(studentId))) return;
    const current = selectedAttendanceRecords[studentId] || {};
    const nextRecords = {
      ...attendanceRecords,
      [selectedAttendanceKey]: {
        ...selectedAttendanceRecords,
        [studentId]: { ...current, status, updatedAt: new Date().toISOString() },
      },
    };
    const result = updateShared({ attendanceRecords: nextRecords });
    setAttendanceNotice(result.persisted
      ? "Attendance updated and saved on this device; sync will continue when available."
      : "Attendance updated for this session; browser storage is unavailable.");
  }

  function setAttendanceRemark(studentId, remark) {
    if (!selectedAttendanceKey || !attendanceStudents.some((student) => String(student.id) === String(studentId))) return;
    const current = selectedAttendanceRecords[studentId] || {};
    const nextRecords = {
      ...attendanceRecords,
      [selectedAttendanceKey]: {
        ...selectedAttendanceRecords,
        [studentId]: { ...current, remark, updatedAt: new Date().toISOString() },
      },
    };
    const result = updateShared({ attendanceRecords: nextRecords });
    setAttendanceNotice(result.persisted
      ? "Attendance note saved on this device; sync will continue when available."
      : "Attendance note updated for this session; browser storage is unavailable.");
  }

  function markAllPresent() {
    if (!selectedAttendanceKey || !attendanceStudents.length) return;
    const rows = { ...selectedAttendanceRecords };
    attendanceStudents.forEach((student) => {
      rows[student.id] = { ...rows[student.id], status: "Present", updatedAt: new Date().toISOString() };
    });
    const result = updateShared({ attendanceRecords: { ...attendanceRecords, [selectedAttendanceKey]: rows } });
    setAttendanceNotice(result.persisted
      ? `Marked ${attendanceStudents.length} students present and saved on this device.`
      : `Marked ${attendanceStudents.length} students present for this session; browser storage is unavailable.`);
  }

  function resetAttendance() {
    if (!selectedAttendanceKey) return;
    const next = { ...attendanceRecords };
    delete next[selectedAttendanceKey];
    const result = updateShared({ attendanceRecords: next });
    setAttendanceNotice(result.persisted
      ? "Attendance register cleared and saved on this device."
      : "Attendance register cleared for this session; browser storage is unavailable.");
  }

  function openStudentProfile(student) {
    const evaluation = studentEvaluations[student.id] || { score: "", status: "Not Evaluated", feedback: "" };
    setEvaluationForm({ score: evaluation.score || "", status: evaluation.status || "Not Evaluated", feedback: evaluation.feedback || "" });
    setSelectedStudent(student);
  }

  function saveStudentEvaluation(event) {
    event.preventDefault();
    if (!selectedStudent) return;
    const next = {
      ...studentEvaluations,
      [selectedStudent.id]: { ...evaluationForm, updatedAt: new Date().toISOString(), teacher: teacherName },
    };
    updateShared({ studentEvaluations: next });
    setSelectedStudent(null);
  }

  function updateAssignmentForm(event) {
    setAssignmentForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function postAssignment(event) {
    event.preventDefault();
    if (!assignmentForm.title.trim() || !assignmentForm.description.trim()) return;
    const [targetType, targetId] = assignmentForm.target.includes(":")
      ? assignmentForm.target.split(":", 2)
      : ["academy", assignmentForm.target];
    const targetName = targetType === "batch"
      ? batches.find((batch) => batch.id === targetId)?.id || targetId
      : targetType === "course"
        ? courses.find((course) => course.name === targetId)?.name || targetId
        : "All academy";
    const item = {
      id: `FAC-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      title: assignmentForm.title.trim(),
      targetType,
      targetId,
      targetName,
      dueDate: assignmentForm.dueDate,
      type: assignmentForm.type,
      description: assignmentForm.description.trim(),
      createdAt: new Date().toISOString(),
      author: teacherName,
      authorId: user?.id || "",
      archived: false,
    };
    updateShared({ assignments: [item, ...assignments] });
    setAssignmentForm({ title: "", target: "All academy", dueDate: "", type: "Assignment", description: "" });
  }

  function toggleAssignmentArchive(id) {
    updateShared({ assignments: assignments.map((item) => item.id === id ? { ...item, archived: !item.archived } : item) });
  }

  function removeFacultyNotice(id) {
    updateShared({ notices: notices.filter((notice) => notice.id !== id) });
  }

  function confirmDeleteUpdate() {
    if (!pendingDelete) return;
    if (pendingDelete.source === "assignment") {
      updateShared({ assignments: assignments.filter((item) => String(item.id) !== String(pendingDelete.id)) });
    } else if (pendingDelete.source === "notice" && pendingDelete.sourceId) {
      removeFacultyNotice(pendingDelete.sourceId);
    }
    setPendingDelete(null);
  }

  function openClassNotice() {
    setAssignmentForm((current) => ({ ...current, type: "General" }));
    setActiveTab("updates");
  }

  function printFacultyReport() {
    window.print();
  }

  function handleSignOut() {
    if (typeof onSignOut === "function") onSignOut();
    else window.location.assign("/login");
  }

  const standardButton = "inline-flex min-h-11 items-center justify-center rounded-xl bg-[#082B59] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#103d76] active:translate-y-0";
  const secondaryButton = "inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#082B59] transition hover:border-cyan-300 hover:bg-cyan-50";

  return (
    <div className="teacher-dashboard portal-shell min-h-screen w-full overflow-x-hidden bg-[#f3f6fb] text-slate-800">
      <style>{`
        @keyframes teacherFadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes teacherModalIn { from { opacity: 0; transform: translateY(16px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes teacherBackdrop { from { opacity: 0; } to { opacity: 1; } }
        .teacher-enter { animation: teacherFadeUp .38s cubic-bezier(.22,1,.36,1) both; }
        .teacher-modal { animation: teacherModalIn .24s cubic-bezier(.22,1,.36,1) both; }
        .teacher-backdrop { animation: teacherBackdrop .16s ease-out both; }
        .teacher-scroll::-webkit-scrollbar { height: 5px; width: 5px; }
        .teacher-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 99px; }
        @media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; } }
        @media print {
          body * { visibility: hidden !important; }
          .teacher-print-area, .teacher-print-area * { visibility: visible !important; }
          .teacher-print-area { position: absolute !important; inset: 0 auto auto 0 !important; left: 0 !important; width: 100% !important; padding: 24px !important; background: white !important; }
          .no-print { display: none !important; }
        }
      `}</style>

      <PortalDashboardHeader
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        portalLabel="Faculty Portal"
        onSignOut={handleSignOut}
        isSigningOut={isSigningOut}
      />

      <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {signOutError && <div role="alert" className="no-print mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{signOutError}</div>}

        <section className="no-print teacher-enter mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="min-w-0">
            <p className="mb-2 text-[10px] font-black uppercase tracking-[.22em] text-cyan-700">Oxford Academy · Faculty Control Center</p>
            <div className="flex items-center gap-4">
              <PersonAvatar photo={teacherRecord?.photoDataUrl} gender={teacherRecord?.gender} avatarStyle={teacherRecord?.avatarStyle} name={teacherName} className="h-16 w-16 sm:h-[72px] sm:w-[72px]" />
              <h1 className="min-w-0 break-words text-3xl font-black tracking-tight text-[#082B59] sm:text-4xl">Welcome, {teacherName}</h1>
            </div>
            <p className="mt-2 break-words text-sm text-slate-500">{designation} · {teacherEmail}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => takeAttendance(scheduleBatches[0])} disabled={!scheduleBatches.length} className={`${standardButton} disabled:cursor-not-allowed disabled:opacity-50`}>Take Attendance</button>
            <button type="button" onClick={openClassNotice} className={secondaryButton}>+ Post Class Notice</button>
            <button type="button" onClick={refreshSharedData} className={secondaryButton}>Refresh Records</button>
            <button type="button" onClick={printFacultyReport} className={secondaryButton}>Print Faculty Report</button>
            <button type="button" onClick={openTeacherProfile} className={secondaryButton}>Edit Profile</button>
          </div>
          {(refreshNotice || photoMessage || photoError) && <div className="text-xs font-semibold">{refreshNotice && <p role="status" className="text-emerald-700">{refreshNotice}</p>}{photoMessage && <p role="status" className="text-emerald-700">{photoMessage}</p>}{photoError && <p role="alert" className="text-rose-700">{photoError}</p>}</div>}
        </section>

        <PortalSearch
          value={globalSearch}
          onChange={setGlobalSearch}
          placeholder="Search students, batches, and class updates"
        />

        {activeTab === "overview" && (
          <section key="overview" className="teacher-enter space-y-6">
            <div className="no-print grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Assigned Courses" value={assignedCourses.length} caption={assignedCourses.length ? assignedCourses.join(", ") : "No course assignment linked yet"} mark="courses" tone="navy" />
              <MetricCard label="Active Batches" value={assignedBatches.length} caption={assignedBatches.length ? "Faculty roster assignments" : "No batches assigned to this account"} mark="calendar" tone="gold" />
              <MetricCard label="Enrolled Students" value={facultyStudents.length} caption="Approved or explicitly enrolled records" mark="students" tone="cyan" />
              <MetricCard label="Today's Attendance Rate" value={`${todayAttendanceRate}%`} caption={`${todayPresentCount} present · ${todayMarkedCount} marked`} mark="attendance" tone="slate" />
            </div>

            <MiniBarChart title="Today's attendance" description="Marked student statuses" data={todayAttendanceCounts} />

            <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
              <section className="no-print rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                <PanelHeading eyebrow="Timetable & lab allocation" title="Today's Teaching Schedule" description="Open attendance directly for a scheduled batch." />
                {visibleBatches.filter((batch) => scheduleBatches.some((item) => item.id === batch.id)).length ? (
                  <div className="grid gap-3 md:grid-cols-2">
                    {visibleBatches.filter((batch) => scheduleBatches.some((item) => item.id === batch.id)).map((batch) => (
                      <article key={batch.id} className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 transition hover:-translate-y-0.5 hover:border-[#F5B91B]/50 hover:bg-white hover:shadow-md">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0"><p className="text-[10px] font-black uppercase tracking-widest text-cyan-700">{batch.id}</p><h3 className="mt-1 break-words font-black text-[#082B59]">{batch.course}</h3></div>
                          <span className="shrink-0 rounded-full bg-[#F5B91B]/20 px-2.5 py-1 text-[10px] font-black text-[#082B59]">{batch.sessionName || batch.shift}</span>
                        </div>
                        <p className="mt-3 text-xs text-slate-600">{batch.sessionName} · {batch.days} · {batch.time}</p>
                        <p className="mt-1 text-xs text-slate-500">Lab allocation: {batch.room || "To be assigned"}</p>
                        <p className="mt-1 text-xs font-bold text-[#082B59]">Standard course fee: Rs. {getCourseFee(batch.course, courses).toLocaleString()}</p>
                        <button type="button" onClick={() => takeAttendance(batch)} className={`${standardButton} mt-4 w-full`}>Take Attendance</button>
                      </article>
                    ))}
                  </div>
              ) : <EmptyState title={assignedBatches.length ? "No batches match your search" : "No batches assigned yet"} message={assignedBatches.length ? "Clear the global search to see your assigned batches." : "Your assigned batches will appear here when they are linked to your faculty account."} />}
              </section>

              <section className="no-print rounded-[24px] border border-[#F5B91B]/35 bg-white p-5 shadow-sm sm:p-6">
                <PanelHeading eyebrow="Latest communication" title="Class Updates & Notices" description="Recent academy notices and faculty assignments." action={<button type="button" onClick={() => setActiveTab("updates")} className="text-xs font-black text-cyan-700">View all →</button>} />
                <div className="space-y-3">
                  {visibleUpdates.slice(0, 4).map((item) => <article key={item.id} className="rounded-xl border border-slate-100 p-3"><div className="flex items-start justify-between gap-2"><p className="break-words text-sm font-black text-[#082B59]">{item.title}</p><StatusPill value={item.type} /></div><p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{item.description}</p><p className="mt-2 text-[10px] font-bold text-slate-400">{item.author} · {formatDate(item.date)}</p></article>)}
                  {!visibleUpdates.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No notices or assignments match your search.</p>}
                </div>
              </section>
            </div>

            <section className="no-print rounded-[24px] bg-[#082B59] p-5 text-white shadow-lg sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div><p className="text-[10px] font-black uppercase tracking-[.2em] text-cyan-200">Faculty profile</p><h2 className="mt-1 text-xl font-black">{teacherRecord?.name || teacherName}</h2><p className="mt-1 break-words text-sm text-blue-100">{designation} · {teacherEmail}</p></div>
                <div className="rounded-2xl border border-[#F5B91B]/35 bg-white/5 px-4 py-3 text-sm"><span className="block text-xs text-blue-200">Assigned courses</span><strong className="mt-1 block text-[#F5B91B]">{assignedCourses.length ? assignedCourses.join(" · ") : "No course assignment"}</strong></div>
              </div>
            </section>
          </section>
        )}

        {activeTab === "batches" && (
          <section key="batches" className="no-print teacher-enter">
            <PanelHeading eyebrow="Teaching resources" title="My Batches & Syllabus" description="Review academy schedules and update syllabus completion for each batch." />
            {visibleBatches.length ? <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {visibleBatches.map((batch) => {
                const isAssigned = assignedBatches.some((item) => item.id === batch.id);
                const count = students.filter((student) => matchesStudentBatch(student, batch)).length;
                const completion = Number(syllabusProgress[batch.id] || 0);
                return <article key={batch.id} className="flex min-w-0 flex-col rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#F5B91B]/50 hover:shadow-lg">
                  <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[10px] font-black uppercase tracking-widest text-cyan-700">{batch.id} · {batch.sessionName} · {batch.days}</p><h3 className="mt-2 break-words text-lg font-black text-[#082B59]">{batch.course}</h3></div><span className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-black ${isAssigned ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{isAssigned ? "Assigned" : "Academy batch"}</span></div>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs"><InfoTile label="Schedule" value={batch.time} /><InfoTile label="Lab / Room" value={batch.room} /><InfoTile label="Enrolled" value={`${count} students`} /><InfoTile label="Capacity" value={`${batch.capacity || "—"} seats`} /></div>
                  <div className="mt-4 rounded-xl border border-cyan-100 bg-cyan-50/50 p-4"><div className="flex items-center justify-between gap-2"><label htmlFor={`progress-${batch.id}`} className="text-xs font-black text-[#082B59]">Syllabus completion</label><strong className="text-sm text-cyan-800">{completion}%</strong></div><input id={`progress-${batch.id}`} type="range" min="0" max="100" step="5" value={completion} onChange={(event) => setSyllabusPercent(batch.id, event.target.value)} className="mt-3 w-full accent-[#16B8E8]" aria-label={`${batch.course} syllabus completion`} /><div className="mt-2 flex justify-between text-[10px] font-semibold text-slate-400"><span>0%</span><span>100%</span></div></div>
                  <p className="mt-3 text-xs font-bold text-slate-600">Course fee: Rs. {getCourseFee(batch.course, courses).toLocaleString()}</p>
                  <div className="mt-auto grid gap-2 pt-4 sm:grid-cols-2"><button type="button" onClick={() => viewBatchStudents(batch)} className={secondaryButton}>View Batch Students</button><button type="button" onClick={() => takeAttendance(batch)} className={standardButton}>Take Attendance</button></div>
                </article>;
              })}
            </div> : <EmptyState title="No batches match your search" message="Clear the search to see all academy batches." />}
          </section>
        )}

        {activeTab === "attendance" && (
          <section key="attendance" className="no-print teacher-enter">
            <PanelHeading eyebrow="Daily class register" title="Attendance Register" description="Attendance is stored by class date and batch and syncs across tabs." />
            <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto] xl:items-end">
              <label className="block text-xs font-bold text-slate-600">Course<select value={attendanceCourse} onChange={(event) => { setAttendanceNotice(""); setAttendanceCourse(event.target.value); setAttendanceBatchId(""); }} className={`${INPUT_CLASS} mt-1.5`}><option value="All">All assigned courses</option>{assignedCourseOptions.map((course) => <option key={course} value={course}>{course}</option>)}</select></label>
              <label className="block text-xs font-bold text-slate-600">Batch<select value={selectedAttendanceBatch?.id || ""} onChange={(event) => { setAttendanceNotice(""); setAttendanceBatchId(event.target.value); }} className={`${INPUT_CLASS} mt-1.5`}><option value="">Select a batch</option>{activeAttendanceBatches.map((batch) => <option key={batch.id} value={batch.id}>{batch.id} · {batch.course}</option>)}</select></label>
              <label className="block text-xs font-bold text-slate-600">Attendance date<input type="date" value={attendanceDate} onChange={(event) => { setAttendanceNotice(""); setAttendanceDate(event.target.value); }} className={`${INPUT_CLASS} mt-1.5`} /></label>
              <div className="flex gap-2"><button type="button" onClick={markAllPresent} disabled={!attendanceStudents.length} className={`${standardButton} flex-1 disabled:cursor-not-allowed disabled:opacity-50`}>Mark All Present</button><button type="button" onClick={resetAttendance} disabled={!selectedAttendanceKey} className={`${secondaryButton} flex-1 disabled:cursor-not-allowed disabled:opacity-50`}>Reset</button></div>
            </div>
            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {[...ATTENDANCE_STATUSES.map((status) => ({ label: status, value: attendanceCounts[status] || 0 })), { label: "Attendance %", value: `${attendanceRate}%` }].map((item) => <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-bold text-slate-500">{item.label}</p><p className="mt-2 text-2xl font-black text-[#082B59]">{item.value}</p></div>)}
            </div>
            {attendanceNotice && <p role="status" aria-live="polite" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{attendanceNotice}</p>}
            {!students.length ? <EmptyState title="No enrolled students yet" message="Students approved from Admin Admissions will appear here automatically." action={<button type="button" onClick={refreshSharedData} className={secondaryButton}>Refresh student roster</button>} /> : !selectedAttendanceBatch ? <EmptyState title="No batch selected" message="Ask administration to create a batch, or refresh to check for a new schedule." action={<button type="button" onClick={refreshSharedData} className={secondaryButton}>Refresh batches</button>} /> : !attendanceStudents.length ? <EmptyState title="No enrolled students in this batch" message="Approved students assigned to this course or batch will appear here automatically." action={<button type="button" onClick={refreshSharedData} className={secondaryButton}>Refresh student roster</button>} /> : <div className="space-y-3">
              {attendanceStudents.map((student) => {
                const record = selectedAttendanceRecords[student.id] || {};
                return <article key={student.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center"><div className="flex min-w-0 items-center gap-3"><PersonAvatar photo={student.photoDataUrl} gender={student.gender} avatarStyle={student.avatarStyle} name={student.name} className="h-12 w-12" /><div className="min-w-0"><p className="break-words font-black text-[#082B59]">{student.name}</p><p className="mt-1 break-words text-xs text-slate-500">{student.id} · {student.course} · {student.batch}</p></div></div><div className="flex flex-wrap gap-2">{ATTENDANCE_STATUSES.map((status) => <button key={status} type="button" onClick={() => setAttendanceForStudent(student.id, status)} aria-pressed={record.status === status} className={`min-h-11 rounded-xl px-3 text-xs font-bold transition ${record.status === status ? status === "Present" ? "bg-emerald-600 text-white" : status === "Absent" ? "bg-rose-600 text-white" : status === "Late" ? "bg-amber-500 text-white" : "bg-sky-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{status}</button>)}</div></div><label className="mt-3 block text-xs font-bold text-slate-500">Short remark<input value={record.remark || ""} onChange={(event) => setAttendanceRemark(student.id, event.target.value)} placeholder="Optional note" className={`${INPUT_CLASS} mt-1.5`} /></label></article>;
              })}
            </div>}
          </section>
        )}

        {activeTab === "students" && (
          <section key="students" className="no-print teacher-enter">
            <PanelHeading eyebrow="Learning outcomes" title="Students & Practical Performance" description="Only approved or explicitly enrolled student records are included." />
            <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
              <label className="block text-xs font-bold text-slate-600">Filter by course<select value={studentCourseFilter} onChange={(event) => setStudentCourseFilter(event.target.value)} className={`${INPUT_CLASS} mt-1.5`}><option value="All">All courses</option>{courses.map((course) => <option key={course.id} value={course.name}>{course.name}</option>)}</select></label>
              <label className="block text-xs font-bold text-slate-600">Filter by batch<select value={rosterBatchFilter} onChange={(event) => setRosterBatchFilter(event.target.value)} className={`${INPUT_CLASS} mt-1.5`}><option value="All">All batches</option>{batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.id} · {batch.course}</option>)}</select></label>
            </div>
            {visibleRoster.length ? <>
              <div className="hidden overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm lg:block"><div className="overflow-x-auto"><table className="w-full min-w-[980px] text-left"><thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500"><tr><th className="px-4 py-4">Student</th><th className="px-4 py-4">Guardian / Phone</th><th className="px-4 py-4">Course / Batch</th><th className="px-4 py-4">Attendance</th><th className="px-4 py-4">Practical Evaluation</th><th className="px-4 py-4 text-right">Profile</th></tr></thead><tbody className="divide-y divide-slate-100">{visibleRoster.map((student) => { const history = Object.values(attendanceRecords).map((records) => records?.[student.id]).filter(Boolean); const present = history.filter((record) => record.status === "Present").length; const marked = history.filter((record) => ATTENDANCE_STATUSES.includes(record.status)).length; const rate = marked ? Math.round((present / marked) * 100) : 0; const evaluation = studentEvaluations[student.id] || { status: "Not Evaluated" }; return <tr key={student.id} className="transition hover:bg-slate-50"><td className="px-4 py-4"><div className="flex items-center gap-3"><PersonAvatar photo={student.photoDataUrl} gender={student.gender} avatarStyle={student.avatarStyle} name={student.name} className="h-11 w-11" /><div><p className="font-bold text-slate-800">{student.name}</p><p className="mt-1 text-xs text-slate-400">{student.id}</p></div></div></td><td className="px-4 py-4"><p className="text-sm">{student.father || "—"}</p><p className="mt-1 text-xs text-slate-500">{student.phone || "—"}</p></td><td className="px-4 py-4"><p className="text-sm font-semibold">{student.course}</p><p className="mt-1 text-xs text-slate-500">{student.batch}</p><p className="mt-1 text-[10px] font-bold text-[#082B59]">Rs. {getCourseFee(student.course, courses).toLocaleString()}</p></td><td className="px-4 py-4 text-sm font-bold text-[#082B59]">{rate}%</td><td className="px-4 py-4"><StatusPill value={evaluation.status} /></td><td className="px-4 py-4 text-right"><button type="button" onClick={() => openStudentProfile(student)} className={secondaryButton}>Inspect</button></td></tr>; })}</tbody></table></div></div>
              <div className="space-y-3 lg:hidden">{visibleRoster.map((student) => { const history = Object.values(attendanceRecords).map((records) => records?.[student.id]).filter(Boolean); const present = history.filter((record) => record.status === "Present").length; const marked = history.filter((record) => ATTENDANCE_STATUSES.includes(record.status)).length; const rate = marked ? Math.round((present / marked) * 100) : 0; const evaluation = studentEvaluations[student.id] || { status: "Not Evaluated" }; return <article key={student.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><PersonAvatar photo={student.photoDataUrl} gender={student.gender} avatarStyle={student.avatarStyle} name={student.name} className="h-12 w-12" /><div className="min-w-0"><h3 className="break-words font-black text-[#082B59]">{student.name}</h3><p className="mt-1 text-xs text-slate-500">{student.id}</p></div></div><StatusPill value={evaluation.status} /></div><div className="mt-3 grid grid-cols-2 gap-2"><InfoTile label="Guardian / Phone" value={`${student.father || "—"} · ${student.phone || "—"}`} /><InfoTile label="Course / Batch" value={`${student.course} · ${student.batch}`} /><InfoTile label="Attendance" value={`${rate}%`} /><InfoTile label="Course fee" value={`Rs. ${getCourseFee(student.course, courses).toLocaleString()}`} /></div><button type="button" onClick={() => openStudentProfile(student)} className={`${secondaryButton} mt-3 w-full`}>Student Profile & Evaluation</button></article>; })}</div>
            </> : <EmptyState title={students.length ? "No students match these filters" : "No enrolled students yet"} message={students.length ? "Adjust the course, batch, or search filter." : "Approved students from Admin Admissions will appear here automatically."} />}
          </section>
        )}

        {activeTab === "updates" && (
          <section key="updates" className="no-print teacher-enter space-y-6">
            <PanelHeading eyebrow="Faculty communication" title="Assignments & Notices" description="Post class tasks or announcements and share them immediately with the academy." />
            <form onSubmit={postAssignment} className="grid gap-4 rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2 xl:grid-cols-3">
              <label className="block text-xs font-bold text-slate-600">Title<input name="title" value={assignmentForm.title} onChange={updateAssignmentForm} required placeholder="e.g. Spreadsheet formulas lab" className={`${INPUT_CLASS} mt-1.5`} /></label>
              <label className="block text-xs font-bold text-slate-600">Target course / batch<select name="target" value={assignmentForm.target} onChange={updateAssignmentForm} className={`${INPUT_CLASS} mt-1.5`}><option value="All academy">All academy</option><optgroup label="Courses">{courses.map((course) => <option key={`course-${course.id}`} value={`course:${course.name}`}>{course.name}</option>)}</optgroup><optgroup label="Batches">{batches.map((batch) => <option key={`batch-${batch.id}`} value={`batch:${batch.id}`}>{batch.id} · {batch.course}</option>)}</optgroup></select></label>
              <label className="block text-xs font-bold text-slate-600">Due date (optional)<input type="date" name="dueDate" value={assignmentForm.dueDate} onChange={updateAssignmentForm} className={`${INPUT_CLASS} mt-1.5`} /></label>
              <label className="block text-xs font-bold text-slate-600">Priority / Type<select name="type" value={assignmentForm.type} onChange={updateAssignmentForm} className={`${INPUT_CLASS} mt-1.5`}>{ASSIGNMENT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
              <label className="block text-xs font-bold text-slate-600 md:col-span-2">Description<textarea name="description" value={assignmentForm.description} onChange={updateAssignmentForm} required rows={3} placeholder="Instructions, materials, or class update" className={`${INPUT_CLASS} mt-1.5 resize-y`} /></label>
              <div className="flex items-end"><button type="submit" className={`${standardButton} w-full`}>Publish Update</button></div>
            </form>

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><h3 className="text-lg font-black text-[#082B59]">Academy Feed</h3><label className="flex min-h-11 items-center gap-2 text-xs font-bold text-slate-600"><input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} className="h-4 w-4 accent-[#082B59]" />Show archived updates</label></div>
            {visibleUpdates.length ? <div className="grid gap-4 xl:grid-cols-2">{visibleUpdates.map((item) => <article key={item.id} className={`rounded-[22px] border bg-white p-5 shadow-sm ${item.archived ? "border-slate-200 opacity-70" : "border-slate-200 transition hover:-translate-y-0.5 hover:shadow-md"}`}><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><StatusPill value={item.type} /><h3 className="mt-3 break-words text-lg font-black text-[#082B59]">{item.title}</h3></div>{item.source === "assignment" ? <div className="flex flex-wrap gap-2"><button type="button" onClick={() => toggleAssignmentArchive(item.id)} className={secondaryButton}>{item.archived ? "Restore" : "Archive"}</button><button type="button" onClick={() => setPendingDelete(item)} className="min-h-11 rounded-xl border border-rose-200 px-4 text-xs font-bold text-rose-700 transition hover:bg-rose-50">Delete</button></div> : item.sourceId && item.author !== "Academy Administration" ? <button type="button" onClick={() => setPendingDelete(item)} className="min-h-11 rounded-xl border border-rose-200 px-4 text-xs font-bold text-rose-700 transition hover:bg-rose-50">Delete</button> : null}</div><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{item.description}</p><div className="mt-4 grid gap-2 text-xs sm:grid-cols-3"><InfoTile label="Target" value={item.targetName} /><InfoTile label="Posted by" value={item.author} /><InfoTile label={item.dueDate ? "Due date" : "Posted"} value={item.dueDate ? formatDate(item.dueDate) : formatDate(item.date)} /></div></article>)}</div> : <EmptyState title="No assignments or notices" message="Post a class task or announcement above. Academy administration notices will appear here too." />}
          </section>
        )}

        <PortalDashboardFooter portalLabel="Faculty Control Center" />
        <RoleAssistant role="teacher" className="!z-40" context={{ teacher: { name: teacherName, email: teacherEmail, phone: teacherRecord?.phone || "", designation }, courses: assignedCourseOptions.map((name) => ({ name, fee: getCourseFee(name, courses) })), sessions: assignedBatches.map((batch) => ({ id: batch.id, name: batch.sessionName || batch.id, course: batch.course, days: batch.days, time: batch.time })), studentCount: facultyStudents.length, activeUpdates: assistantUpdates }} />

        <section aria-hidden="true" className="teacher-print-area pointer-events-none absolute left-[-10000px] top-0 w-full bg-white p-6 text-slate-900">
          <header className="border-b-2 border-[#F5B91B] pb-4"><h1 className="text-2xl font-black">Oxford Computer Center & Oxford Academy Nushki</h1><p className="mt-1">Faculty Summary · {todayLabel}</p><p className="mt-1">رب زدني علماً · Learn • Grow • Excel</p></header>
          <h2 className="mt-5 text-xl font-bold">{teacherName} · {designation}</h2><p className="mt-1">{teacherEmail}</p>
          <h3 className="mt-5 font-bold">Teaching Schedule & Syllabus</h3>
          <div className="mt-2 space-y-2">{scheduleBatches.map((batch) => <p key={batch.id}>{batch.id} · {batch.course} · {batch.days} · {batch.time} · {batch.room} · Syllabus {Number(syllabusProgress[batch.id] || 0)}% · Fee Rs. {getCourseFee(batch.course, courses).toLocaleString()}</p>)}</div>
          <h3 className="mt-5 font-bold">Today's Attendance</h3><p>{todayPresentCount} present of {todayMarkedCount} marked · {todayAttendanceRate}%</p>
          <h3 className="mt-5 font-bold">Active Notices & Assignments</h3><div className="mt-2 space-y-2">{allUpdates.filter((item) => !item.archived).map((item) => <p key={item.id}>{item.type}: {item.title} · {item.targetName} · {item.description}</p>)}{!allUpdates.some((item) => !item.archived) && <p>No active notices or assignments.</p>}</div>
        </section>
      </main>

      {profileModalOpen && <Modal title="Edit Faculty Profile" onClose={() => setProfileModalOpen(false)}>
        <form onSubmit={saveTeacherProfile} className="space-y-4">
          {photoMessage && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">{photoMessage}</p>}
          {photoError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">{photoError}</p>}
          <label className="block text-xs font-bold text-slate-600">Full name<input required value={teacherProfileForm.name} onChange={(event) => setTeacherProfileForm((current) => ({ ...current, name: event.target.value }))} className={`${INPUT_CLASS} mt-1.5`} /></label>
          <label className="block text-xs font-bold text-slate-600">Phone / contact<input required type="tel" value={teacherProfileForm.phone} onChange={(event) => setTeacherProfileForm((current) => ({ ...current, phone: event.target.value }))} className={`${INPUT_CLASS} mt-1.5`} /></label>
          <label className="block text-xs font-bold text-slate-600">Email<input type="email" readOnly value={teacherEmail} className={`${INPUT_CLASS} mt-1.5 bg-slate-100`} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold text-slate-600">Gender<select value={teacherProfileForm.gender} onChange={(event) => setTeacherProfileForm((current) => ({ ...current, gender: event.target.value }))} className={`${INPUT_CLASS} mt-1.5`}><option value="">Not specified</option><option value="Male">Male</option><option value="Female">Female</option></select></label>
            <label className="block text-xs font-bold text-slate-600">Designation<input value={teacherProfileForm.role} onChange={(event) => setTeacherProfileForm((current) => ({ ...current, role: event.target.value }))} className={`${INPUT_CLASS} mt-1.5`} /></label>
          </div>
          <label className="block text-xs font-bold text-slate-600">Qualification / notes<input value={teacherProfileForm.qualification} onChange={(event) => setTeacherProfileForm((current) => ({ ...current, qualification: event.target.value }))} className={`${INPUT_CLASS} mt-1.5`} /></label>
          <div><p className="mb-1.5 text-xs font-bold text-slate-600">Profile picture</p><ProfilePhotoPicker name={teacherProfileForm.name || teacherName} gender={teacherProfileForm.gender} avatarStyle={teacherProfileForm.avatarStyle} photo={teacherProfileForm.photoDataUrl} onAvatar={(avatarStyle) => { void chooseTeacherAvatar(avatarStyle); }} onGallery={changeTeacherGalleryPhoto} error={photoError} /></div>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setProfileModalOpen(false)} disabled={isSavingProfile} className={secondaryButton}>Cancel</button><button type="submit" disabled={isSavingProfile} className={`${standardButton} disabled:cursor-wait disabled:opacity-60`}>{isSavingProfile ? "Saving…" : "Save Profile"}</button></div>
        </form>
      </Modal>}

      {selectedStudent && (
        <Modal title="Student Academic Profile & Evaluation" onClose={() => setSelectedStudent(null)}>
          <div className="mb-5 rounded-2xl bg-[#082B59] p-4 text-white sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><PersonAvatar photo={selectedStudent.photoDataUrl} gender={selectedStudent.gender} avatarStyle={selectedStudent.avatarStyle} name={selectedStudent.name} className="h-14 w-14" /><div className="min-w-0"><p className="text-xs font-bold text-blue-200">{selectedStudent.id}</p><h3 className="mt-1 break-words text-xl font-black">{selectedStudent.name}</h3><p className="mt-1 text-sm text-blue-100">{selectedStudent.course} · {selectedStudent.batch}</p></div></div><StatusPill value={selectedEvaluation?.status || "Not Evaluated"} /></div></div>
          <div className="grid gap-3 sm:grid-cols-2"><InfoTile label="Father / Guardian" value={selectedStudent.father} /><InfoTile label="Phone" value={selectedStudent.phone} /><InfoTile label="Qualification" value={selectedStudent.qualification} /><InfoTile label="Enrollment date" value={formatDate(selectedStudent.enrollmentDate || selectedStudent.admissionDate)} /><InfoTile label="Standard course fee" value={`Rs. ${getCourseFee(selectedStudent.course, courses).toLocaleString()}`} /><InfoTile label="Attendance history" value={`${selectedStudentPresent} present of ${selectedStudentAttendance.length} marked · ${selectedStudentAttendanceRate}%`} /></div>
          <form onSubmit={saveStudentEvaluation} className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="font-black text-[#082B59]">Practical Lab Evaluation</h3>
            <div className="grid gap-3 sm:grid-cols-2"><label className="block text-xs font-bold text-slate-600">Practical score (0–100)<input type="number" min="0" max="100" value={evaluationForm.score} onChange={(event) => setEvaluationForm((current) => ({ ...current, score: event.target.value }))} className={`${INPUT_CLASS} mt-1.5`} placeholder="Not scored" /></label><label className="block text-xs font-bold text-slate-600">Evaluation status<select value={evaluationForm.status} onChange={(event) => setEvaluationForm((current) => ({ ...current, status: event.target.value }))} className={`${INPUT_CLASS} mt-1.5`}>{EVALUATION_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label></div>
            <label className="block text-xs font-bold text-slate-600">Instructor feedback<textarea rows={4} value={evaluationForm.feedback} onChange={(event) => setEvaluationForm((current) => ({ ...current, feedback: event.target.value }))} className={`${INPUT_CLASS} mt-1.5 resize-y`} placeholder="Practical strengths, next steps, or feedback" /></label>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setSelectedStudent(null)} className="min-h-11 rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-600">Cancel</button><button type="submit" className={standardButton}>Save Evaluation</button></div>
          </form>
        </Modal>
      )}

      {pendingDelete && (
        <Modal title="Delete this update?" onClose={() => setPendingDelete(null)}>
          <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4">
            <p className="font-bold text-slate-800">Delete “{pendingDelete.title}” permanently?</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">This removes the {pendingDelete.source === "assignment" ? "assignment" : "faculty notice"} from the shared academy feed and saves the removal across tabs.</p>
          </div>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setPendingDelete(null)} className="min-h-11 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50">Keep Update</button>
            <button type="button" onClick={confirmDeleteUpdate} className="min-h-11 rounded-xl bg-rose-600 px-4 py-3 text-sm font-black text-white transition hover:bg-rose-700">Delete Update</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
