import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import Home from './pages/Home'
import Login from './pages/Login'

const ROLE_LABELS = {
  admin: 'Administrator',
  teacher: 'Teacher',
  student: 'Student',
}

function getPath() {
  return window.location.pathname.replace(/\/+$/, '') || '/'
}

function App() {
  const [path, setPath] = useState(getPath)
  const [authReady, setAuthReady] = useState(false)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileLoadedUserId, setProfileLoadedUserId] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [profileAttempt, setProfileAttempt] = useState(0)
  const [adminCounts, setAdminCounts] = useState(null)
  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    let active = true
    let authEventReceived = false

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventReceived = true
      if (!active) return
      setUser(session?.user ?? null)
      setAuthReady(true)
    })

    supabase.auth.getSession().then(({ data }) => {
      if (!active || authEventReceived) return
      setUser(data?.session?.user ?? null)
      setAuthReady(true)
    }).catch(() => {
      if (!active || authEventReceived) return
      setUser(null)
      setAuthReady(true)
    })

    const handlePopState = () => setPath(getPath())
    window.addEventListener('popstate', handlePopState)

    return () => {
      active = false
      authListener?.subscription?.unsubscribe()
      window.removeEventListener('popstate', handlePopState)
    }
  }, [])

  useEffect(() => {
    if (!user?.id) {
      setProfile(null)
      setProfileError('')
      setProfileLoading(false)
      setProfileLoadedUserId(null)
      return undefined
    }

    let cancelled = false
    setProfileLoading(true)
    setProfileError('')

    supabase
      .from('profiles')
      .select('id, full_name, role')
      .eq('id', user.id)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          setProfile(null)
          setProfileError(
            error.code === 'PGRST116'
              ? 'Your profile is missing. Try again in a moment or contact the school office.'
              : `Could not load your profile: ${error.message}`
          )
        } else {
          setProfile(data)
        }
        setProfileLoadedUserId(user.id)
        setProfileLoading(false)
      })
      .catch((error) => {
        if (cancelled) return
        setProfile(null)
        setProfileError(`Could not load your profile: ${error?.message || 'Please try again.'}`)
        setProfileLoadedUserId(user.id)
        setProfileLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [user?.id, profileAttempt])

  const role = profile?.role ? String(profile.role).trim().toLowerCase() : ''
  const hasKnownRole = Object.prototype.hasOwnProperty.call(ROLE_LABELS, role)

  function retryProfile() {
    setProfileLoading(true)
    setProfileAttempt((attempt) => attempt + 1)
  }

  useEffect(() => {
    if (role !== 'admin') {
      setAdminCounts(null)
      return undefined
    }

    let cancelled = false
    setAdminCounts(null)

    async function loadAdminCounts() {
      const countProfiles = async (profileRole) => {
        const { count, error } = await supabase
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', profileRole)
        return error ? null : count
      }

      const countCourses = async () => {
        const { count, error } = await supabase
          .from('courses')
          .select('id', { count: 'exact', head: true })
        return error ? null : count
      }

      const [students, teachers, courses] = await Promise.all([
        countProfiles('student'),
        countProfiles('teacher'),
        countCourses(),
      ])
      if (!cancelled) setAdminCounts({ students, teachers, courses })
    }

    loadAdminCounts().catch(() => {
      if (!cancelled) setAdminCounts({ students: null, teachers: null, courses: null })
    })

    return () => {
      cancelled = true
    }
  }, [role])

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    setLogoutError('')

    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      window.history.replaceState(null, '', '/')
      setPath('/')
      setUser(null)
      setProfile(null)
      setProfileError('')
      setLogoutError('')
    } catch (error) {
      setLogoutError(error?.message || 'Could not log out. Please try again.')
    } finally {
      setLoggingOut(false)
    }
  }

  if (!authReady) return <LoadingScreen message="Checking your session…" />

  if (user) {
    if (profileLoading || profileLoadedUserId !== user.id) return <LoadingScreen message="Loading your profile…" />

    if (!profile || !hasKnownRole) {
      return (
        <RecoveryScreen
          message={profileError || `Your account role${profile?.role ? ` “${profile.role}”` : ''} is not supported yet.`}
          onRetry={retryProfile}
          onLogout={handleLogout}
          loggingOut={loggingOut}
          error={logoutError}
        />
      )
    }

    const dashboardProps = {
      profile,
      user,
      onLogout: handleLogout,
      loggingOut,
      logoutError,
    }

    if (role === 'admin') return <AdminDashboard {...dashboardProps} counts={adminCounts} />
    if (role === 'teacher') return <TeacherDashboard {...dashboardProps} />
    return <StudentDashboard {...dashboardProps} />
  }

  const queryMode = new URLSearchParams(window.location.search).get('mode')
  const signupRoute = path === '/signup' || queryMode === 'signup'

  if (path === '/' && !signupRoute) return <Home />
  if (path === '/home' && !signupRoute) return <Home />

  return <AuthScreen initialMode={signupRoute ? 'signup' : 'login'} />
}

