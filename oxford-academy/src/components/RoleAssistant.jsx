import { useState } from "react";
import PortalIcon from "./PortalIcon";

function answerQuestion(role, prompt, context) {
  const question = prompt.toLowerCase();
  const courses = Array.isArray(context.courses) ? context.courses : [];
  const sessions = Array.isArray(context.sessions) ? context.sessions : [];

  if (/\b(hello|hi|help|start)\b/.test(question)) {
    return `I can help with ${role === "public" ? "public courses, timings, and admissions" : "the information available in your ${role} portal"}. Ask a question below.`;
  }
  if (/course|program|fee|price|cost|seat/.test(question)) {
    if (!courses.length && role !== "public") return "No course details are linked to this view yet. Refresh the dashboard or contact the academy office.";
    return courses.map((course) => `${course.name}${course.fee != null ? ` — Rs. ${Number(course.fee).toLocaleString()}` : ""}${course.seats != null ? `, ${course.seats} seats` : ""}`).join("\n") || "For current fees and seat availability, please contact the Oxford Computer Center office.";
  }
  if (/time|timing|schedule|session|batch|day/.test(question)) {
    if (!sessions.length) return "No schedule is available in this view yet. Ask the academy office or refresh the dashboard.";
    return sessions.map((session) => `${session.name}: ${session.days || "Monday to Friday"}, ${session.time || "timing set by administration"}`).join("\n");
  }
  if (/admission|apply|enrol|enroll|register/.test(question)) {
    if (role === "public") return "Choose a course on the website, use Apply for Admission, complete the contact and session details, then submit. The academy will review your request.";
    if (role === "student") return context.admissionStatus
      ? `Your latest application is ${context.admissionStatus}. ${context.recommendation || "The academy will update your portal after review."}`
      : "Use the Apply for a course form in your overview. Your request will appear in the academy admissions queue.";
    return role === "admin"
      ? "Open Admissions in Overview to inspect a request, update its status, or approve it. Approval links the learner to a course and batch."
      : "Approved students appear in your roster automatically. Ask administration to review applications or link a student record.";
  }
  if (/attendance|present|absent|late/.test(question)) {
    if (role === "student") return context.attendanceSummary || "Your attendance history appears in Attendance Record after an instructor records a session.";
    if (role === "teacher") return "Open Attendance Register, choose the relevant course and batch, then mark each enrolled learner. The roster is sourced from approved student records.";
    if (role === "admin") return "Open Batches & Attendance to review daily attendance totals and batch records.";
    return "Attendance is managed by faculty in the academy portal and becomes available to enrolled students.";
  }
  if (/notice|assignment|task|due date/.test(question)) {
    if (role === "student") return context.activeUpdates?.length
      ? `Your current updates: ${context.activeUpdates.slice(0, 4).join("; ")}. Open Assignments & Notices for details.`
      : "There are no current notices or assignments linked to your student record.";
    if (role === "teacher") return "Open Assignments & Notices to post a class task, lab assignment, or announcement and review active updates.";
    if (role === "admin") return "Open Courses & Notices to publish or remove academy announcements.";
    return "Public admission and course information is on this website. Class notices are available after portal sign-in.";
  }
  if (role === "admin") return `Your overview currently lists ${context.students ?? 0} students, ${context.teachers ?? 0} teachers, and ${context.admissions ?? 0} admission requests. I only use aggregate information here.`;
  if (role === "teacher") return `Your faculty view has ${context.studentCount ?? 0} linked students and ${sessions.length} available assigned schedule entries. Ask about batches, attendance, or class updates.`;
  if (role === "student") return `Your portal shows ${courses.length ? courses.map((course) => course.name).join(", ") : "no linked course yet"}, fee status ${context.feeStatus || "pending"}. Ask about your own course, attendance, fee, or notices.`;
  return "I can help you find Oxford Computer Center courses, admission steps, and weekday session timings. Ask about a course or how to apply.";
}

export default function RoleAssistant({ role = "public", context = {}, className = "" }) {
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
            <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-[#F5B91B]"><PortalIcon name="overview" size={19} /></span><div><p className="text-sm font-black">Academy Assistant</p><p className="text-[10px] text-blue-200">{role === "public" ? "Public information" : `${role[0].toUpperCase()}${role.slice(1)} portal help`}</p></div></div>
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
      <button type="button" onClick={() => setOpen((current) => !current)} aria-expanded={open} className="ml-auto flex min-h-12 items-center gap-2 rounded-full border border-white/30 bg-[#082B59] px-4 text-sm font-black text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-[#0A356E]"><PortalIcon name="overview" size={18} className="text-[#F5B91B]" />Assistant</button>
    </div>
  );
}
