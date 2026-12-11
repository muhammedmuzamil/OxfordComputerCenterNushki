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

function answerQuestion(role, prompt, context) {
  const question = prompt.toLowerCase();
  const courses = Array.isArray(context.courses) ? context.courses : [];
  const sessions = Array.isArray(context.sessions) ? context.sessions : [];

  if (/\b(hello|hi|help|start)\b/.test(question)) {
    return `I can help with ${role === "public" ? "public courses, timings, and admissions" : "information visible in your " + role + " portal"}. Ask a question below.`;
  }
  if (/course|program|fee|price|cost|seat/.test(question)) {
    if (role === "student" && /fee|price|cost/.test(question) && context.student?.feeAmount != null) {
      return `Your fee is Rs. ${Number(context.student.feeAmount).toLocaleString()} and your current payment status is ${context.feeStatus || "not available"}.`;
    }
    if (!courses.length) return "Course, fee, and seat details are not available in the records visible to this view yet.";
    const namedCourses = courses.filter((course) => question.includes(String(course.name || "").toLowerCase()));
    const genericWords = new Set(["a", "an", "and", "the", "for", "of", "in", "on", "is", "are", "what", "which", "how", "much", "does", "do", "tell", "me", "about", "show", "list", "available", "offered", "all", "course", "courses", "program", "programs", "fee", "fees", "price", "prices", "cost", "costs", "seat", "seats", "can", "you", "please", "current"]);
    const specificWords = question.split(/[^a-z0-9]+/).filter((word) => word.length > 1 && !genericWords.has(word));
    if (!namedCourses.length && specificWords.length) return "That specific course or item is not listed in the records visible to this view.";
    const selectedCourses = namedCourses.length ? namedCourses : courses;
    return selectedCourses.map((course) => `${course.name}${course.fee != null ? ` — Rs. ${Number(course.fee).toLocaleString()}` : ""}${course.seats != null ? `, ${course.seats} seats` : ""}`).join("\n");
  }
  if (/time|timing|schedule|session|batch|day/.test(question)) {
    if (!sessions.length) return "No schedule is available in the records visible to this view yet.";
    const namedSessions = sessions.filter((session) => question.includes(String(session.name || "").toLowerCase()) || question.includes(String(session.id || "").toLowerCase()));
    if (!namedSessions.length && /\b(morning|afternoon|evening|boys|females?|session\s+[a-z0-9]+|batch\s+[a-z0-9-]+)\b/.test(question)) return "That specific session or batch is not listed in the schedule visible to this view.";
    const selectedSessions = namedSessions.length ? namedSessions : sessions;
    return selectedSessions.map((session) => `${session.name || session.id}: ${session.days || "Days not listed"}, ${session.time || "Timing not listed"}`).join("\n");
  }
  if (/admission|apply|enrol|enroll|register/.test(question)) {
    if (role === "public") return "Choose a listed course, open Apply for Admission, complete the contact and session details, then submit. The request remains pending until academy administration reviews it.";
    if (role === "student") return context.admissionStatus
      ? `Your latest application is ${context.admissionStatus}. ${context.recommendation || "No additional recommendation is recorded."}`
      : "Your admission status is not linked to this account in the available records. Contact academy administration for help.";
    return role === "admin"
      ? "Open Admissions in Overview to inspect a request, update its status, or approve it. Approval links the learner to a course and batch."
      : "Approved students in your linked batches appear in your roster. Admission decisions are handled by academy administration.";
  }
  if (/attendance|present|absent|late/.test(question)) {
    if (role === "student") return context.attendanceSummary || "No attendance history is linked to your student record yet.";
    if (role === "teacher") return "Open Attendance Register, choose a course and batch, then mark the enrolled learners shown there.";
    if (role === "admin") return "Open Batches & Attendance to review daily attendance records and totals.";
    return "Attendance is managed by faculty and is available to students after they are enrolled.";
  }
  if (role === "student" && /email|student id|my profile|phone|guardian/.test(question)) {
    const student = context.student || {};
    return `Name: ${student.name || "not available"}; email: ${student.email || "not available"}; student ID: ${student.id || "not available"}; course: ${student.course || "not available"}; batch: ${student.batch || "not available"}.`;
  }
  if (/notice|assignment|task|due date/.test(question)) {
    if (role === "student") return context.activeUpdates?.length
      ? `Updates linked to your portal: ${context.activeUpdates.slice(0, 4).join("; ")}. Open Assignments & Notices for details.`
      : "No current notices or assignments are linked to your student view.";
    if (role === "teacher") return "Open Assignments & Notices to create or review class updates for your assigned work.";
    if (role === "admin") return "Open Courses & Notices to publish or remove academy announcements.";
    return "Class notices are not public. Sign in to view updates linked to your course or batch.";
  }
  if (role === "admin") return `The current admin view lists ${Number(context.students) || 0} students, ${Number(context.teachers) || 0} teachers, and ${Number(context.admissions) || 0} admission requests.`;
  if (role === "teacher") return `Your view has ${Number(context.studentCount) || 0} linked students and ${sessions.length} schedule entries. Ask about your batches, attendance, or class updates.`;
  if (role === "student") return `Your linked course(s): ${courses.length ? courses.map((course) => course.name).join(", ") : "none"}. Fee status: ${context.feeStatus || "not available"}.`;
  return "I can answer using the public course and session details currently listed on this website. If a detail is not listed, I will say so.";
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
