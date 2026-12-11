import { lazy, useEffect, useState } from 'react';
import { supabase } from './lib/supabaseClient';
import { safeAuthErrorMessage } from './lib/safeErrors';
import { getTrustedStaffRole, OAUTH_DASHBOARD_HANDOFF_KEY, resolveAccountRole } from './lib/accountRoles';
import logo from './assets/oxford-crest-transparent.png';
import DashboardErrorBoundary from './components/DashboardErrorBoundary';
import ThemeToggle from './components/ThemeToggle';

const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard'));
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));

const ROLE_LABELS = {
  admin: 'Administrator',
  administrator: 'Administrator',
  teacher: 'Teacher',
  faculty: 'Teacher',
  instructor: 'Teacher',
  student: 'Student',
  learner: 'Student',
};

function preloadRoleDashboard(role) {
  if (role === 'admin') return import('./pages/AdminDashboard');
  if (role === 'teacher') return import('./pages/TeacherDashboard');
  if (role === 'student') return import('./pages/StudentDashboard');
  return Promise.resolve();
}

function clearLoadedProfile(setProfileState) {
  setProfileState((current) => (
    current.userId === null && current.profile === null && current.error === ''
      ? current
      : { userId: null, profile: null, error: '' }
  ));
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.9 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="#1877F2"
        d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"
      />
    </svg>
  );
}

