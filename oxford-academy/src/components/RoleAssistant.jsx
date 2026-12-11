import { useEffect, useRef, useState } from "react";
import PortalIcon from "./PortalIcon";

function RobotMascot({ className = "" }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`assistant-robot ${className}`}>
      <path d="M32 5v6" stroke="var(--assistant-robot-stroke)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="5" r="3.5" fill="var(--assistant-robot-accent)" />
      <rect x="6" y="22" width="8" height="15" rx="4" fill="var(--assistant-robot-accent)" />
      <rect x="50" y="22" width="8" height="15" rx="4" fill="var(--assistant-robot-accent)" />
      <rect x="12" y="12" width="40" height="35" rx="13" fill="var(--assistant-robot-shell)" stroke="var(--assistant-robot-stroke)" strokeWidth="2.5" />
      <rect x="17" y="18" width="30" height="23" rx="9" fill="var(--assistant-robot-face)" />
      <ellipse cx="25" cy="29" rx="2.6" ry="3.3" fill="var(--assistant-robot-stroke)" />
      <ellipse cx="39" cy="29" rx="2.6" ry="3.3" fill="var(--assistant-robot-stroke)" />
      <circle cx="21" cy="35" r="2.1" fill="var(--assistant-robot-blush)" />
      <circle cx="43" cy="35" r="2.1" fill="var(--assistant-robot-blush)" />
      <path d="M27 36c1.2 1.5 2.8 2.2 5 2.2s3.8-.7 5-2.2" stroke="var(--assistant-robot-stroke)" strokeWidth="2" strokeLinecap="round" />
      <path d="M19 48c2.8-3 7-4.5 13-4.5S42.2 45 45 48v8H19v-8Z" fill="var(--assistant-robot-body)" stroke="var(--assistant-robot-stroke)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M23 56v3m18-3v3" stroke="var(--assistant-robot-stroke)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function startsInPeriod(time, period) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(String(time || "").trim());
  if (!match) return false;
  let hour = Number(match[1]);
  if (match[3]?.toUpperCase() === "PM" && hour < 12) hour += 12;
  if (match[3]?.toUpperCase() === "AM" && hour === 12) hour = 0;
  if (period === "morning") return hour >= 5 && hour < 12;
  if (period === "afternoon") return hour >= 12 && hour < 16;
  return hour >= 16 && hour < 24;
}

