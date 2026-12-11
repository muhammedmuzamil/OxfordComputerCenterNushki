import { calculateReadiness } from "../lib/readiness";

export default function ReadinessCheck({ course, answers, questions, onChange, onRegenerate }) {
  if (!course || !Array.isArray(questions) || questions.length !== 3) return null;
  const result = calculateReadiness(answers, course, questions);
  return (
    <fieldset className="readiness-check rounded-2xl border border-cyan-200 bg-cyan-50/60 p-2.5 sm:p-3">
      <legend className="px-1 text-sm font-black text-[#082B59]">Three written course-readiness questions</legend>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-2xl text-xs leading-5 text-slate-600">Questions vary by course and attempt. Answer in your own words; this quick offline estimate is guidance, not a formal examination.</p>
        <button type="button" onClick={onRegenerate} className="min-h-10 rounded-lg border border-cyan-300 bg-white px-3 text-xs font-bold text-[#082B59] transition hover:bg-cyan-50">New questions</button>
      </div>
      <div className="grid gap-2 md:grid-cols-3">
        {questions.map((question, index) => (
          <label key={question.id} className="block min-w-0 rounded-xl border border-cyan-100 bg-white p-2.5 text-xs font-semibold text-slate-700">
            <span className="mb-1.5 block leading-5">{index + 1}. {question.prompt}</span>
            <textarea required minLength={12} maxLength={1200} rows={2} value={answers[question.id] || ""} onChange={(event) => onChange(question.id, event.target.value)} className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-800 outline-none focus:border-cyan-400" placeholder="Explain in your own words (12+ characters)" aria-label={`Readiness answer ${index + 1}`} />
          </label>
        ))}
      </div>
      {result.readinessPercent !== null && <p className={`mt-3 rounded-xl px-3 py-2.5 text-xs font-bold ${result.readinessStatus === "Needs Prerequisite" ? "border border-amber-300 bg-amber-50 text-amber-900" : "border border-emerald-300 bg-emerald-50 text-emerald-900"}`} role="status" aria-live="polite">
        Course readiness estimate: {result.readinessPercent}% · {result.skillLevel} · {result.readinessStatus}{result.prerequisiteCourse ? ` — consider ${result.prerequisiteCourse} first.` : ""}
      </p>}
    </fieldset>
  );
}