export default function Login({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [busy, setBusy] = useState(''); // '' | 'email' | 'google' | 'facebook' | 'signout'
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [profileState, setProfileState] = useState({ userId: null, profile: null, error: '' });
  const [profileRetry, setProfileRetry] = useState(0);

  function updateAuthenticatedUser(nextUser) {
    setUser((currentUser) => {
      if (currentUser === nextUser) return currentUser;
      if (!currentUser || !nextUser || currentUser.id !== nextUser.id || currentUser.email !== nextUser.email) {
        return nextUser;
      }
      const authMetadataMatches = currentUser.email_confirmed_at === nextUser.email_confirmed_at
        && currentUser.confirmed_at === nextUser.confirmed_at
        && JSON.stringify(currentUser.user_metadata || {}) === JSON.stringify(nextUser.user_metadata || {})
        && JSON.stringify(currentUser.app_metadata || {}) === JSON.stringify(nextUser.app_metadata || {})
        && JSON.stringify(currentUser.identities || []) === JSON.stringify(nextUser.identities || []);
      return authMetadataMatches
        ? currentUser
        : nextUser;
    });
  }

  const isSignup = mode === 'signup';
  const isBusy = busy !== '';

  // Track the auth session (handles page reloads and OAuth redirects).
  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        updateAuthenticatedUser(data?.session?.user ?? null);
        setAuthReady(true);
      })
      .catch(() => {
        if (!active) return;
        setAuthReady(true);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      updateAuthenticatedUser(session?.user ?? null);
      if (!session?.user) clearLoadedProfile(setProfileState);
      setAuthReady(true);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  // Load the profile whenever the signed-in user changes.
  const userId = user?.id ?? null;
  const currentProfileState = profileState.userId === userId ? profileState : null;
  const profile = currentProfileState?.profile ?? null;
  const profileError = currentProfileState?.error ?? '';
  const profileLoading = Boolean(userId && !currentProfileState);

  useEffect(() => {
    if (!userId) return undefined;

    let cancelled = false;
    async function loadProfileWithRetry() {
      let matchingProfile = null;
      let mismatchedProfile = null;
      let lastError = null;
      const retryDelays = [0, 350, 800, 1400];

      for (const delay of retryDelays) {
        if (delay) await new Promise((resolve) => window.setTimeout(resolve, delay));
        if (cancelled) return;

        try {
          const { data, error: queryError } = await supabase
            .from('profiles')
            .select('id, full_name, role')
            .eq('id', userId)
            .maybeSingle();
          if (queryError) {
            lastError = queryError;
            continue;
          }
          if (data) {
            if (data.id !== userId) {
              mismatchedProfile = data;
              continue;
            }
            matchingProfile = data;
            if (String(data.role || '').trim()) break;
          }
        } catch (queryError) {
          lastError = queryError;
        }
      }

      if (cancelled) return;
      const loadedProfile = matchingProfile || mismatchedProfile;
      const profileMessage = matchingProfile
        ? ''
        : mismatchedProfile
          ? 'The loaded profile did not match this signed-in account. Please try again or contact the school office.'
        : lastError?.code === 'PGRST116'
          ? 'Your profile has not been created yet. Please try again in a moment or contact the school office.'
          : lastError
            ? 'Could not load your profile securely. Check your connection and try again.'
            : 'Your profile has not been created yet. Please try again in a moment or contact the school office.';
      setProfileState({ userId, profile: loadedProfile, error: profileMessage });
    }

    void loadProfileWithRetry();

    return () => {
      cancelled = true;
    };
  }, [userId, profileRetry]);

  function switchMode(nextMode) {
    if (isBusy || nextMode === mode) return;
    setMode(nextMode);
    setError('');
    setInfo('');
    setPassword('');
    setShowPassword(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isBusy) return;

    setError('');
    setInfo('');

    const cleanEmail = email.trim();
    const cleanName = fullName.trim();

    if (isSignup && !cleanName) {
      setError('Enter your full name.');
      return;
    }
    if (!cleanEmail) {
      setError('Enter your email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    if (isSignup && password.length < 6) {
      setError('Use a password with at least 6 characters.');
      return;
    }

    setBusy('email');
    try {
      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { full_name: cleanName } },
        });

        if (signUpError) throw signUpError;

        if (data?.session) {
          // Email confirmation is off: the user is signed in and the profile loads automatically.
          updateAuthenticatedUser(data.session.user);
          setPassword('');
        } else if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setError('An account with this email already exists. Switch to Login instead.');
        } else {
          setInfo(
            `We sent a confirmation link to ${cleanEmail}. Open it to activate your account, then come back and log in.`
          );
          setPassword('');
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (signInError) throw signInError;

        if (data?.session) {
          updateAuthenticatedUser(data.session.user);
          setPassword('');
        }
      }
    } catch (err) {
      setError(safeAuthErrorMessage(err, isSignup ? 'sign-up' : 'sign-in'));
    } finally {
      setBusy('');
    }
  }

  async function handleOAuth(provider) {
    if (isBusy) return;

    const localDevelopmentHost = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
    if (window.location.protocol !== 'https:' && !localDevelopmentHost) {
      setError('Sign-in requires a secure HTTPS page. Open the academy using its HTTPS address.');
      return;
    }

    setError('');
    setInfo('');
    setBusy(provider);

    try {
      try {
        window.sessionStorage.setItem(OAUTH_DASHBOARD_HANDOFF_KEY, 'pending');
      } catch {
        // The OAuth callback URL is also checked on the landing route when storage is unavailable.
      }
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin },
      });
      if (oauthError) throw oauthError;
      // On success the browser redirects to the provider, so keep the buttons disabled.
    } catch (err) {
      try {
        window.sessionStorage.removeItem(OAUTH_DASHBOARD_HANDOFF_KEY);
      } catch {
        // Ignore storage errors; the sign-in error remains visible below.
      }
      setError(safeAuthErrorMessage(err, 'oauth'));
      setBusy('');
    }
  }

  async function handleSignOut() {
    if (isBusy) return;

    setError('');
    setInfo('');
    setBusy('signout');

    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      updateAuthenticatedUser(null);
      clearLoadedProfile(setProfileState);
      setPassword('');
      if (['/teacher', '/faculty', '/student'].includes(window.location.pathname.replace(/\/+$/, '') || '/')) {
        window.location.assign('/');
      }
    } catch (err) {
      setError(safeAuthErrorMessage(err, 'sign-out'));
    } finally {
      setBusy('');
    }
  }

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || '';
  const matchingProfile = Boolean(userId && profile?.id === userId);
  const roleKey = resolveAccountRole(user, matchingProfile ? profile : null);
  const trustedRole = getTrustedStaffRole(user);
  const resolvedProfile = matchingProfile
    ? { ...profile, role: roleKey || profile.role }
    : trustedRole && roleKey === trustedRole
      ? {
        id: userId,
        full_name: displayName,
        email: user?.email || '',
        role: trustedRole,
        identity_fallback: true,
      }
      : null;
  const isAdministrator = roleKey === 'admin' || roleKey === 'administrator';
  const isTeacher = roleKey === 'teacher';
  const isStudent = roleKey === 'student';
  const hasKnownRole = Object.prototype.hasOwnProperty.call(ROLE_LABELS, roleKey);
  const roleLabel = hasKnownRole ? ROLE_LABELS[roleKey] : profile?.role || 'No role assigned';
  const isCurrentUserProfile = Boolean(userId && (matchingProfile || (!profile && resolvedProfile?.id === userId)));

  useEffect(() => {
    void preloadRoleDashboard(roleKey).catch(() => {});
  }, [roleKey]);

  if (authReady && user && !profileLoading && resolvedProfile && isCurrentUserProfile && isAdministrator) {
    return (
      <DashboardErrorBoundary
        onSignOut={handleSignOut}
        isSigningOut={busy === 'signout'}
        signOutError={busy === 'signout' ? '' : error}
      >
        <AdminDashboard
          user={user}
          profile={resolvedProfile}
          onSignOut={handleSignOut}
          isSigningOut={busy === 'signout'}
          signOutError={busy === 'signout' ? '' : error}
        />
      </DashboardErrorBoundary>
    );
  }

  if (authReady && user && !profileLoading && resolvedProfile && isCurrentUserProfile && isTeacher) {
    return (
      <DashboardErrorBoundary
        onSignOut={handleSignOut}
        isSigningOut={busy === 'signout'}
        signOutError={busy === 'signout' ? '' : error}
      >
        <TeacherDashboard
          user={user}
          profile={resolvedProfile}
          onSignOut={handleSignOut}
          isSigningOut={busy === 'signout'}
          signOutError={busy === 'signout' ? '' : error}
        />
      </DashboardErrorBoundary>
    );
  }

  if (authReady && user && !profileLoading && resolvedProfile && isCurrentUserProfile && isStudent) {
    return (
      <DashboardErrorBoundary
        onSignOut={handleSignOut}
        isSigningOut={busy === 'signout'}
        signOutError={busy === 'signout' ? '' : error}
      >
        <StudentDashboard
          user={user}
          profile={resolvedProfile}
          onSignOut={handleSignOut}
          isSigningOut={busy === 'signout'}
          signOutError={busy === 'signout' ? '' : error}
        />
      </DashboardErrorBoundary>
    );
  }

  return (
    <div className="oa-page">
      <style>{styles}</style>
      <ThemeToggle compact className="fixed right-4 top-4 z-50" />

      <main className="oa-card">
        <header className="oa-header">
          <img className="oa-logo" src={logo} alt="Oxford Computer Center Nushki crest" />
          <h1 className="oa-title">Oxford Computer Center Nushki</h1>
        </header>

        {!authReady ? (
          <p className="oa-muted oa-center" role="status">
            Checking your session...
          </p>
        ) : user ? (
          <section className="oa-account" aria-live="polite">
            {profileLoading ? (
              <>
                <p className="oa-muted oa-center" role="status">
                  Loading your profile...
                </p>
                <button type="button" className="oa-btn oa-btn-primary" onClick={handleSignOut} disabled={isBusy}>
                  {busy === 'signout' ? 'Signing out...' : 'Sign out'}
                </button>
              </>
            ) : profile && isCurrentUserProfile && hasKnownRole ? (
              <>
                <p className="oa-subtitle">You are signed in</p>

                <dl className="oa-profile">
                  <div className="oa-profile-row">
                    <dt>Name</dt>
                    <dd>{displayName}</dd>
                  </div>
                  <div className="oa-profile-row">
                    <dt>Role</dt>
                    <dd>
                      <span className={`oa-role oa-role-${roleKey}`}>{roleLabel}</span>
                    </dd>
                  </div>
                </dl>

                {error && (
                  <div className="oa-alert oa-alert-error" role="alert">
                    {error}
                  </div>
                )}

                <button type="button" className="oa-btn oa-btn-primary" onClick={handleSignOut} disabled={isBusy}>
                  {busy === 'signout' ? 'Signing out...' : 'Sign out'}
                </button>
              </>
            ) : (
              <>
                <p className="oa-subtitle">We couldn’t load your account</p>
                <p className="oa-muted oa-center">
                  {profileError || (profile && !isCurrentUserProfile
                    ? 'The loaded profile did not match this signed-in account. Please try again or log out.'
                    : 'Your profile is missing a supported role. Please try again or log out.')}
                </p>

                {error && (
                  <div className="oa-alert oa-alert-error" role="alert">
                    {error}
                  </div>
                )}

                <div className="oa-recovery-actions">
                  <button
                    type="button"
                    className="oa-btn oa-btn-primary"
                    onClick={() => {
                      clearLoadedProfile(setProfileState);
                      setProfileRetry((attempt) => attempt + 1);
                    }}
                    disabled={isBusy}
                  >
                    Try again
                  </button>
                  <button type="button" className="oa-btn oa-btn-social" onClick={handleSignOut} disabled={isBusy}>
                    {busy === 'signout' ? 'Logging out...' : 'Logout'}
                  </button>
                </div>
              </>
            )}
          </section>
        ) : (
          <>
            <p className="oa-subtitle">
              {isSignup ? 'Create your account' : 'Log in to your account'}
            </p>

            <div className="oa-tabs" role="tablist" aria-label="Choose login or sign up">
              <button
                type="button"
                role="tab"
                id="tab-login"
                aria-selected={!isSignup}
                aria-controls="auth-panel"
                className={`oa-tab ${!isSignup ? 'is-active' : ''}`}
                onClick={() => switchMode('login')}
                disabled={isBusy}
              >
                Login
              </button>
              <button
                type="button"
                role="tab"
                id="tab-signup"
                aria-selected={isSignup}
                aria-controls="auth-panel"
                className={`oa-tab ${isSignup ? 'is-active' : ''}`}
                onClick={() => switchMode('signup')}
                disabled={isBusy}
              >
                Sign Up
              </button>
            </div>

            <form
              id="auth-panel"
              role="tabpanel"
              aria-labelledby={isSignup ? 'tab-signup' : 'tab-login'}
              className="oa-form"
              onSubmit={handleSubmit}
              noValidate
            >
              {isSignup && (
                <div className="oa-field">
                  <label htmlFor="full-name">Full name</label>
                  <input
                    id="full-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={isBusy}
                    placeholder="Your full name"
                  />
                </div>
              )}

              <div className="oa-field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isBusy}
                  placeholder="you@example.com"
                />
              </div>

              <div className="oa-field">
                <label htmlFor="password">Password</label>
                <div className="oa-password">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isBusy}
                    placeholder={isSignup ? 'At least 6 characters' : 'Your password'}
                  />
                  <button
                    type="button"
                    className="oa-toggle"
                    onClick={() => setShowPassword((s) => !s)}
                    disabled={isBusy}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div aria-live="polite">
                {error && (
                  <div className="oa-alert oa-alert-error" role="alert">
                    {error}
                  </div>
                )}
                {info && (
                  <div className="oa-alert oa-alert-info" role="status">
                    {info}
                  </div>
                )}
              </div>

              <button type="submit" className="oa-btn oa-btn-primary" disabled={isBusy}>
                {busy === 'email'
                  ? isSignup
                    ? 'Creating account...'
                    : 'Logging in...'
                  : isSignup
                  ? 'Create account'
                  : 'Log in'}
              </button>
            </form>

            <div className="oa-divider" role="separator">
              <span>or</span>
            </div>

            <div className="oa-social">
              <button
                type="button"
                className="oa-btn oa-btn-social"
                onClick={() => handleOAuth('google')}
                disabled={isBusy}
              >
                <GoogleIcon />
                {busy === 'google' ? 'Redirecting...' : 'Continue with Google'}
              </button>
              <button
                type="button"
                className="oa-btn oa-btn-social"
                onClick={() => handleOAuth('facebook')}
                disabled={isBusy}
              >
                <FacebookIcon />
                {busy === 'facebook' ? 'Redirecting...' : 'Continue with Facebook'}
              </button>
            </div>
            <a className="oa-home-link" href="/">← Back to Website</a>
          </>
        )}
      </main>
    </div>
  );
}

