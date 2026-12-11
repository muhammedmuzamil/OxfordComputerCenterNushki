import { calculateReadiness } from "../lib/readiness";

const QUESTIONS = [
  { id: "files", label: "Can you create folders, save files, and find them again?" },
  { id: "typing", label: "Can you comfortably type and use a keyboard and mouse?" },
  { id: "computer", label: "Have you completed a computer basics course or used computers regularly?" },
];

export default function ReadinessCheck({ course, answers, onChange }) {
  if (!course) return null;
  const result = calculateReadiness(answers, course);
  return (
    <fieldset className="readiness-check rounded-2xl border border-cyan-200 bg-cyan-50/60 p-4 sm:p-5">
      <legend className="px-1 text-sm font-black text-[#082B59]">3-question course readiness check</legend>
      <p className="mb-3 text-xs leading-5 text-slate-600">This quick check helps the academy suggest a useful foundation course before advanced study.</p>
      <div className="space-y-3">
        {QUESTIONS.map((question, index) => (
          <label key={question.id} className="grid gap-2 text-xs font-semibold text-slate-700 sm:grid-cols-[1fr_auto] sm:items-center">
            <span>{index + 1}. {question.label}</span>
            <select required value={answers[question.id] || ""} onChange={(event) => onChange(question.id, event.target.value)} className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-cyan-400">
              <option value="">Choose</option><option value="yes">Yes</option><option value="some">Some experience</option><option value="no">Not yet</option>
            </select>
          </label>
        ))}
      </div>
      {result.readinessPercent !== null && <p className={`mt-3 rounded-xl px-3 py-2 text-xs font-bold ${result.readinessStatus === "Needs Prerequisite" ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-800"}`} role="status">
        Readiness: {result.readinessPercent}% · {result.readinessStatus}{result.prerequisiteCourse ? ` — consider ${result.prerequisiteCourse} first.` : ""}
      </p>}
    </fieldset>
  );
}
