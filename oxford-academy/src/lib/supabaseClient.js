import { createClient } from "@supabase/supabase-js";

const environment = import.meta.env || {};
const supabaseUrl = String(environment.VITE_SUPABASE_URL || "").trim();
const supabaseKey = environment.VITE_SUPABASE_PUBLISHABLE_KEY
  || environment.VITE_SUPABASE_ANON_KEY;

function isSecureSupabaseUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:"
      && Boolean(url.hostname)
      && !url.username
      && !url.password
      && !url.search
      && !url.hash;
  } catch {
    return false;
  }
}

export const supabaseConfigured = Boolean(supabaseKey && isSecureSupabaseUrl(supabaseUrl));

function missingConfigurationError() {
  return {
    message: "Supabase is unavailable. Check the HTTPS project URL and public publishable/anon key configuration.",
    code: "SUPABASE_NOT_CONFIGURED",
  };
}

function unavailableQuery() {
  const result = { data: null, error: missingConfigurationError() };
  const query = {
    select() { return query; },
    eq() { return query; },
    in() { return query; },
    insert() { return query; },
    upsert() { return query; },
    update() { return query; },
    delete() { return query; },
    single() { return Promise.resolve(result); },
    maybeSingle() { return Promise.resolve(result); },
    then(resolve, reject) { return Promise.resolve(result).then(resolve, reject); },
  };
  return query;
}

function createUnconfiguredClient() {
  const failedAuth = async () => ({ data: null, error: missingConfigurationError() });
  return {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithPassword: failedAuth,
      signUp: failedAuth,
      signInWithOAuth: failedAuth,
      signOut: async () => ({ error: null }),
    },
    from: () => unavailableQuery(),
    channel: () => ({ on() { return this; }, subscribe() { return this; } }),
    removeChannel: async () => ({ error: null }),
  };
}

export const supabase = supabaseConfigured
  ? createClient(supabaseUrl, supabaseKey)
  : createUnconfiguredClient();