const styles = `
.oa-page {
  --navy: #0a1f5c;
  --navy-deep: #06133a;
  --blue: #1d4ed8;
  --gold: #f2b705;
  --gold-soft: #fff6d6;
  --ink: #14213d;
  --muted: #5b6785;
  --line: #d9dfec;
  --danger: #b42318;
  --danger-bg: #fdecea;
  --ok-bg: #e8f1ff;

  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  padding: clamp(10px, 2vh, 24px) clamp(14px, 3vw, 40px);
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  color: var(--ink);
  background:
    radial-gradient(1200px 600px at 50% -10%, #1b3a97 0%, transparent 60%),
    linear-gradient(180deg, var(--navy) 0%, var(--navy-deep) 100%);
  background-attachment: fixed;
}

.oa-page *, .oa-page *::before, .oa-page *::after { box-sizing: border-box; }

/* margin:auto centers the card when there is room and lets the page scroll
   normally when there is not, so nothing is ever clipped at the top. */
.oa-card {
  width: 100%;
  max-width: 440px;
  margin: auto;
  background: #ffffff;
  border-radius: 20px;
  padding: clamp(18px, 3vh, 28px);
  border-top: 5px solid var(--gold);
  box-shadow: 0 24px 60px rgba(2, 8, 30, 0.45);
}

.oa-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.oa-logo {
  display: block;
  width: clamp(90px, 15vh, 136px);
  height: clamp(90px, 15vh, 136px);
  margin-top: -10px;
  max-width: 100%;
  object-fit: contain;
  filter: drop-shadow(0 6px 10px rgba(6, 19, 58, 0.25));
}

.oa-title {
  margin: 0;
  text-align: center;
  font-size: clamp(1.25rem, 4.5vw, 1.6rem);
  line-height: 1.25;
  letter-spacing: 0.01em;
  color: var(--navy);
}

.oa-subtitle {
  margin: 2px 0 12px;
  text-align: center;
  font-size: 0.95rem;
  color: var(--muted);
}

.oa-muted { color: var(--muted); }
.oa-center { text-align: center; margin: 16px 0 8px; }

.oa-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  margin-bottom: 12px;
  background: #eef1f8;
  border-radius: 12px;
}

.oa-tab {
  appearance: none;
  border: 0;
  padding: 8px 12px;
  border-radius: 9px;
  background: transparent;
  color: var(--muted);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.oa-tab.is-active {
  background: #ffffff;
  color: var(--navy);
  box-shadow: 0 1px 3px rgba(10, 31, 92, 0.18);
}

.oa-tab:disabled { cursor: not-allowed; opacity: 0.6; }

.oa-form { display: flex; flex-direction: column; gap: 10px; }

.oa-field { display: flex; flex-direction: column; gap: 4px; }

.oa-field label {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--ink);
}

/* 16px font size stops iOS Safari from zooming the page when an input is focused. */
.oa-field input {
  width: 100%;
  padding: 9px 12px;
  font: inherit;
  font-size: 16px;
  color: var(--ink);
  background: #ffffff;
  border: 1.5px solid var(--line);
  border-radius: 10px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.oa-field input::placeholder { color: #98a2b8; }

.oa-field input:focus {
  outline: none;
  border-color: var(--blue);
  box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.18);
}

.oa-field input:disabled { background: #f4f6fb; cursor: not-allowed; }

.oa-password { position: relative; }
.oa-password input { padding-right: 68px; }

.oa-toggle {
  position: absolute;
  top: 50%;
  right: 8px;
  transform: translateY(-50%);
  appearance: none;
  border: 0;
  background: transparent;
  padding: 8px 10px;
  border-radius: 6px;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--blue);
  cursor: pointer;
}

.oa-toggle:disabled { color: var(--muted); cursor: not-allowed; }

.oa-alert {
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 0.875rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.oa-alert + .oa-alert { margin-top: 8px; }
.oa-account .oa-alert { margin-bottom: 14px; }
.oa-alert-error { background: var(--danger-bg); color: var(--danger); border: 1px solid #f5c2bd; }
.oa-alert-info { background: var(--ok-bg); color: #163a8a; border: 1px solid #bcd3fb; }

.oa-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 44px;
  padding: 9px 14px;
  font: inherit;
  font-weight: 600;
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, transform 0.05s ease, opacity 0.15s ease;
}

.oa-btn:active:not(:disabled) { transform: translateY(1px); }
.oa-btn:disabled { opacity: 0.6; cursor: not-allowed; }

.oa-btn-primary {
  border: 0;
  color: #ffffff;
  background: var(--navy);
}

.oa-btn-primary:hover:not(:disabled) { background: #11308a; }

.oa-btn-social {
  color: var(--ink);
  background: #ffffff;
  border: 1.5px solid var(--line);
}

.oa-recovery-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.oa-btn-social:hover:not(:disabled) { background: #f6f8fd; border-color: #c3cce2; }

.oa-btn:focus-visible,
.oa-tab:focus-visible,
.oa-toggle:focus-visible {
  outline: 3px solid var(--gold);
  outline-offset: 2px;
}

.oa-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 12px 0;
  color: var(--muted);
  font-size: 0.85rem;
}

.oa-divider::before,
.oa-divider::after {
  content: "";
  flex: 1;
  height: 1px;
  background: var(--line);
}

.oa-social { display: flex; flex-direction: column; gap: 8px; }

.oa-home-link {
  display: block;
  margin-top: 14px;
  color: var(--blue);
  text-align: center;
  font-size: 0.875rem;
  font-weight: 700;
  text-decoration: none;
}
.oa-home-link:hover { text-decoration: underline; }

.oa-profile {
  margin: 0 0 20px;
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow: hidden;
}

.oa-profile-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 13px 16px;
}

.oa-profile-row + .oa-profile-row { border-top: 1px solid var(--line); }
.oa-profile dt { font-size: 0.85rem; color: var(--muted); }
.oa-profile dd { margin: 0; font-weight: 600; text-align: right; overflow-wrap: anywhere; }

.oa-role {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 700;
  background: #eef1f8;
  color: var(--navy);
}

.oa-role-admin { background: var(--gold-soft); color: #7a5700; }
.oa-role-teacher { background: #e3f2ec; color: #136041; }
.oa-role-student { background: var(--ok-bg); color: #163a8a; }

/* Small phones */
@media (max-width: 380px) {
  .oa-page { padding: 12px; }
  .oa-card { border-radius: 16px; }
  .oa-profile-row { flex-direction: column; align-items: flex-start; gap: 4px; }
  .oa-profile dd { text-align: left; }
  .oa-recovery-actions { grid-template-columns: 1fr; }
}

/* Short screens such as phones in landscape: put the logo beside the title. */
@media (max-height: 520px) and (orientation: landscape) {
  .oa-header { flex-direction: row; justify-content: center; text-align: left; }
  .oa-logo { width: 72px; }
}

/* Tablets and desktops */
@media (min-width: 768px) {
  .oa-card { max-width: 480px; }
}

@media (min-height: 740px) {
  .oa-logo { width: clamp(108px, 14vh, 142px); height: clamp(108px, 14vh, 142px); }
}

@media (max-height: 760px) and (min-width: 600px) {
  .oa-page { padding-top: 10px; padding-bottom: 10px; }
  .oa-card { padding: 16px 26px; }
  .oa-header { gap: 5px; margin-bottom: 2px; }
  .oa-logo { width: 112px; height: 112px; }
  .oa-title { font-size: 1.32rem; }
  .oa-subtitle { margin-bottom: 8px; font-size: 0.88rem; }
  .oa-tabs { margin-bottom: 8px; }
  .oa-form { gap: 7px; }
  .oa-field { gap: 3px; }
  .oa-field label { font-size: 0.8rem; }
  .oa-field input { padding-top: 7px; padding-bottom: 7px; }
  .oa-btn { min-height: 40px; padding-top: 7px; padding-bottom: 7px; }
  .oa-divider { margin: 8px 0; }
  .oa-social { gap: 6px; }
  .oa-home-link { margin-top: 8px; }
}

@media (max-height: 760px) and (max-width: 599px) {
  .oa-page { padding-top: 8px; padding-bottom: 8px; }
  .oa-card { padding: 16px 18px; }
  .oa-header { gap: 4px; margin-bottom: 2px; }
  .oa-logo { width: 96px; height: 96px; }
  .oa-title { font-size: 1.22rem; }
  .oa-subtitle { margin-bottom: 8px; font-size: 0.88rem; }
  .oa-tabs { margin-bottom: 8px; }
  .oa-form { gap: 7px; }
  .oa-field { gap: 3px; }
  .oa-field label { font-size: 0.8rem; }
  .oa-field input { padding-top: 7px; padding-bottom: 7px; }
  .oa-btn { min-height: 40px; padding-top: 7px; padding-bottom: 7px; }
  .oa-divider { margin: 8px 0; }
  .oa-social { gap: 6px; }
  .oa-home-link { margin-top: 8px; }
}

@media (max-height: 640px) {
  .oa-page { padding-top: 6px; padding-bottom: 6px; }
  .oa-card { padding: 10px 22px; border-top-width: 4px; }
  .oa-header { gap: 2px; margin-bottom: 0; }
  .oa-logo { width: 76px; height: 76px; margin-top: -6px; }
  .oa-title { font-size: 1.15rem; }
  .oa-subtitle { margin: 0 0 5px; font-size: 0.82rem; }
  .oa-tabs { padding: 3px; margin-bottom: 6px; }
  .oa-tab { padding-top: 6px; padding-bottom: 6px; }
  .oa-form { gap: 5px; }
  .oa-field { gap: 2px; }
  .oa-field label { font-size: 0.76rem; }
  .oa-field input { padding-top: 5px; padding-bottom: 5px; }
  .oa-btn { min-height: 36px; padding-top: 5px; padding-bottom: 5px; }
  .oa-divider { margin: 5px 0; }
  .oa-social { gap: 4px; }
  .oa-home-link { margin-top: 5px; font-size: 0.8rem; }
}

/* The saved portal theme is also applied on the standalone auth route. */
html.dark-theme .oa-page {
  --ink: #e2e8f0;
  --muted: #a8b7ca;
  --line: #34465e;
  --danger: #fecaca;
  --danger-bg: #3b1d2b;
  --ok-bg: #102d42;
  background:
    radial-gradient(1000px 560px at 50% -12%, #12396a 0%, transparent 64%),
    linear-gradient(180deg, #071b35 0%, #030b18 100%);
}

html.dark-theme .oa-card { color: #e2e8f0; background: #0b1b30; }
html.dark-theme .oa-title { color: #f8fafc; }
html.dark-theme .oa-subtitle,
html.dark-theme .oa-muted,
html.dark-theme .oa-profile dt { color: #b6c4d6; }
html.dark-theme .oa-tabs { background: #09182b; }
html.dark-theme .oa-tab { color: #a8b7ca; }
html.dark-theme .oa-tab.is-active { color: #f8fafc; background: #17304d; box-shadow: 0 1px 3px rgb(0 0 0 / 35%); }
html.dark-theme .oa-field label { color: #e2e8f0; }
html.dark-theme .oa-field input { color: #f8fafc; background: #09182b; border-color: #34465e; }
html.dark-theme .oa-field input::placeholder { color: #91a3bb; }
html.dark-theme .oa-field input:disabled { background: #14243a; }
html.dark-theme .oa-toggle,
html.dark-theme .oa-home-link { color: #7dd3fc; }
html.dark-theme .oa-btn-social { color: #e2e8f0; background: #10243b; border-color: #34465e; }
html.dark-theme .oa-btn-social:hover:not(:disabled) { background: #17304d; border-color: #54708d; }
html.dark-theme .oa-profile { border-color: #34465e; }
html.dark-theme .oa-profile-row + .oa-profile-row { border-color: #34465e; }
html.dark-theme .oa-role { color: #e2e8f0; background: #1c3049; }
html.dark-theme .oa-role-admin { color: #fde68a; background: #3b2b12; }
html.dark-theme .oa-role-teacher { color: #a7f3d0; background: #10382f; }
html.dark-theme .oa-role-student { color: #bae6fd; background: #102d42; }
html.dark-theme .oa-alert-error { color: #fecaca; background: #3b1d2b; border-color: #713344; }
html.dark-theme .oa-alert-info { color: #bae6fd; background: #102d42; border-color: #15516a; }

html.dark-theme .oa-btn:focus-visible,
html.dark-theme .oa-tab:focus-visible,
html.dark-theme .oa-toggle:focus-visible {
  outline-color: #38bdf8;
}

@media (prefers-reduced-motion: reduce) {
  .oa-page * { transition: none !important; }
}
`;
