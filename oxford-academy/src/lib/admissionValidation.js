import { sessionMatchesGender } from "./sessionAudience";

export function validateAdmissionDetails(details, session) {
  const errors = [];
  if (!String(details?.name || "").trim()) errors.push("Enter the student's full name.");
  if (!String(details?.father || "").trim()) errors.push("Enter a father or guardian name.");
  if (!String(details?.qualification || "").trim()) errors.push("Enter a qualification or education level.");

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
    const date = /^\d{4}-\d{2}-\d{2}$/.test(dob) ? new Date(`${dob}T00:00:00`) : null;
    if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dob) errors.push("Enter a valid date of birth.");
    else if (date > new Date(new Date().toDateString())) errors.push("Date of birth cannot be in the future.");
  }

  if (!String(details?.course || "").trim()) errors.push("Select a course.");
  const gender = String(details?.gender || "").trim();
  if (!["Male", "Female"].includes(gender)) errors.push("Choose Male or Female.");
  if (!session) errors.push("Select a session.");
  else if (gender && !sessionMatchesGender(session, gender)) errors.push("The selected session does not match the selected gender. Choose a matching session.");
  return errors;
}
