
import React, { useMemo, useState } from "react";
import academyLogo from "../assets/oxford-logo.png";

const NAVY = "#082B59";
const GOLD = "#F5B91B";
const CYAN = "#16B8E8";

const initialStudents = [
  {
    id: "STU-001",
    name: "Ahmed Baloch",
    father: "Muhammad Baloch",
    dob: "2007-04-12",
    qualification: "Matric",
    phone: "03001234567",
    course: "Basic Computer",
    batch: "BC-01",
    fee: 3000,
    feeStatus: "Due",
    dueDate: "2026-12-15",
    history: [],
  },
  {
    id: "STU-002",
    name: "Fatima Khan",
    father: "Abdul Khan",
    dob: "2006-08-20",
    qualification: "Intermediate",
    phone: "03011234567",
    course: "Graphic Designing",
    batch: "GD-01",
    fee: 4500,
    feeStatus: "Paid",
    dueDate: "2026-12-10",
    history: [
      {
        id: "OXF-REC-20261201-001",
        amount: 4500,
        date: "2026-12-01",
      },
    ],
  },
  {
    id: "STU-003",
    name: "Bilal Ahmed",
    father: "Naseer Ahmed",
    dob: "2005-02-11",
    qualification: "Matric",
    phone: "03021234567",
    course: "Video Editing",
    batch: "VE-01",
    fee: 5000,
    feeStatus: "Due",
    dueDate: "2026-12-08",
    history: [],
  },
  {
    id: "STU-004",
    name: "Ayesha Noor",
    father: "Khalid Noor",
    dob: "2007-09-04",
    qualification: "Intermediate",
    phone: "03031234567",
    course: "Web Development",
    batch: "WD-01",
    fee: 6000,
    feeStatus: "Paid",
    dueDate: "2026-12-12",
    history: [],
  },
];

const initialAdmissions = [
  {
    id: "ADM-001",
    name: "Hassan Ali",
    father: "Ali Muhammad",
    phone: "03001230000",
    course: "Web Development",
    batch: "WD-01",
    date: "2026-12-09",
    qualification: "Intermediate",
    status: "New",
  },
  {
    id: "ADM-002",
    name: "Maryam Bibi",
    father: "Abdul Rehman",
    phone: "03011230000",
    course: "Graphic Designing",
    batch: "GD-01",
    date: "2026-12-08",
    qualification: "Matric",
    status: "Under Review",
  },
  {
    id: "ADM-003",
    name: "Usman Khan",
    father: "Akbar Khan",
    phone: "03021230000",
    course: "Basic Computer",
    batch: "BC-01",
    date: "2026-12-07",
    qualification: "Matric",
    status: "Approved",
  },
  {
    id: "ADM-004",
    name: "Sana Baloch",
    father: "Rahim Baloch",
    phone: "03031230000",
    course: "Video Editing",
    batch: "VE-01",
    date: "2026-12-06",
    qualification: "Intermediate",
    status: "Waitlisted",
  },
];

const initialBatches = [
  {
    id: "BC-01",
    course: "Basic Computer",
    room: "Computer Lab 1",
    days: "Mon, Wed, Fri",
    time: "09:00 AM – 10:30 AM",
    capacity: 25,
    enrolled: 18,
  },
  {
    id: "GD-01",
    course: "Graphic Designing",
    room: "Design Lab",
    days: "Mon, Tue, Thu",
    time: "11:00 AM – 12:30 PM",
    capacity: 20,
    enrolled: 14,
  },
  {
    id: "VE-01",
    course: "Video Editing",
    room: "Media Lab",
    days: "Tue, Thu, Sat",
    time: "02:00 PM – 03:30 PM",
    capacity: 20,
    enrolled: 12,
  },
  {
    id: "WD-01",
    course: "Web Development",
    room: "Computer Lab 2",
    days: "Mon, Wed, Sat",
    time: "03:30 PM – 05:00 PM",
    capacity: 20,
    enrolled: 15,
  },
];

const initialTeachers = [
  {
    id: "T-001",
    name: "Muhammad Asif",
    courses: ["Basic Computer", "Web Development"],
    days: "Mon, Wed, Sat",
    time: "09:00 AM – 05:00 PM",
  },
  {
    id: "T-002",
    name: "Sana Ahmed",
    courses: ["Graphic Designing"],
    days: "Mon, Tue, Thu",
    time: "11:00 AM – 02:00 PM",
  },
  {
    id: "T-003",
    name: "Bilal Shah",
    courses: ["Video Editing"],
    days: "Tue, Thu, Sat",
    time: "02:00 PM – 05:00 PM",
  },
];