function LoadingScreen({ message }) {
  return (
    <div className="oa-app-loading">
      <style>{appStyles}</style>
      <span className="oa-app-spinner" aria-hidden="true" />
      <p role="status">{message}</p>
    </div>
  )
}

function AuthScreen({ initialMode }) {
  return (
    <div className="auth-wrap">
      <style>{appStyles}</style>
      <a className="oa-back-link" href="/">← Back to Website</a>
      <Login initialMode={initialMode} />
    </div>
  )
}

function DashboardFrame({ profile, user, onLogout, loggingOut, logoutError, children }) {
  const name = profile.full_name || user.email || 'Welcome'

  return (
    <div className="oa-dashboard">
      <style>{appStyles}</style>
      <header className="oa-dashboard-header">
        <a className="oa-dashboard-brand" href="/" aria-label="Oxford Computer Center Nushki">
          <span className="oa-dashboard-logo">O</span>
          <span>Oxford Computer Center<small>Nushki</small></span>
        </a>
        <div className="oa-dashboard-user">
          <span className="oa-avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
          <span className="oa-user-name">{name}</span>
          <button className="oa-logout-button" type="button" onClick={onLogout} disabled={loggingOut}>
            {loggingOut ? 'Logging out…' : 'Logout'}
          </button>
        </div>
      </header>
      <main className="oa-dashboard-main">
        {logoutError && <p className="oa-dashboard-error" role="alert">{logoutError}</p>}
        {children}
      </main>
    </div>
  )
}

function AdminDashboard({ profile, user, onLogout, loggingOut, logoutError, counts }) {
  const name = profile.full_name || 'Administrator'
  return (
    <DashboardFrame {...{ profile, user, onLogout, loggingOut, logoutError }}>
      <div className="oa-dashboard-heading">
        <div><p className="oa-dashboard-kicker">ADMINISTRATION</p><h1>Admin Dashboard</h1><p>Welcome back, {name}.</p></div>
        <span className="oa-role-pill">Administrator</span>
      </div>

      <section className="oa-stat-grid" aria-label="School overview">
        <StatCard id="students" label="Students" value={formatCount(counts?.students)} detail="Student profiles" tone="blue" />
        <StatCard id="teachers" label="Teachers" value={formatCount(counts?.teachers)} detail="Teacher profiles" tone="green" />
        <StatCard id="courses" label="Courses" value={formatCount(counts?.courses)} detail={counts?.courses == null ? 'Course records unavailable' : 'Total courses'} tone="gold" />
      </section>

      <section className="oa-panel">
        <div className="oa-panel-heading"><div><p className="oa-dashboard-kicker">SHORTCUTS</p><h2>Quick Actions</h2></div></div>
        <div className="oa-quick-actions">
          <a href="#students"><span className="oa-action-icon">S</span><span><strong>Students</strong><small>View student overview</small></span><b aria-hidden="true">→</b></a>
          <a href="#teachers"><span className="oa-action-icon">T</span><span><strong>Teachers</strong><small>View teacher overview</small></span><b aria-hidden="true">→</b></a>
          <a href="#courses"><span className="oa-action-icon">C</span><span><strong>Courses</strong><small>Course summary</small></span><b aria-hidden="true">→</b></a>
        </div>
      </section>
      {(counts?.students == null || counts?.teachers == null || counts?.courses == null) && (
        <p className="oa-dashboard-note">Some totals are unavailable. Check that your profile and course data access policies allow the admin role to read these records.</p>
      )}
    </DashboardFrame>
  )
}

