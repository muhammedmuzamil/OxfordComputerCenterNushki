import { lazy, Suspense, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const AdminDashboard = lazy(() => import("./AdminDashboard"));
const Home = lazy(() => import("./Home"));
const Login = lazy(() => import("../Login"));

function RouteLoading() {
  return <main className="grid min-h-dvh place-items-center bg-[#f3f6fb] px-5 text-center text-sm font-semibold text-[#082B59]" role="status">Loading Oxford Academy…</main>;
}

function PublicLanding() {
  const [hasSession, setHasSession] = useState(false);
  const [roleResolved, setRoleResolved] = useState(false);
  const [isAdministrator, setIsAdministrator] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    let active = true;
    let requestId = 0;

    async function resolveAdministrator(session) {
      const currentRequest = ++requestId;
      const userId = session?.user?.id;
      if (!userId) {
        if (active && currentRequest === requestId) {
          setHasSession(false);
          setRoleResolved(true);
          setIsAdministrator(false);
        }
        return;
      }
      if (active && currentRequest === requestId) {
        setHasSession(true);
        setRoleResolved(false);
      }

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", userId)
          .single();
        if (!active || currentRequest !== requestId) return;
        const role = String(data?.role || "").trim().toLowerCase();
        setIsAdministrator(!error && (role === "admin" || role === "administrator"));
        setRoleResolved(true);
      } catch {
        if (active && currentRequest === requestId) {
          setIsAdministrator(false);
          setRoleResolved(true);
        }
      }
    }

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer profile I/O until Supabase finishes its auth event callback.
      queueMicrotask(() => resolveAdministrator(session));
    });

    supabase.auth.getSession()
      .then(({ data }) => resolveAdministrator(data?.session))
      .catch(() => {
        if (active) {
          setHasSession(false);
          setIsAdministrator(false);
          setRoleResolved(true);
        }
      });

    return () => {
      active = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  async function signOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    setSignOutError("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setHasSession(false);
      setRoleResolved(true);
      setIsAdministrator(false);
    } catch (error) {
      setSignOutError(error?.message || "Could not sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  if (isAdministrator) {
    return (
      <AdminDashboard
        onSignOut={signOut}
        isSigningOut={isSigningOut}
        signOutError={signOutError}
      />
    );
  }
  if (hasSession && roleResolved) return <Login initialMode="login" />;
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