const initialCourses = [
  {
    id: "C-01",
    name: "Basic Computer",
    duration: "3 Months",
    fee: 3000,
    seats: 25,
    enrolled: 18,
    available: true,
  },
  {
    id: "C-02",
    name: "Graphic Designing",
    duration: "4 Months",
    fee: 4500,
    seats: 20,
    enrolled: 14,
    available: true,
  },
  {
    id: "C-03",
    name: "Video Editing",
    duration: "3 Months",
    fee: 5000,
    seats: 20,
    enrolled: 12,
    available: true,
  },
  {
    id: "C-04",
    name: "Web Development",
    duration: "6 Months",
    fee: 6000,
    seats: 20,
    enrolled: 15,
    available: true,
  },
];

const initialAttendance = [
  { id: "STU-001", name: "Ahmed Baloch", batch: "BC-01", status: "Present" },
  { id: "STU-002", name: "Fatima Khan", batch: "GD-01", status: "Present" },
  { id: "STU-003", name: "Bilal Ahmed", batch: "VE-01", status: "Absent" },
  { id: "STU-004", name: "Ayesha Noor", batch: "WD-01", status: "Late" },
];

const tabs = [
  { id: "overview", label: "Overview", icon: "▦" },
  { id: "students", label: "Students & Fees", icon: "♙" },
  { id: "batches", label: "Batches & Attendance", icon: "▤" },
  { id: "courses", label: "Courses & Notices", icon: "▣" },
];