function TeacherDashboard({ profile, user, onLogout, loggingOut, logoutError }) {
  const name = profile.full_name || 'Teacher'
  return (
    <DashboardFrame {...{ profile, user, onLogout, loggingOut, logoutError }}>
      <div className="oa-dashboard-heading">
        <div><p className="oa-dashboard-kicker">TEACHING</p><h1>Teacher Dashboard</h1><p>Welcome back, {name}.</p></div>
        <span className="oa-role-pill">Teacher</span>
      </div>

      <section className="oa-stat-grid" aria-label="Teaching overview">
        <StatCard label="Assigned Courses" value="—" detail="Course assignments not connected" tone="blue" />
        <StatCard label="Students" value="—" detail="Class roster not connected" tone="green" />
        <StatCard label="Attendance" value="—" detail="Attendance records not connected" tone="gold" />
      </section>

      <section className="oa-panel">
        <div className="oa-panel-heading"><div><p className="oa-dashboard-kicker">YOUR CLASSES</p><h2>Assigned Courses</h2></div></div>
        <EmptyState title="Course assignments will appear here" detail="Connect your course and teacher assignment data to show class details." />
      </section>
      <section className="oa-panel">
        <div className="oa-panel-heading"><div><p className="oa-dashboard-kicker">CLASS OVERVIEW</p><h2>Student Attendance &amp; Progress</h2></div></div>
        <div className="oa-overview-placeholder">
          <div><span className="oa-placeholder-icon">✓</span><strong>Attendance overview</strong><p>Attendance summaries will appear when class records are available.</p></div>
          <div><span className="oa-placeholder-icon">↗</span><strong>Student progress</strong><p>Progress summaries will appear when learning records are available.</p></div>
        </div>
      </section>
    </DashboardFrame>
  )
}

function StudentDashboard({ profile, user, onLogout, loggingOut, logoutError }) {
  const name = profile.full_name || user.email || 'Student'
  return (
    <DashboardFrame {...{ profile, user, onLogout, loggingOut, logoutError }}>
      <div className="oa-dashboard-heading">
        <div><p className="oa-dashboard-kicker">YOUR LEARNING</p><h1>Student Dashboard</h1><p>Welcome, {name}.</p></div>
        <span className="oa-role-pill">Student</span>
      </div>

      <section className="oa-student-grid">
        <div className="oa-panel oa-profile-panel">
          <div className="oa-panel-heading"><div><p className="oa-dashboard-kicker">ACCOUNT</p><h2>Profile Information</h2></div></div>
          <dl className="oa-student-profile">
            <div><dt>Full name</dt><dd>{profile.full_name || 'Not provided'}</dd></div>
            <div><dt>Email</dt><dd>{user.email || 'Not available'}</dd></div>
            <div><dt>Role</dt><dd>Student</dd></div>
          </dl>
        </div>
        <div className="oa-panel oa-progress-panel">
          <div className="oa-panel-heading"><div><p className="oa-dashboard-kicker">PROGRESS</p><h2>Learning Progress</h2></div></div>
          <div className="oa-progress-empty"><span>—</span><p>Progress will show when course records are available.</p></div>
        </div>
      </section>
      <section className="oa-panel">
        <div className="oa-panel-heading"><div><p className="oa-dashboard-kicker">YOUR STUDIES</p><h2>Enrolled Courses</h2></div></div>
        <EmptyState title="Your courses will appear here" detail="Connect enrollment data to see your courses and class details." />
      </section>
    </DashboardFrame>
  )
}

