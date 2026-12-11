import { useState } from "react";
import PortalIcon from "./PortalIcon";

function RobotMark() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-6 w-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v2M8 5h8a4 4 0 0 1 4 4v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V9a4 4 0 0 1 4-4Z" /><path d="M8.5 11h.01M15.5 11h.01M9 15h6M2 10v4M22 10v4" /></svg>;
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

export default function RoleAssistant({ role = "public", context = {}, className = "", triggerLabel = "Assistant" }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([]);

  function submit(event) {
    event.preventDefault();
    const question = draft.trim();
    if (!question) return;
    setMessages((current) => [
      ...current,
      { id: `${Date.now()}-q`, sender: "You", text: question },
      { id: `${Date.now()}-a`, sender: "Academy Assistant", text: answerQuestion(role, question, context) },
    ]);
    setDraft("");
  }

  return (
    <div className={`role-assistant no-print fixed bottom-5 left-4 z-[70] sm:left-6 ${className}`}>
      {open && (
        <section className="role-assistant-panel mb-3 flex max-h-[min(70vh,520px)] w-[min(360px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" aria-label="Role-aware academy assistant">
          <header className="flex items-center justify-between gap-3 bg-[#082B59] px-4 py-3 text-white">
            <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-[#F5B91B]"><RobotMark /></span><div><p className="text-sm font-black">Academy Assistant</p><p className="text-[10px] text-blue-200">{role === "public" ? "Public information" : `${role[0].toUpperCase()}${role.slice(1)} portal help`}</p></div></div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant" className="grid h-10 w-10 place-items-center rounded-xl text-lg transition hover:bg-white/10">×</button>
          </header>
          <div className="min-h-24 flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3" aria-live="polite">
            {!messages.length && <p className="rounded-xl border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-600">{answerQuestion(role, "hello", context)}</p>}
            {messages.map((message) => <article key={message.id} className={`max-w-[95%] whitespace-pre-line rounded-xl p-3 text-sm leading-5 ${message.sender === "You" ? "ml-auto bg-[#082B59] text-white" : "border border-slate-200 bg-white text-slate-700"}`}><p className="mb-1 text-[10px] font-black uppercase tracking-wide opacity-70">{message.sender}</p>{message.text}</article>)}
          </div>
          <form onSubmit={submit} className="flex gap-2 border-t border-slate-200 bg-white p-3">
            <label className="sr-only" htmlFor={`assistant-input-${role}`}>Ask the academy assistant</label>
            <input id={`assistant-input-${role}`} value={draft} onChange={(event) => setDraft(event.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-cyan-400" placeholder="Ask about courses or your portal" />
            <button type="submit" disabled={!draft.trim()} aria-label="Send question" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F5B91B] text-[#082B59] transition hover:bg-yellow-300 disabled:opacity-50"><PortalIcon name="arrow" size={18} /></button>
          </form>
        </section>
      )}
      <button type="button" onClick={() => setOpen((current) => !current)} aria-expanded={open} className="ml-auto flex min-h-14 max-w-[min(18rem,calc(100vw-2rem))] items-center gap-3 rounded-2xl border border-white/40 bg-[#082B59] px-4 py-2 text-left text-sm font-black leading-5 text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-[#0A356E]"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-[#F5B91B]"><RobotMark /></span><span>{triggerLabel}</span></button>
    </div>
  );
}