const statusStyles = {
  New: "bg-blue-50 text-blue-700 border-blue-100",
  "Under Review": "bg-amber-50 text-amber-700 border-amber-100",
  Approved: "bg-emerald-50 text-emerald-700 border-emerald-100",
  Waitlisted: "bg-purple-50 text-purple-700 border-purple-100",
  Rejected: "bg-rose-50 text-rose-700 border-rose-100",
  Paid: "bg-emerald-50 text-emerald-700 border-emerald-100",
  Due: "bg-rose-50 text-rose-700 border-rose-100",
  Present: "bg-emerald-50 text-emerald-700 border-emerald-100",
  Absent: "bg-rose-50 text-rose-700 border-rose-100",
  Late: "bg-amber-50 text-amber-700 border-amber-100",
  Excused: "bg-sky-50 text-sky-700 border-sky-100",
};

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
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#061a35]/65 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-[modalIn_.25s_ease-out] max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px] ${
          wide ? "max-w-2xl" : "max-w-lg"
        }`}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white/95 px-6 py-5 backdrop-blur">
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
          {icon}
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
      <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white text-xl text-slate-400 shadow-sm">
        ◇
      </div>
      <p className="font-bold text-slate-700">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{message}</p>
    </div>
  );
}

export default function AdminDashboard({
  onSignOut,
  isSigningOut = false,
  signOutError = "",
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [students, setStudents] = useState(initialStudents);
  const [admissions, setAdmissions] = useState(initialAdmissions);
  const [batches, setBatches] = useState(initialBatches);
  const [teachers, setTeachers] = useState(initialTeachers);
  const [courses, setCourses] = useState(initialCourses);
  const [attendance, setAttendance] = useState(initialAttendance);
  const [notices, setNotices] = useState([
    {
      id: 1,
      title: "Admissions Open",
      message: "Admissions are open for new computer courses.",
      date: "2026-12-10",
    },
    {
      id: 2,
      title: "Class Schedule",
      message: "Please check your batch timetable for updated class timings.",
      date: "2026-12-08",
    },
  ]);

  const [globalSearch, setGlobalSearch] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [feeFilter, setFeeFilter] = useState("All");
  const [attendanceDate, setAttendanceDate] = useState("2026-12-10");
  const [attendanceBatch, setAttendanceBatch] = useState("All");
  const [batchView, setBatchView] = useState("Batches");

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedAdmission, setSelectedAdmission] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [modal, setModal] = useState(null);
  const [noticeForm, setNoticeForm] = useState({ title: "", message: "" });
  const [studentForm, setStudentForm] = useState({
    name: "",
    father: "",
    phone: "",
    course: "Basic Computer",
    batch: "BC-01",
    qualification: "Matric",
    fee: "3000",
  });
  const [teacherForm, setTeacherForm] = useState({
    name: "",
    course: "Basic Computer",
    days: "Mon, Wed, Fri",
    time: "09:00 AM – 12:00 PM",
  });
  const [batchForm, setBatchForm] = useState({
    id: "",
    course: "Basic Computer",
    room: "Computer Lab 1",
    days: "Mon, Wed, Fri",
    time: "09:00 AM – 10:30 AM",
    capacity: "20",
  });

  const today = new Date().toISOString().slice(0, 10);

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

      const matchesGlobal =
        !globalSearch ||
        `${student.name} ${student.course} ${student.id}`
          .toLowerCase()
          .includes(globalSearch.toLowerCase());

      return matchesSearch && matchesFee && matchesGlobal;
    });
  }, [students, studentSearch, feeFilter, globalSearch]);

  const dueStudents = students.filter((s) => s.feeStatus === "Due");
  const newAdmissions = admissions.filter((a) => a.status === "New").length;

  const filteredAttendance = attendance.filter(
    (item) => attendanceBatch === "All" || item.batch === attendanceBatch
  );

  const attendanceCounts = ["Present", "Absent", "Late", "Excused"].map(
    (status) => ({
      status,
      count: filteredAttendance.filter((item) => item.status === status).length,
    })
  );

  const globalResults = useMemo(() => {
    if (!globalSearch.trim()) return [];
    const term = globalSearch.toLowerCase();
    return [
      ...students
        .filter((s) => `${s.name} ${s.id} ${s.course}`.toLowerCase().includes(term))
        .map((s) => ({ type: "Student", label: s.name, id: s.id })),
      ...admissions
        .filter((a) => `${a.name} ${a.id} ${a.course}`.toLowerCase().includes(term))
        .map((a) => ({ type: "Admission", label: a.name, id: a.id })),
    ].slice(0, 5);
  }, [globalSearch, students, admissions]);

  function updateAdmissionStatus(id, status) {
    setAdmissions((current) =>
      current.map((item) => (item.id === id ? { ...item, status } : item))
    );
    setSelectedAdmission((current) =>
      current?.id === id ? { ...current, status } : current
    );
  }

  function markPaid(student) {
    if (!student) return;

    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    const receiptId = `OXF-${now.getFullYear()}${String(
      now.getMonth() + 1
    ).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${Math.random()
      .toString(36)
      .slice(2, 7)
      .toUpperCase()}`;

    const payment = {
      id: receiptId,
      amount: Number(student.fee),
      date,
      timestamp: now.toLocaleString(),
    };

    const updatedStudent = {
      ...student,
      feeStatus: "Paid",
      history: [...(student.history || []), payment],
    };

    setStudents((current) =>
      current.map((s) => (s.id === student.id ? updatedStudent : s))
    );
    setSelectedStudent(updatedStudent);
    setReceipt({ ...payment, student: updatedStudent });
    setModal("receipt");
  }

  function addStudent(e) {
    e.preventDefault();
    if (!studentForm.name.trim() || !studentForm.phone.trim()) return;

    const newStudent = {
      ...studentForm,
      id: `STU-${String(students.length + 1).padStart(3, "0")}`,
      dob: "",
      fee: Number(studentForm.fee),
      feeStatus: "Due",
      dueDate: today,
      history: [],
    };

    setStudents((current) => [newStudent, ...current]);
    setStudentForm({
      name: "",
      father: "",
      phone: "",
      course: "Basic Computer",
      batch: "BC-01",
      qualification: "Matric",
      fee: "3000",
    });
    setModal(null);
    setActiveTab("students");
  }

  function addTeacher(e) {
    e.preventDefault();
    if (!teacherForm.name.trim()) return;

    setTeachers((current) => [
      ...current,
      {
        ...teacherForm,
        id: `T-${String(current.length + 1).padStart(3, "0")}`,
        courses: [teacherForm.course],
      },
    ]);
    setTeacherForm({
      name: "",
      course: "Basic Computer",
      days: "Mon, Wed, Fri",
      time: "09:00 AM – 12:00 PM",
    });
    setModal(null);
    setBatchView("Teachers");
    setActiveTab("batches");
  }

  function addBatch(e) {
    e.preventDefault();
    if (!batchForm.id.trim()) return;

    setBatches((current) => [
      ...current,
      {
        ...batchForm,
        capacity: Number(batchForm.capacity),
        enrolled: 0,
      },
    ]);
    setBatchForm({
      id: "",
      course: "Basic Computer",
      room: "Computer Lab 1",
      days: "Mon, Wed, Fri",
      time: "09:00 AM – 10:30 AM",
      capacity: "20",
    });
    setModal(null);
  }

  function addNotice(e) {
    e.preventDefault();
    if (!noticeForm.title.trim() || !noticeForm.message.trim()) return;

    setNotices((current) => [
      {
        id: Date.now(),
        ...noticeForm,
        date: today,
      },
      ...current,
    ]);
    setNoticeForm({ title: "", message: "" });
  }

  function changeAttendance(id, status) {
    setAttendance((current) =>
      current.map((item) => (item.id === id ? { ...item, status } : item))
    );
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
    window.print();
  }

  const totalDue = dueStudents.reduce((sum, student) => sum + Number(student.fee), 0);

  return (
    <div className="min-h-screen bg-[#f3f6fb] text-slate-800">
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes modalIn {
          from { opacity: 0; transform: translateY(16px) scale(.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .admin-enter { animation: fadeUp .4s cubic-bezier(.2,.8,.2,1) both; }
        .admin-scroll::-webkit-scrollbar { height: 5px; width: 5px; }
        .admin-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        @media print {
          body * { visibility: hidden !important; }
          .print-area, .print-area * { visibility: visible !important; }
          .print-area { position: absolute; inset: 0; width: 100%; padding: 24px; }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#082B59]/95 text-white shadow-lg backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white p-1.5">
              <img
                src={academyLogo}
                alt="Oxford Academy logo"
                className="h-full w-full object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-black tracking-wide sm:text-base">
                Admin Control Center
              </p>
              <p className="hidden text-[10px] font-medium tracking-wide text-blue-200 sm:block">
                OXFORD COMPUTER CENTER & ACADEMY · NUSHKI
              </p>
            </div>
          </div>

          <div className="hidden max-w-sm flex-1 lg:block">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-200">
                ⌕
              </span>
              <input
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search students, admissions..."
                className="w-full rounded-xl border border-white/15 bg-white/10 py-2.5 pl-9 pr-4 text-sm text-white outline-none placeholder:text-blue-200/70 focus:border-cyan-300 focus:bg-white/15"
              />
              {globalSearch && (
                <div className="absolute left-0 right-0 top-full mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-800 shadow-xl">
                  {globalResults.length ? (
                    globalResults.map((result) => (
                      <button
                        key={`${result.type}-${result.id}`}
                        onClick={() => {
                          setGlobalSearch("");
                          if (result.type === "Student") {
                            setActiveTab("students");
                            setStudentSearch(result.label);
                          } else {
                            setActiveTab("overview");
                            const found = admissions.find((a) => a.id === result.id);
                            setSelectedAdmission(found);
                          }
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50"
                      >
                        <span className="font-bold">{result.label}</span>
                        <span className="text-xs text-slate-400">{result.type}</span>
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-3 text-sm text-slate-500">No matches found.</p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-200 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Admin Active
            </span>
            <button
              type="button"
              onClick={() => window.location.assign("/home")}
              className="rounded-xl border border-white/15 px-3 py-2 text-xs font-bold transition hover:bg-white/10 sm:text-sm"
            >
              Home
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="rounded-xl bg-[#F5B91B] px-3 py-2 text-xs font-black text-[#082B59] transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-70 sm:text-sm"
            >
              {isSigningOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>

        <div className="admin-scroll flex gap-2 overflow-x-auto px-4 pb-3 sm:px-6 lg:mx-auto lg:max-w-[1600px] lg:px-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition duration-300 sm:text-sm ${
                activeTab === tab.id
                  ? "bg-white text-[#082B59] shadow-lg"
                  : "bg-white/10 text-blue-100 hover:bg-white/20"
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      </header>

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
          <div>
            <p className="mb-2 text-xs font-black uppercase tracking-[.22em] text-cyan-600">
              Oxford Academy · Est. 2015
            </p>
            <h1 className="text-3xl font-black tracking-tight text-[#082B59] sm:text-4xl">
              Welcome, Administrator.
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Manage students, admissions, fees, attendance and academy operations.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setModal("addStudent")}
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
              ↗ Print Report
            </button>
          </div>
        </div>

        {/* KPI cards */}
        <section className="admin-enter mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Total Students"
            value={students.length}
            subtitle="Registered student records"
            icon="♙"
            tone="navy"
            onClick={() => setActiveTab("students")}
          />
          <KpiCard
            title="Active Batches"
            value={batches.length}
            subtitle="Currently listed batches"
            icon="▤"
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
            icon="₨"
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
            icon="✦"
            tone="light"
            onClick={() => setActiveTab("overview")}
          />
        </section>

        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <div key="overview" className="admin-enter space-y-6">
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
              <section className="rounded-[24px] border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6">
                <SectionHeading
                  eyebrow="Admissions desk"
                  title="Recent Admissions"
                  description="Review new applications and update their status."
                />
                <div className="space-y-3">
                  {admissions.slice(0, 5).map((admission) => (
                    <div
                      key={admission.id}
                      className="flex flex-col gap-3 rounded-2xl border border-slate-100 p-4 transition hover:border-cyan-200 hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#082B59] text-sm font-black text-white">
                          {admission.name.split(" ").map((x) => x[0]).join("").slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-800">
                            {admission.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {admission.course} · {admission.batch}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {admission.date} · {admission.id}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={admission.status} />
                        <button
                          onClick={() => {
                            setSelectedAdmission(admission);
                            setModal("admission");
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-cyan-300 hover:text-cyan-700"
                        >
                          View
                        </button>
                        <button
                          onClick={() => updateAdmissionStatus(admission.id, "Approved")}
                          className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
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
                  {!admissions.length && (
                    <EmptyState title="No admissions yet" message="New applications will appear here." />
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
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-2xl">✦</span>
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
                  ["Approved applications", admissions.filter((a) => a.status === "Approved").length, "✓"],
                  ["Applications in review", admissions.filter((a) => a.status === "Under Review").length, "◷"],
                  ["Paid student accounts", students.filter((s) => s.feeStatus === "Paid").length, "₨"],
                  ["Open course seats", courses.reduce((n, c) => n + Math.max(0, c.seats - c.enrolled), 0), "⌂"],
                ].map(([label, value, icon]) => (
                  <div key={label} className="rounded-2xl bg-slate-50 p-4">
                    <span className="text-xl text-cyan-600">{icon}</span>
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
                  onClick={() => setModal("addStudent")}
                  className="rounded-xl bg-[#082B59] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#103d76]"
                >
                  + Add Student
                </button>
              }
            />

            <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
              <input
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search by student, course, phone or ID..."
                className={`${inputClass} flex-1`}
              />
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
            <div className="hidden overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm md:block">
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
                          <p className="font-bold text-slate-800">{student.name}</p>
                          <p className="mt-1 text-xs text-slate-400">{student.id} · {student.phone}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold">{student.course}</p>
                          <p className="mt-1 text-xs text-slate-400">{student.batch}</p>
                        </td>
                        <td className="px-5 py-4 text-sm font-bold">Rs. {Number(student.fee).toLocaleString()}</td>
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
            <div className="space-y-3 md:hidden">
              {filteredStudents.map((student) => (
                <div key={student.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-black text-slate-800">{student.name}</p>
                      <p className="mt-1 text-xs text-slate-400">{student.id}</p>
                    </div>
                    <StatusBadge status={student.feeStatus} />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <InfoCell label="Course" value={student.course} />
                    <InfoCell label="Batch" value={student.batch} />
                    <InfoCell label="Monthly fee" value={`Rs. ${Number(student.fee).toLocaleString()}`} />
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
              {["Batches", "Attendance", "Teachers"].map((view) => (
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
                  description="Course schedules, rooms and available seats."
                  action={
                    <button
                      onClick={() => setModal("addBatch")}
                      className="rounded-xl bg-[#082B59] px-4 py-3 text-sm font-bold text-white"
                    >
                      + Create Batch
                    </button>
                  }
                />
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {batches.map((batch) => (
                    <div key={batch.id} className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-black uppercase tracking-wider text-cyan-600">{batch.id}</p>
                          <h3 className="mt-2 text-lg font-black text-[#082B59]">{batch.course}</h3>
                        </div>
                        <span className="rounded-xl bg-[#082B59]/5 px-3 py-2 text-lg">▤</span>
                      </div>
                      <div className="mt-5 space-y-3 text-sm">
                        <div className="flex justify-between gap-3"><span className="text-slate-400">Room / Lab</span><b>{batch.room}</b></div>
                        <div className="flex justify-between gap-3"><span className="text-slate-400">Days</span><b className="text-right">{batch.days}</b></div>
                        <div className="flex justify-between gap-3"><span className="text-slate-400">Time</span><b className="text-right">{batch.time}</b></div>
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
                    </div>
                  ))}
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
                        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#082B59] text-lg font-black text-white">
                          {teacher.name.split(" ").map((x) => x[0]).join("").slice(0, 2)}
                        </div>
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

        {/* COURSES & NOTICES */}
        {activeTab === "courses" && (
          <div key="courses" className="admin-enter space-y-8">
            <section>
              <SectionHeading
                eyebrow="Academic catalogue"
                title="Courses & Seat Availability"
                description="Manage the courses offered by Oxford Computer Center."
              />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {courses.map((course) => {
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
                      <p className="mt-2 text-xs text-slate-400">{course.duration} · Rs. {course.fee.toLocaleString()}</p>
                      <div className="mt-5 rounded-xl bg-slate-50 p-3">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-500">Seats remaining</span>
                          <b className="text-[#082B59]">{remaining}</b>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                          <div className="h-full rounded-full bg-cyan-500" style={{ width: `${Math.min(100, (course.enrolled / course.seats) * 100)}%` }} />
                        </div>
                        <p className="mt-2 text-[10px] text-slate-400">{course.enrolled} enrolled of {course.seats} seats</p>
                      </div>
                      <button
                        onClick={() => setCourses((current) => current.map((c) => c.id === course.id ? { ...c, available: !c.available } : c))}
                        className={`mt-4 w-full rounded-xl py-3 text-xs font-black transition ${
                          course.available
                            ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                            : "bg-emerald-600 text-white hover:bg-emerald-700"
                        }`}
                      >
                        {course.available ? "Close Admissions" : "Open Admissions"}
                      </button>
                    </div>
                  );
                })}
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
                {notices.map((notice) => (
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
                      onClick={() => setNotices((current) => current.filter((n) => n.id !== notice.id))}
                      className="self-start rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {!notices.length && (
                  <EmptyState title="No announcements" message="Publish a notice to display it here." />
                )}
              </div>
            </section>
          </div>
        )}

        <footer className="mt-10 border-t border-slate-200 py-6 text-center">
          <p className="text-xs font-bold text-slate-500">
            OXFORD COMPUTER CENTER & OXFORD ACADEMY · NUSHKI
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Established 2015 · Learn • Grow • Excel
          </p>
        </footer>
      </main>

      {/* STUDENT PROFILE MODAL */}
      {modal === "student" && selectedStudent && (
        <Modal
          title="Student Profile"
          subtitle={`${selectedStudent.id} · Student record`}
          onClose={() => setModal(null)}
          wide
        >
          <div className="mb-5 flex items-center gap-4 rounded-2xl bg-[#082B59] p-5 text-white">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/15 text-xl font-black">
              {selectedStudent.name.split(" ").map((x) => x[0]).join("").slice(0, 2)}
            </div>
            <div>
              <h3 className="text-xl font-black">{selectedStudent.name}</h3>
              <p className="mt-1 text-xs text-blue-200">{selectedStudent.course} · {selectedStudent.batch}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <InfoCell label="Father / Guardian" value={selectedStudent.father} />
            <InfoCell label="Date of birth" value={selectedStudent.dob} />
            <InfoCell label="Qualification" value={selectedStudent.qualification} />
            <InfoCell label="Phone" value={selectedStudent.phone} />
            <InfoCell label="Course" value={selectedStudent.course} />
            <InfoCell label="Batch" value={selectedStudent.batch} />
            <InfoCell label="Monthly fee" value={`Rs. ${Number(selectedStudent.fee).toLocaleString()}`} />
            <InfoCell label="Due date" value={selectedStudent.dueDate} />
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Fee status</p>
              <div className="mt-2"><StatusBadge status={selectedStudent.feeStatus} /></div>
            </div>
          </div>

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
                    <p className="font-black text-emerald-700">Rs. {payment.amount.toLocaleString()}</p>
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
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#082B59] font-black text-white">
              {selectedAdmission.name.slice(0, 1)}
            </div>
            <div>
              <p className="font-black text-slate-800">{selectedAdmission.name}</p>
              <p className="text-xs text-slate-500">{selectedAdmission.course}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InfoCell label="Father / Guardian" value={selectedAdmission.father} />
            <InfoCell label="Phone" value={selectedAdmission.phone} />
            <InfoCell label="Qualification" value={selectedAdmission.qualification} />
            <InfoCell label="Preferred batch" value={selectedAdmission.batch} />
            <InfoCell label="Application date" value={selectedAdmission.date} />
            <InfoCell label="Current status" value={selectedAdmission.status} />
          </div>
          <div className="mt-6">
            <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-400">Update application status</p>
            <div className="grid grid-cols-2 gap-2">
              {["Under Review", "Approved", "Waitlisted", "Rejected"].map((status) => (
                <button
                  key={status}
                  onClick={() => updateAdmissionStatus(selectedAdmission.id, status)}
                  className="rounded-xl border border-slate-200 px-3 py-3 text-xs font-bold transition hover:border-cyan-300 hover:bg-cyan-50"
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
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
              <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-xl bg-[#082B59] p-2">
                <img
                  src={academyLogo}
                  alt="Oxford Academy"
                  className="h-full w-full object-contain"
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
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
            <div className="grid grid-cols-2 gap-3">
              <Field label="Course">
                <select className={inputClass} value={studentForm.course} onChange={(e) => setStudentForm((v) => ({ ...v, course: e.target.value }))}>
                  {courses.map((c) => <option key={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Batch">
                <select className={inputClass} value={studentForm.batch} onChange={(e) => setStudentForm((v) => ({ ...v, batch: e.target.value }))}>
                  {batches.map((b) => <option key={b.id}>{b.id}</option>)}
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
              <Field label="Monthly fee (PKR)">
                <input type="number" min="0" className={inputClass} value={studentForm.fee} onChange={(e) => setStudentForm((v) => ({ ...v, fee: e.target.value }))} required />
              </Field>
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#082B59] py-3.5 text-sm font-black text-white hover:bg-[#103d76]">
              Create Student Record
            </button>
          </form>
        </Modal>
      )}

      {/* ADD TEACHER */}
      {modal === "addTeacher" && (
        <Modal title="Add Teacher" subtitle="Create a teacher directory entry." onClose={() => setModal(null)}>
          <form onSubmit={addTeacher} className="space-y-4">
            <Field label="Teacher name">
              <input className={inputClass} value={teacherForm.name} onChange={(e) => setTeacherForm((v) => ({ ...v, name: e.target.value }))} required placeholder="Enter teacher name" />
            </Field>
            <Field label="Assigned course">
              <select className={inputClass} value={teacherForm.course} onChange={(e) => setTeacherForm((v) => ({ ...v, course: e.target.value }))}>
                {courses.map((c) => <option key={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Teaching days">
              <input className={inputClass} value={teacherForm.days} onChange={(e) => setTeacherForm((v) => ({ ...v, days: e.target.value }))} />
            </Field>
            <Field label="Timetable">
              <input className={inputClass} value={teacherForm.time} onChange={(e) => setTeacherForm((v) => ({ ...v, time: e.target.value }))} />
            </Field>
            <button type="submit" className="w-full rounded-xl bg-[#082B59] py-3.5 text-sm font-black text-white">
              Add Teacher
            </button>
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
              <input className={inputClass} value={batchForm.room} onChange={(e) => setBatchForm((v) => ({ ...v, room: e.target.value }))} />
            </Field>
            <Field label="Class days">
              <input className={inputClass} value={batchForm.days} onChange={(e) => setBatchForm((v) => ({ ...v, days: e.target.value }))} />
            </Field>
            <Field label="Class time">
              <input className={inputClass} value={batchForm.time} onChange={(e) => setBatchForm((v) => ({ ...v, time: e.target.value }))} />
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
    </div>
  );
}
