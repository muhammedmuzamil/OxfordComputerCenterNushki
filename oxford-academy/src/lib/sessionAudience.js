export function genderAudience(gender) {
  const normalized = String(gender || "").trim().toLowerCase();
  if (normalized === "male" || normalized === "boy" || normalized === "boys") return "boys";
  if (normalized === "female" || normalized === "girl" || normalized === "females") return "females";
  return "";
}

export function sessionMatchesGender(session, gender) {
  const expected = genderAudience(gender);
  if (!expected) return true;
  const identity = `${session?.audience || ""} ${session?.name || ""}`.toLowerCase();
  return expected === "boys"
    ? /\b(?:boy|boys|male|males)\b/.test(identity) && !/\bfemales?\b/.test(identity)
    : /\b(?:female|females|girl|girls)\b/.test(identity);
}

export function batchMatchesGender(batch, gender, sessions = []) {
  const expected = genderAudience(gender);
  if (!expected) return true;
  const linked = sessions.find((session) => session.id === batch?.sessionId)
    || { name: batch?.sessionName || batch?.shift || "", audience: batch?.audience || "" };
  return sessionMatchesGender(linked, gender);
}