function StatCard({ id, label, value, detail, tone }) {
  return (
    <article className={`oa-stat-card oa-stat-${tone}`} id={id}>
      <p>{label}</p><strong>{value}</strong><span>{detail}</span>
    </article>
  )
}

function EmptyState({ title, detail }) {
  return <div className="oa-empty-state"><span aria-hidden="true">＋</span><div><strong>{title}</strong><p>{detail}</p></div></div>
}

function RecoveryScreen({ message, onRetry, onLogout, loggingOut, error }) {
  return (
    <main className="oa-recovery-page">
      <style>{appStyles}</style>
      <section className="oa-recovery-card">
        <span className="oa-recovery-mark" aria-hidden="true">!</span>
        <p className="oa-dashboard-kicker">ACCOUNT SETUP</p>
        <h1>We couldn’t load your dashboard</h1>
        <p>{message}</p>
        {error && <p className="oa-dashboard-error" role="alert">{error}</p>}
        <div className="oa-recovery-buttons">
          <button className="oa-primary-button" type="button" onClick={onRetry}>Try again</button>
          <button className="oa-secondary-button" type="button" onClick={onLogout} disabled={loggingOut}>
            {loggingOut ? 'Logging out…' : 'Logout'}
          </button>
        </div>
      </section>
    </main>
  )
}

function formatCount(value) {
  return Number.isInteger(value) ? value.toLocaleString() : '—'
}