function answerQuestion(role, prompt, context) {
  const question = String(prompt || "").trim().toLowerCase();
  const normalizedRole = ({ administrator: "admin", faculty: "teacher", instructor: "teacher", learner: "student" })[String(role || "public").trim().toLowerCase()] || String(role || "public").trim().toLowerCase();
  const scopedRole = ["admin", "teacher", "student"].includes(normalizedRole) ? normalizedRole : "public";
  const courses = Array.isArray(context.courses) ? context.courses : [];
  const sessions = Array.isArray(context.sessions) ? context.sessions : [];
  const updates = Array.isArray(context.activeUpdates) ? context.activeUpdates : [];
  const greeting = /^(hello|hi|hey|help|start|what can you do)[?.! ]*$/.test(question);

  if (greeting) {
    return `I can answer from ${scopedRole === "public" ? "public course, session, and admission information" : `the information available in your ${scopedRole} portal`}. If a detail is not in that information, I’ll say so.`;
  }
  if (/\b(fee|fees|price|cost|tuition|payment)\b/.test(question) && scopedRole === "student") {
    if (context.student?.feeAmount == null) return "No fee amount is linked to your approved student record yet. Contact academy administration if you believe this is incorrect.";
    return `Your course fee is Rs. ${Number(context.student.feeAmount).toLocaleString()}. Payment status: ${context.feeStatus || "not available in your record"}.`;
  }
  if (/\b(course|courses|program|programs|fee|fees|price|cost|seat|seats)\b/.test(question)) {
    if (!courses.length) return "Course details are not available in the records visible to this view yet.";
    const namedCourses = courses.filter((course) => {
      const name = String(course.name || "").trim().toLowerCase();
      return name && question.includes(name);
    });
    const generalCourseTerms = new Set(["a", "an", "and", "are", "all", "about", "available", "can", "cost", "costs", "course", "courses", "current", "do", "does", "fee", "fees", "for", "have", "how", "i", "in", "is", "learn", "list", "many", "me", "much", "my", "of", "offer", "offered", "please", "program", "programs", "price", "prices", "seat", "seats", "show", "study", "take", "teach", "tell", "the", "there", "what", "which", "with", "you", "your"]);
    const specificTerms = question.split(/[^a-z0-9]+/).filter((term) => term && !generalCourseTerms.has(term));
    if (!namedCourses.length && specificTerms.length) return "That course name is not listed in the course records visible to this view.";
    const selectedCourses = namedCourses.length ? namedCourses : courses;
    return selectedCourses.slice(0, 8).map((course) => {
      const details = [course.fee != null ? `Rs. ${Number(course.fee).toLocaleString()}` : "fee not listed"];
      if (course.seats != null) details.push(`${course.seats} seats`);
      return `${course.name}: ${details.join(" · ")}`;
    }).join("\n");
  }
  if (/\b(time|timing|schedule|session|batch|day|when|hours)\b/.test(question)) {
    if (!sessions.length) return "No schedule is linked to this view yet.";
    const namedSessions = sessions.filter((session) => {
      const values = [session.name, session.id, session.course].map((value) => String(value || "").trim().toLowerCase()).filter(Boolean);
      return values.some((value) => question.includes(value))
        || ["morning", "afternoon", "evening"].some((period) => question.includes(period) && startsInPeriod(session.time, period));
    });
    if (!namedSessions.length && /\b(boys?|females?|morning|afternoon|evening|batch\s+[a-z0-9-]+)\b/.test(question)) {
      return "That specific session or batch is not listed in the schedule visible to this view.";
    }
    const selectedSessions = namedSessions.length ? namedSessions : sessions;
    return selectedSessions.slice(0, 8).map((session) => {
      const name = session.name || session.id || "Session";
      const course = session.course ? ` · ${session.course}` : "";
      return `${name}${course}: ${session.days || "days not listed"} · ${session.time || "timing not listed"}`;
    }).join("\n");
  }
  if (/\b(admission|apply|enrol|enroll|register|application|waitlist|waitlisted|approved|approval)\b/.test(question)) {
    if (scopedRole === "public") return "Use Apply for Admission on the main website, complete the required details, and submit the request. It remains pending until an administrator makes a decision.";
    if (scopedRole === "student") return context.admissionStatus
      ? `Your latest application status is ${context.admissionStatus}.${context.recommendation ? ` Recommendation: ${context.recommendation}` : " No recommendation is recorded."}`
      : "An admission status linked to your account is not available. Contact academy administration for help.";
    if (scopedRole === "admin") return `There are ${Number(context.admissions) || 0} admission requests in the current admin view. Review them in Admissions to make or update a decision.`;
    return "Admission decisions are handled by academy administration. Approved students assigned to your batches appear in your roster.";
  }
  if (/\b(attendance|present|absent|late|excused)\b/.test(question)) {
    if (scopedRole === "student") return context.attendanceSummary || "No attendance history is linked to your student record yet.";
    if (scopedRole === "teacher") return "Open Attendance Register, select one of your assigned batches and a date, then mark the students shown. No batch is linked here if your schedule list is empty.";
    if (scopedRole === "admin") return "Open Batches & Attendance to review academy attendance records and daily totals.";
    return "Attendance is managed by faculty and is not public. Enrolled students can view the records linked to their account.";
  }
  if (/\b(notice|notices|announcement|assignment|assignments|task|tasks|due date|class update)\b/.test(question)) {
    if (scopedRole === "student") return updates.length
      ? `Updates linked to your portal: ${updates.slice(0, 5).join("; ")}. Open Assignments & Notices for full details.`
      : "No active notices or assignments are linked to your student view.";
    if (scopedRole === "teacher") return updates.length
      ? `Updates available for your teaching view: ${updates.slice(0, 5).join("; ")}. Open Assignments & Notices to review them.`
      : "No active notices or assignments are linked to your teaching view yet. Open Assignments & Notices to post a class update.";
    if (scopedRole === "admin") return "Open Courses & Notices to review academy announcements and manage notices.";
    return "Class notices and assignments are not public. Sign in to view updates available to your account.";
  }
  if (/\b(my profile|my details|my name|my email|student id|phone|guardian|qualification|designation)\b/.test(question)) {
    if (scopedRole === "student") {
      const student = context.student || {};
      return `Name: ${student.name || "not available"}; email: ${student.email || "not available"}; student ID: ${student.id || "not available"}; phone: ${student.phone || "not available"}; guardian: ${student.guardian || "not available"}; course: ${student.course || "not assigned"}; batch: ${student.batch || "not assigned"}.`;
    }
    if (scopedRole === "teacher") {
      const teacher = context.teacher || {};
      return `Name: ${teacher.name || "not available"}; email: ${teacher.email || "not available"}; phone: ${teacher.phone || "not available"}; designation: ${teacher.designation || "not available"}.`;
    }
    return scopedRole === "public"
      ? "Personal profile details are not available on the public website."
      : "Your personal profile details are not included in this view. Open your profile card to review them.";
  }
  if (scopedRole === "admin") return `Current admin summary: ${Number(context.students) || 0} students, ${Number(context.teachers) || 0} teachers, and ${Number(context.admissions) || 0} admission requests. Ask about courses, sessions, admissions, attendance, or notices for more detail.`;
  if (scopedRole === "teacher") return `Your teaching view has ${Number(context.studentCount) || 0} linked students and ${sessions.length} assigned schedule entries. Ask about your assigned courses, batches, attendance, or class updates.`;
  if (scopedRole === "student") return `Courses linked to your record: ${courses.length ? courses.map((course) => course.name).join(", ") : "none"}. Fee status: ${context.feeStatus || "not available"}. Ask about your attendance, schedule, or linked updates.`;
  return "I can answer questions using the public course, session, and admission information listed on this website. That detail is not available in the public records if it is not listed there.";
}

