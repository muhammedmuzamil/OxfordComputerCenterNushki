export function calculateReadiness(answers = {}, course = "") {
  const questionCount = 3;
  const values = Object.values(answers);
  const readinessPercent = values.length === questionCount
    ? Math.round(values.reduce((total, value) => total + (value === "yes" ? 100 : value === "some" ? 50 : 0), 0) / questionCount)
    : null;
  const normalizedCourse = String(course || "").toLowerCase();
  const advanced = /graphic|design|video|web|react|frontend|brand|content/.test(normalizedCourse);
  const needsPrerequisite = Boolean(advanced && readinessPercent !== null && readinessPercent < 67);
  return {
    readinessPercent,
    readinessStatus: readinessPercent === null ? "Not assessed" : needsPrerequisite ? "Needs Prerequisite" : "Ready",
    prerequisiteCourse: needsPrerequisite ? "Basic Computer" : "",
    advanced,
  };
}