const appStyles = `
.oa-app-loading, .oa-recovery-page { min-height: 100vh; display: grid; place-items: center; padding: 24px; background: #f4f6fb; color: #14213d; font-family: "Segoe UI", system-ui, sans-serif; }
.oa-app-loading { align-content: center; gap: 14px; }
.oa-app-loading p { margin: 0; color: #66728d; }
.oa-app-spinner { width: 32px; height: 32px; border: 3px solid #dbe3f4; border-top-color: #1d4ed8; border-radius: 50%; animation: oa-spin .8s linear infinite; }
@keyframes oa-spin { to { transform: rotate(360deg); } }
.auth-wrap { min-height: 100vh; background: #06133a; }
.oa-back-link { height: 56px; display: flex; align-items: center; width: min(1160px, calc(100% - 40px)); margin: 0 auto; color: #fff; font: 600 .94rem "Segoe UI", system-ui, sans-serif; text-decoration: none; }
.oa-back-link:hover { color: #f2b705; }
.oa-dashboard { --dash-navy: #0a1f5c; --dash-muted: #66728d; --dash-line: #e4e9f2; min-height: 100vh; background: #f5f7fb; color: #14213d; font-family: "Segoe UI", system-ui, sans-serif; }
.oa-dashboard *, .oa-recovery-page * { box-sizing: border-box; }
.oa-dashboard-header { min-height: 76px; display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 12px max(24px, calc((100vw - 1160px) / 2)); background: #fff; border-bottom: 1px solid var(--dash-line); }
.oa-dashboard-brand { display: flex; align-items: center; gap: 11px; color: var(--dash-navy); font-size: .92rem; font-weight: 750; text-decoration: none; }
.oa-dashboard-brand small { display: block; margin-top: 2px; color: #7a849a; font-size: .75rem; font-weight: 600; }
.oa-dashboard-logo { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 13px; color: #fff; background: linear-gradient(145deg, #193d9b, #071744); font-size: 1.2rem; font-weight: 800; }
.oa-dashboard-user { display: flex; align-items: center; gap: 12px; }
.oa-avatar { width: 36px; height: 36px; display: grid; place-items: center; border-radius: 50%; color: var(--dash-navy); background: #e9efff; font-weight: 750; }
.oa-user-name { max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .9rem; font-weight: 650; }
.oa-logout-button, .oa-primary-button, .oa-secondary-button { min-height: 40px; padding: 9px 15px; border-radius: 9px; font: 650 .88rem "Segoe UI", system-ui, sans-serif; cursor: pointer; }
.oa-logout-button { border: 1px solid #d8dfeb; background: #fff; color: var(--dash-navy); }
.oa-logout-button:hover { background: #f4f6fb; }
.oa-logout-button:disabled, .oa-primary-button:disabled, .oa-secondary-button:disabled { opacity: .6; cursor: wait; }
.oa-dashboard-main { width: min(1120px, calc(100% - 48px)); margin: 0 auto; padding: 42px 0 64px; }
.oa-dashboard-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; margin-bottom: 28px; }
.oa-dashboard-heading h1 { margin: 0; color: var(--dash-navy); font-size: clamp(1.85rem, 4vw, 2.5rem); letter-spacing: -.035em; line-height: 1.15; }
.oa-dashboard-heading p:not(.oa-dashboard-kicker) { margin: 9px 0 0; color: var(--dash-muted); }
.oa-dashboard-kicker { margin: 0 0 8px; color: #8390aa; font-size: .72rem; font-weight: 800; letter-spacing: .14em; }
.oa-role-pill { margin-top: 10px; padding: 8px 12px; border-radius: 999px; background: #e9efff; color: var(--dash-navy); font-size: .8rem; font-weight: 700; }
.oa-stat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 22px; }
.oa-stat-card { min-height: 152px; padding: 21px 22px; border: 1px solid var(--dash-line); border-radius: 16px; background: #fff; box-shadow: 0 4px 16px rgba(17, 38, 91, .035); scroll-margin-top: 20px; }
.oa-stat-card p { margin: 0 0 14px; color: #66728d; font-size: .9rem; font-weight: 650; }
.oa-stat-card strong { display: block; color: var(--dash-navy); font-size: 2rem; line-height: 1; }
.oa-stat-card span { display: block; margin-top: 12px; color: #929bb0; font-size: .78rem; }
.oa-stat-blue { border-top: 3px solid #3970e8; }.oa-stat-green { border-top: 3px solid #28a278; }.oa-stat-gold { border-top: 3px solid #e4ac1b; }
.oa-panel { margin-top: 20px; padding: 23px; border: 1px solid var(--dash-line); border-radius: 16px; background: #fff; box-shadow: 0 4px 16px rgba(17, 38, 91, .035); }
.oa-panel-heading { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 18px; }
.oa-panel-heading .oa-dashboard-kicker { margin-bottom: 5px; }
.oa-panel-heading h2 { margin: 0; color: var(--dash-navy); font-size: 1.15rem; }
.oa-quick-actions { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.oa-quick-actions a { min-width: 0; display: flex; align-items: center; gap: 12px; padding: 15px; border: 1px solid var(--dash-line); border-radius: 12px; color: inherit; text-decoration: none; }
.oa-quick-actions a:hover { border-color: #b6c7f2; background: #f8faff; }
.oa-quick-actions a > span:nth-child(2) { min-width: 0; flex: 1; }
.oa-quick-actions strong, .oa-quick-actions small { display: block; }
.oa-quick-actions strong { color: var(--dash-navy); font-size: .88rem; }
.oa-quick-actions small { margin-top: 4px; color: #8792a9; font-size: .75rem; }
.oa-quick-actions b { color: #7381a2; }
.oa-action-icon, .oa-placeholder-icon { width: 38px; height: 38px; display: grid; flex: 0 0 auto; place-items: center; border-radius: 11px; color: #1d4ed8; background: #edf2ff; font-weight: 800; }
.oa-dashboard-note { margin: 14px 2px 0; color: #8a95aa; font-size: .8rem; line-height: 1.6; }
.oa-empty-state { display: flex; align-items: center; gap: 14px; padding: 19px; border: 1px dashed #d7deeb; border-radius: 12px; background: #fafbfe; }
.oa-empty-state > span { width: 38px; height: 38px; display: grid; place-items: center; border-radius: 50%; color: #496bc0; background: #edf2ff; font-size: 1.25rem; }
.oa-empty-state strong { color: #34415c; font-size: .9rem; }
.oa-empty-state p { margin: 5px 0 0; color: #858fa5; font-size: .82rem; line-height: 1.55; }
.oa-overview-placeholder { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.oa-overview-placeholder > div { padding: 17px; border-radius: 12px; background: #f8f9fc; }
.oa-overview-placeholder strong { display: block; margin-top: 11px; color: #34415c; font-size: .9rem; }
.oa-overview-placeholder p { margin: 6px 0 0; color: #858fa5; font-size: .82rem; line-height: 1.55; }
.oa-placeholder-icon { color: #25805f; background: #e9f7f1; }
.oa-student-grid { display: grid; grid-template-columns: 1.2fr .8fr; gap: 16px; }
.oa-student-grid .oa-panel { margin-top: 0; }
.oa-student-profile { margin: 0; }
.oa-student-profile div { display: flex; justify-content: space-between; gap: 18px; padding: 12px 0; border-bottom: 1px solid #eef1f6; }
.oa-student-profile div:last-child { border-bottom: 0; }
.oa-student-profile dt { color: #7e899f; font-size: .84rem; }
.oa-student-profile dd { margin: 0; color: #273653; text-align: right; overflow-wrap: anywhere; font-size: .88rem; font-weight: 650; }
.oa-progress-empty { min-height: 148px; display: grid; align-content: center; justify-items: center; text-align: center; }
.oa-progress-empty span { color: #8894ac; font-size: 2rem; font-weight: 750; }
.oa-progress-empty p { max-width: 230px; margin: 8px 0 0; color: #858fa5; font-size: .82rem; line-height: 1.55; }
.oa-recovery-card { width: min(100%, 460px); padding: 34px; border: 1px solid #e1e6f0; border-radius: 18px; background: #fff; box-shadow: 0 16px 50px rgba(10, 31, 92, .1); }
.oa-recovery-mark { width: 44px; height: 44px; display: grid; place-items: center; margin-bottom: 22px; border-radius: 50%; color: #936500; background: #fff3ce; font-size: 1.35rem; font-weight: 800; }
.oa-recovery-card h1 { margin: 0; color: #0a1f5c; font-size: 1.55rem; line-height: 1.2; }
.oa-recovery-card > p:not(.oa-dashboard-kicker):not(.oa-dashboard-error) { margin: 13px 0 22px; color: #66728d; font-size: .92rem; line-height: 1.6; }
.oa-recovery-buttons { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.oa-primary-button { border: 0; background: #0a1f5c; color: #fff; }.oa-primary-button:hover { background: #15358a; }
.oa-secondary-button { border: 1px solid #d8dfeb; background: #fff; color: #0a1f5c; }
.oa-dashboard-error { padding: 10px 12px; border-radius: 9px; background: #fdecea; color: #a12b22; font-size: .84rem; line-height: 1.5; }
@media (max-width: 760px) {
  .oa-dashboard-header { padding: 12px 20px; }
  .oa-dashboard-main { width: calc(100% - 36px); padding-top: 30px; }
  .oa-stat-grid { gap: 10px; }
  .oa-stat-card { min-height: 140px; padding: 17px; }
  .oa-quick-actions { grid-template-columns: 1fr; }
  .oa-student-grid { grid-template-columns: 1fr; }
}
@media (max-width: 520px) {
  .oa-back-link { width: calc(100% - 32px); }
  .oa-dashboard-header { align-items: flex-start; flex-direction: column; gap: 14px; }
  .oa-dashboard-user { width: 100%; }
  .oa-user-name { flex: 1; }
  .oa-dashboard-main { width: calc(100% - 28px); padding-top: 24px; }
  .oa-dashboard-heading { flex-direction: column; gap: 12px; }
  .oa-role-pill { margin-top: 0; }
  .oa-stat-grid { grid-template-columns: 1fr; }
  .oa-stat-card { min-height: unset; }
  .oa-overview-placeholder { grid-template-columns: 1fr; }
  .oa-panel { padding: 18px; }
  .oa-recovery-card { padding: 26px 22px; }
}
@media (prefers-reduced-motion: reduce) { .oa-app-spinner { animation: none; } }
`

export default App
