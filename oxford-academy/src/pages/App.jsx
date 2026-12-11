import { lazy, Suspense, useEffect, useState } from "react";
import { OAUTH_DASHBOARD_HANDOFF_KEY, resolveAccountRole } from "../lib/accountRoles";
import DashboardErrorBoundary from "../components/DashboardErrorBoundary";
import { safeAuthErrorMessage } from "../lib/safeErrors";

const AdminDashboard = lazy(() => import("./AdminDashboard"));
const Home = lazy(() => import("./Home"));
const Login = lazy(() => import("../Login"));

function RouteLoading() {
  return <main className="grid min-h-dvh place-items-center bg-[#f3f6fb] px-5 text-center text-sm font-semibold text-[#082B59]" role="status">Loading Oxford Academy…</main>;
}

function hasOAuthCallback() {
  const search = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  return search.has("code") || hash.has("access_token") || hash.has("error");
}

function hasOAuthDashboardHandoff() {
  try {
    return window.sessionStorage.getItem(OAUTH_DASHBOARD_HANDOFF_KEY) === "pending";
  } catch {
    return false;
  }
}

function clearOAuthDashboardHandoff() {
  try {
    window.sessionStorage.removeItem(OAUTH_DASHBOARD_HANDOFF_KEY);
  } catch {
    // The OAuth callback URL remains available as a fallback signal.
  }
}

function PublicLanding() {
  const [landingState, setLandingState] = useState(() =>
    hasOAuthDashboardHandoff() || hasOAuthCallback() ? "resolving" : "home"
  );
  const [dashboardIdentity, setDashboardIdentity] = useState({ user: null, profile: null });
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    let active = true;
    let requestId = 0;
    let supabaseClient = null;
    let authSubscription = null;
    let oauthHandoffPending = hasOAuthDashboardHandoff() || hasOAuthCallback();

    if (!oauthHandoffPending) return () => { active = false; };

    async function resolveOAuthDashboard(session) {
      const currentRequest = ++requestId;
      const userId = session?.user?.id;
      if (!userId) {
        return;
      }

      // A saved session alone must not turn the public landing page into a
      // dashboard route. Only a callback explicitly started by Login hands off.
      if (!oauthHandoffPending && !hasOAuthDashboardHandoff()) return;
      if (active && currentRequest === requestId) setLandingState("resolving");

      let profile = null;
      const retryDelays = [0, 350, 800, 1400];
      for (const delay of retryDelays) {
        if (delay) await new Promise((resolve) => window.setTimeout(resolve, delay));
        if (!active || currentRequest !== requestId) return;
        try {
          const { data, error } = await supabaseClient
            .from("profiles")
            .select("id, role")
            .eq("id", userId)
            .maybeSingle();
          if (!error && data) {
            profile = data;
            if (data.id === userId && String(data.role || "").trim()) break;
          }
        } catch {
          // Retry transient/profile creation delays before using a verified account fallback.
        }
      }
      if (!active || currentRequest !== requestId) return;
      const role = resolveAccountRole(session.user, profile);
      if (role === "admin") {
        setDashboardIdentity({
          user: session.user,
          profile: profile?.id === userId ? profile : {
            id: userId,
            full_name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email || "Administrator",
            email: session.user.email || "",
            role,
          },
        });
      }
      oauthHandoffPending = false;
      clearOAuthDashboardHandoff();
      setLandingState(role === "admin" ? "admin" : "login");
    }

    async function initializeOAuthHandoff() {
      try {
        const { supabase } = await import("../lib/supabaseClient");
        if (!active) return;
        supabaseClient = supabase;
        const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
          // Defer profile I/O until Supabase finishes its auth event callback.
          if (event === "SIGNED_OUT") {
            oauthHandoffPending = false;
            clearOAuthDashboardHandoff();
            setDashboardIdentity({ user: null, profile: null });
            setLandingState("home");
            return;
          }
          if (session?.user) queueMicrotask(() => resolveOAuthDashboard(session));
        });
        authSubscription = authListener?.subscription || null;
        const { data } = await supabase.auth.getSession();
        if (data?.session?.user) {
          await resolveOAuthDashboard(data.session);
        } else {
          oauthHandoffPending = false;
          clearOAuthDashboardHandoff();
          if (active) setLandingState("home");
        }
      } catch {
        if (active) {
          oauthHandoffPending = false;
          clearOAuthDashboardHandoff();
          setLandingState("login");
        }
      }
    }

    void initializeOAuthHandoff();

    return () => {
      active = false;
      authSubscription?.unsubscribe();
    };
  }, []);

  async function signOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    setSignOutError("");
    try {
      const { supabase } = await import("../lib/supabaseClient");
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      clearOAuthDashboardHandoff();
      setLandingState("home");
    } catch (error) {
      setSignOutError(safeAuthErrorMessage(error, "sign-out"));
    } finally {
      setIsSigningOut(false);
    }
  }

  if (landingState === "resolving") return <RouteLoading />;
  if (landingState === "admin") {
    return (
      <DashboardErrorBoundary
        onSignOut={signOut}
        isSigningOut={isSigningOut}
        signOutError={signOutError}
      >
        <AdminDashboard
          user={dashboardIdentity.user}
          profile={dashboardIdentity.profile}
          onSignOut={signOut}
          isSigningOut={isSigningOut}
          signOutError={signOutError}
        />
      </DashboardErrorBoundary>
    );
  }
  if (landingState === "login") return <Login initialMode="login" />;
  return <Home />;
}

function App() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const queryMode = new URLSearchParams(window.location.search).get("mode");

  if (path === "/login" || path === "/signup") {
    return <Suspense fallback={<RouteLoading />}><Login initialMode={path === "/signup" || queryMode === "signup" ? "signup" : "login"} /></Suspense>;
  }
  if (path === "/teacher" || path === "/faculty") {
    return <Suspense fallback={<RouteLoading />}><Login initialMode="login" /></Suspense>;
  }
  if (path === "/student") {
    return <Suspense fallback={<RouteLoading />}><Login initialMode="login" /></Suspense>;
  }
  if (path === "/") return <Suspense fallback={<RouteLoading />}><PublicLanding /></Suspense>;
  if (path === "/home") return <Suspense fallback={<RouteLoading />}><Home /></Suspense>;
  return <Suspense fallback={<RouteLoading />}><Home /></Suspense>;
}

export default App;
