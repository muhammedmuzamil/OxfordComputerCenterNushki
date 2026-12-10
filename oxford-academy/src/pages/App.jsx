import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import AdminDashboard from "./AdminDashboard";
import Home from "./Home";
import Login from "../Login";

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
    return <Login initialMode={path === "/signup" || queryMode === "signup" ? "signup" : "login"} />;
  }
  if (path === "/teacher" || path === "/faculty") {
    return <Login initialMode="login" />;
  }
  if (path === "/student") {
    return <Login initialMode="login" />;
  }
  if (path === "/") return <PublicLanding />;
  if (path === "/home") return <Home />;
  return <Home />;
}

export default App;
