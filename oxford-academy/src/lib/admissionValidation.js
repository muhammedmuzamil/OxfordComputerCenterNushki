import { sessionMatchesGender } from "./sessionAudience";

function isControlCharacter(character) {
  const code = character.codePointAt(0);
  return (code < 32 && ![9, 10, 13].includes(code)) || (code >= 127 && code <= 159);
}

function hasControlCharacters(value) {
  return Array.from(String(value || "")).some(isControlCharacter);
}

export function sanitizePlainText(value, maxLength = 1200) {
  return String(value ?? "")
    .normalize("NFC")
    .split("").filter((character) => !isControlCharacter(character)).join("")
    .trim()
    .slice(0, maxLength);
}

export function validateProfileContact(name, phone) {
  const errors = [];
  const cleanName = String(name || "").trim();
  if (!cleanName) errors.push("Enter a name.");
  else if (cleanName.length > 100 || hasControlCharacters(cleanName)) errors.push("Name must be 100 characters or fewer.");

  const cleanPhone = String(phone || "").trim();
  const digits = cleanPhone.replace(/\D/g, "");
  if (!cleanPhone) errors.push("Enter a contact number.");
  else if (!/^\+?[0-9\s()-]{10,18}$/.test(cleanPhone) || digits.length < 10 || digits.length > 15) {
    errors.push("Enter a valid contact number with 10–15 digits.");
  }
  return errors;
}

export function validateAdmissionDetails(details, session) {
  const errors = [];
  const fields = [
    ["name", "Enter the student's full name.", 100],
    ["father", "Enter a father or guardian name.", 100],
    ["qualification", "Enter a qualification or education level.", 120],
    ["course", "Select a course.", 120],
  ];
  for (const [field, emptyMessage, maxLength] of fields) {
    const value = String(details?.[field] || "").trim();
    if (!value) errors.push(emptyMessage);
    else if (value.length > maxLength || hasControlCharacters(value)) {
      errors.push(`${field === "father" ? "Guardian name" : field[0].toUpperCase() + field.slice(1)} must be ${maxLength} characters or fewer and contain no control characters.`);
    }
  }

  if (String(details?.notes || "").length > 2000 || hasControlCharacters(details?.notes)) {
    errors.push("Additional notes must be 2,000 characters or fewer and contain no control characters.");
  }
  const answers = Object.values(details?.readinessAnswers || {});
  if (answers.some((answer) => String(answer || "").length > 1200 || hasControlCharacters(answer))) {
    errors.push("Each readiness answer must be 1,200 characters or fewer and contain no control characters.");
  }

  const phone = String(details?.phone || "").trim();
  const digits = phone.replace(/\D/g, "");
  if (!phone) errors.push("Enter a phone/contact number.");
  else if (!/^\+?[0-9\s()-]{10,18}$/.test(phone) || digits.length < 10 || digits.length > 15) errors.push("Enter a valid contact number with 10–15 digits.");

  const email = String(details?.email || "").trim();
  if (!email) errors.push("Enter an email address for application updates and portal matching.");
  else if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push("Enter a valid email address.");

  const dob = String(details?.dob || "").trim();
  if (!dob) errors.push("Select a date of birth.");
  else {
    const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
    const date = parts ? new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])) : null;
    const validCalendarDate = date
      && !Number.isNaN(date.getTime())
      && date.getFullYear() === Number(parts?.[1])
      && date.getMonth() === Number(parts?.[2]) - 1
      && date.getDate() === Number(parts?.[3]);
    if (!validCalendarDate) errors.push("Enter a valid date of birth.");
    else {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (date > today) errors.push("Date of birth cannot be in the future.");
    }
  }

  const gender = String(details?.gender || "").trim();
  if (!["Male", "Female"].includes(gender)) errors.push("Choose Male or Female.");
  if (!session) errors.push("Select a session.");
  else if (gender && !sessionMatchesGender(session, gender)) errors.push("The selected session does not match the selected gender. Choose a matching session.");
  return errors;
}