export default function RoleAssistant({ role = "public", context = {}, className = "", triggerLabel = "Have a question? Ask here" }) {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [nearFooter, setNearFooter] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const footerElements = document.querySelectorAll(".oxford-site footer, .portal-dashboard-footer");
    if (!footerElements.length || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver((entries) => {
      setNearFooter(entries.some((entry) => entry.isIntersecting));
    }, { rootMargin: "0px 0px 160px 0px", threshold: 0 });
    footerElements.forEach((footer) => observer.observe(footer));
    return () => observer.disconnect();
  }, []);

  function submit(event) {
    event.preventDefault();
    const question = draft.trim().slice(0, 500);
    if (!question) return;
    setMessages((current) => [
      ...current,
      { id: `${Date.now()}-q`, sender: "You", text: question },
      { id: `${Date.now()}-a`, sender: "Academy Assistant", text: answerQuestion(role, question, context) },
    ].slice(-40));
    setDraft("");
  }

  return (
    <div className={`role-assistant no-print fixed bottom-5 left-4 z-[70] transition-all duration-300 sm:left-6 ${nearFooter ? "pointer-events-none translate-y-4 opacity-0" : "translate-y-0 opacity-100"} ${className}`} aria-hidden={nearFooter}>
      {open && (
        <section className="role-assistant-panel mb-3 flex max-h-[min(70vh,520px)] w-[min(360px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" aria-label="Role-aware academy assistant">
          <header className="assistant-panel-header flex items-center justify-between gap-3 px-4 py-3 text-white">
            <div className="flex items-center gap-2"><span className="assistant-mascot-frame grid h-12 w-12 shrink-0 place-items-center rounded-2xl"><RobotMascot className="h-11 w-11" /></span><div><p className="text-sm font-black">Academy Assistant</p><p className="text-[10px] text-blue-200">{role === "public" ? "Public information" : `${role[0].toUpperCase()}${role.slice(1)} portal help`}</p></div></div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant panel" className="grid h-10 w-10 place-items-center rounded-xl text-lg transition hover:bg-white/10">×</button>
          </header>
          <div className="min-h-24 flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3" aria-live="polite">
            {!messages.length && <p className="rounded-xl border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-600">{answerQuestion(role, "hello", context)}</p>}
            {messages.map((message) => <article key={message.id} className={`max-w-[95%] whitespace-pre-line rounded-xl p-3 text-sm leading-5 ${message.sender === "You" ? "ml-auto bg-[#082B59] text-white" : "border border-slate-200 bg-white text-slate-700"}`}><p className="mb-1 text-[10px] font-black uppercase tracking-wide opacity-70">{message.sender}</p>{message.text}</article>)}
          </div>
          <form onSubmit={submit} className="flex gap-2 border-t border-slate-200 bg-white p-3">
            <label className="sr-only" htmlFor={`assistant-input-${role}`}>Ask the academy assistant</label>
            <input ref={inputRef} id={`assistant-input-${role}`} value={draft} maxLength={500} onChange={(event) => setDraft(event.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-cyan-400" placeholder="Ask about courses or your portal" />
            <button type="submit" disabled={!draft.trim()} aria-label="Send question" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F5B91B] text-[#082B59] transition hover:bg-yellow-300 disabled:opacity-50"><PortalIcon name="arrow" size={18} /></button>
          </form>
        </section>
      )}
      {minimized ? (
        <button type="button" onClick={() => { setMinimized(false); setOpen(true); }} aria-label="Expand academy assistant" className="assistant-minimized-trigger grid h-[68px] w-[68px] place-items-center rounded-full border shadow-xl transition hover:-translate-y-0.5"><RobotMascot className="h-[58px] w-[58px]" /></button>
      ) : (
        <div className="flex items-center justify-end gap-1.5">
          <button type="button" onClick={() => setOpen((current) => !current)} aria-expanded={open} className="assistant-trigger flex min-h-[68px] max-w-[min(19rem,calc(100vw-4rem))] items-center gap-2.5 rounded-[22px] border px-3 py-2 text-left text-sm font-black leading-5 shadow-xl transition hover:-translate-y-0.5 sm:gap-3 sm:px-4"><span className="assistant-mascot-frame grid h-[52px] w-[52px] shrink-0 place-items-center rounded-2xl"><RobotMascot className="h-[50px] w-[50px]" /></span><span>{triggerLabel}</span></button>
          <button type="button" onClick={() => { setOpen(false); setMinimized(true); }} aria-label="Minimize academy assistant" title="Minimize assistant" className="assistant-minimize-button grid h-10 w-10 shrink-0 place-items-center rounded-full border text-xl font-black leading-none shadow-lg transition hover:scale-105">×</button>
        </div>
      )}
    </div>
  );
}
