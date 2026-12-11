export function safeAuthErrorMessage(error, operation = "sign-in") {
  const code = String(error?.code || "").trim().toLowerCase();
  const message = String(error?.message || "").trim().toLowerCase();

  if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
    return "Email or password is incorrect. Check your details and try again.";
  }
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return "Confirm your email address before signing in.";
  }
  if (code === "user_already_exists" || message.includes("already registered")) {
    return "An account with this email already exists. Switch to Login instead.";
  }
  if (code === "weak_password" || message.includes("password should be at least")) {
    return "Choose a stronger password that meets the password requirements.";
  }
  if (message.includes("provider is not enabled") || message.includes("unsupported provider")) {
    return "This sign-in provider is not available. Contact the academy administrator.";
  }
  if (message.includes("network") || message.includes("fetch")) {
    return "Could not connect securely. Check your connection and try again.";
  }

  if (operation === "sign-up") return "Could not create the account. Check your details and try again.";
  if (operation === "oauth") return "Could not connect to that sign-in provider. Please try again.";
  if (operation === "sign-out") return "Could not sign out. Please try again.";
  return "Could not sign in. Check your details and connection, then try again.";
}

export function safeApplicationErrorMessage() {
  return "We could not submit your request. Please try again or contact the academy.";
}
