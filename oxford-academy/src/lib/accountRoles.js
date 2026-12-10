const ROLE_ALIASES = {
  admin: "admin",
  administrator: "admin",
  teacher: "teacher",
  faculty: "teacher",
  instructor: "teacher",
  student: "student",
  learner: "student",
};

export const OAUTH_DASHBOARD_HANDOFF_KEY = "oxford-academy:oauth-dashboard-handoff";

const STAFF_ACCOUNTS = {
  admin: {
    email: "shabeerazad362@gmail.com",
    facebookUsername: "shabeer.azad.1",
  },
  teacher: {
    email: "sajjadbaloch233@gmail.com",
    facebookId: "100009792937726",
  },
};

export function normalizeRole(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeIdentityValue(value) {
  return String(value || "").trim().toLowerCase();
}

function hasVerifiedEmail(user, expectedEmail) {
  const email = normalizeIdentityValue(user?.email);
  const emailIsConfirmed = email === expectedEmail && Boolean(user?.email_confirmed_at || user?.confirmed_at);
  const providerVerifiedEmail = (Array.isArray(user?.identities) ? user.identities : []).some((identity) => {
    const identityEmail = normalizeIdentityValue(identity?.identity_data?.email);
    const verified = identity?.identity_data?.email_verified === true
      || identity?.identity_data?.email_verified === "true";
    return identityEmail === expectedEmail && verified;
  });
  return emailIsConfirmed || providerVerifiedEmail;
}

function matchesFacebookIdentity(user, expected) {
  const identities = Array.isArray(user?.identities) ? user.identities : [];
  return identities.some((identity) => {
    if (normalizeIdentityValue(identity?.provider) !== "facebook") return false;
    const data = identity?.identity_data || {};

    if (expected.facebookId) {
      const providerIds = [identity?.user_id, data.id, data.sub, data.user_id, data.provider_id]
        .map((value) => String(value || "").trim());
      if (providerIds.includes(expected.facebookId)) return true;
    }

    if (expected.facebookUsername) {
      const providerUsernames = [data.username, data.user_name, data.preferred_username]
        .map(normalizeIdentityValue)
        .filter(Boolean);
      const metadata = user?.user_metadata || {};
      const metadataUsername = normalizeIdentityValue(metadata.user_name || metadata.username);
      const identityConfirmsMetadata = !metadataUsername || providerUsernames.includes(metadataUsername);
      return providerUsernames.includes(expected.facebookUsername) && identityConfirmsMetadata;
    }

    return false;
  });
}

function trustedStaffRole(user) {
  if (hasVerifiedEmail(user, STAFF_ACCOUNTS.admin.email)
      || matchesFacebookIdentity(user, STAFF_ACCOUNTS.admin)) return "admin";
  if (hasVerifiedEmail(user, STAFF_ACCOUNTS.teacher.email)
      || matchesFacebookIdentity(user, STAFF_ACCOUNTS.teacher)) return "teacher";
  return "";
}

/**
 * A matching profiles row stays authoritative. If its role is blank or the row
 * is not present yet, use only the configured verified account/provider identity.
 */
export function resolveAccountRole(user, profile = null) {
  const userId = user?.id;
  if (!userId) return "";

  if (profile) {
    if (profile.id !== userId) return "";
    const storedRole = normalizeRole(profile.role);
    if (storedRole) return ROLE_ALIASES[storedRole] || storedRole;
  }

  return trustedStaffRole(user);
}

export function getTrustedStaffRole(user) {
  return trustedStaffRole(user);
}
