import { Component, Suspense } from "react";

function DashboardLoading() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#f3f6fb] px-5 text-center" role="status">
      <div className="rounded-2xl border border-slate-200 bg-white px-7 py-6 shadow-lg shadow-[#082B59]/5">
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#082B59] text-sm font-black tracking-wide text-[#F5B91B]">
          OA
        </div>
        <p className="text-sm font-bold text-[#082B59]">Loading your Oxford Academy dashboard…</p>
      </div>
    </main>
  );
}

export default class DashboardErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleRetry = () => {
    // Reloading also retries a failed lazy-loaded dashboard chunk.
    window.location.reload();
  };

  handleHome = () => {
    window.location.assign("/home");
  };

  render() {
    const { children, onSignOut, isSigningOut = false, signOutError = "" } = this.props;

    if (this.state.hasError) {
      return (
        <main className="grid min-h-dvh place-items-center bg-[#f3f6fb] px-4 py-8">
          <section className="w-full max-w-lg rounded-[28px] border border-slate-200 bg-white p-6 text-center shadow-2xl shadow-[#082B59]/10 sm:p-9" role="alert">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#082B59] text-base font-black tracking-wide text-[#F5B91B]">
              OA
            </div>
            <p className="mt-5 text-[11px] font-black uppercase tracking-[.2em] text-[#16B8E8]">Oxford Academy · Nushki</p>
            <h1 className="mt-2 text-2xl font-black tracking-tight text-[#082B59]">Dashboard couldn’t be opened</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              A page error interrupted the dashboard. Your sign-in is still protected; try loading it again or return to the website.
            </p>
            {signOutError && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{signOutError}</p>}
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <button type="button" onClick={this.handleRetry} className="min-h-11 rounded-xl bg-[#082B59] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#0A356E] active:scale-[.98]">
                Try again
              </button>
              <button type="button" onClick={this.handleHome} className="min-h-11 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-[#082B59] transition hover:border-[#16B8E8] hover:bg-cyan-50 active:scale-[.98]">
                Website home
              </button>
              {onSignOut && (
                <button type="button" onClick={() => void onSignOut()} disabled={isSigningOut} className="min-h-11 rounded-xl border border-rose-200 px-4 py-3 text-sm font-bold text-rose-700 transition hover:bg-rose-50 active:scale-[.98] disabled:cursor-wait disabled:opacity-60">
                  {isSigningOut ? "Signing out…" : "Sign out"}
                </button>
              )}
            </div>
          </section>
        </main>
      );
    }

    return <Suspense fallback={<DashboardLoading />}>{children}</Suspense>;
  }
}
