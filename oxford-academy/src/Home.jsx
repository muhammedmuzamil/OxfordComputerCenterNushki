import { useState } from 'react';
import logo from '../assets/oxford-logo.png';

// Edit these placeholders with the academy's current contact information.
const SITE = {
  phone: '', // Example: +92 300 1234567
  whatsapp: '', // Digits only, including country code; example: 923001234567
  address: 'Add the street address, Nushki',
  timings: 'Add opening days and timings',
  facebookUrl: 'https://facebook.com/your-page',
};

export default function Home() {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <div className="oa-home">
      <style>{styles}</style>

      <header className="oa-home-nav">
        <a className="oa-home-brand" href="/home" aria-label="Oxford Computer Center Nushki home">
          <span className="oa-home-mark">
            {!logoFailed && (
              <img src={logo} alt="" onError={() => setLogoFailed(true)} />
            )}
          </span>
          <span>Oxford Computer Center <small>Nushki</small></span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
          <a className="oa-home-login" href="/login">Login</a>
        </nav>
      </header>

      <main>
        <section className="oa-home-hero">
          <div className="oa-home-copy">
            <p className="oa-home-eyebrow">LEARN • PRACTICE • GROW</p>
            <h1>Build confidence with computer skills.</h1>
            <p className="oa-home-intro">
              A welcoming place in Nushki to learn, practice, and take your next step with technology.
            </p>
            <div className="oa-home-actions">
              <a className="oa-home-button oa-home-button-primary" href="/login?mode=signup">
                Sign Up
              </a>
              <a className="oa-home-button oa-home-button-secondary" href="/login?mode=login">
                Student Login
              </a>
            </div>
          </div>
          <div className="oa-home-visual" aria-hidden="true">
            <div className={`oa-home-logo-panel${logoFailed ? ' is-fallback' : ''}`}>
              {!logoFailed && <img src={logo} alt="" onError={() => setLogoFailed(true)} />}
              {logoFailed && <span>Oxford<br />Computer Center</span>}
            </div>
            <div className="oa-home-orbit oa-home-orbit-one" />
            <div className="oa-home-orbit oa-home-orbit-two" />
          </div>
        </section>

        <section className="oa-home-about" id="about">
          <p className="oa-home-eyebrow">WELCOME TO OXFORD</p>
          <h2>Practical learning, close to home.</h2>
          <p>
            Oxford Computer Center Nushki helps learners take steady steps toward their goals
            through computer education and hands-on practice.
          </p>
        </section>

        <section className="oa-home-contact" id="contact">
          <div>
            <p className="oa-home-eyebrow">GET IN TOUCH</p>
            <h2>We’re here to help you get started.</h2>
          </div>
          <div className="oa-home-contact-details">
            <p><strong>Address</strong><span>{SITE.address}</span></p>
            <p><strong>Timings</strong><span>{SITE.timings}</span></p>
            {SITE.phone && <p><strong>Phone</strong><a href={`tel:${SITE.phone}`}>{SITE.phone}</a></p>}
            {SITE.whatsapp && (
              <p><strong>WhatsApp</strong><a href={`https://wa.me/${SITE.whatsapp}`}>Message us</a></p>
            )}
            {SITE.facebookUrl && SITE.facebookUrl !== 'https://facebook.com/your-page' && (
              <p><strong>Facebook</strong><a href={SITE.facebookUrl} target="_blank" rel="noreferrer">Visit our page</a></p>
            )}
          </div>
        </section>
      </main>

      <footer className="oa-home-footer">© {new Date().getFullYear()} Oxford Computer Center Nushki</footer>
    </div>
  );
}

const styles = `
.oa-home {
  --home-navy: #0a1f5c;
  --home-blue: #1d4ed8;
  --home-gold: #f2b705;
  min-height: 100vh;
  color: #14213d;
  background: #fff;
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
}
.oa-home *, .oa-home *::before, .oa-home *::after { box-sizing: border-box; }
.oa-home a { color: inherit; }
.oa-home-nav {
  width: min(1160px, calc(100% - 40px));
  min-height: 82px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}
.oa-home-brand { display: flex; align-items: center; gap: 12px; text-decoration: none; font-weight: 750; color: var(--home-navy) !important; }
.oa-home-brand small { display: block; margin-top: 2px; color: #66728d; font-size: .78rem; font-weight: 600; }
.oa-home-mark { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 14px; background: linear-gradient(145deg, #193d9b, #071744); }
.oa-home-mark img { width: 38px; height: 38px; object-fit: contain; }
.oa-home-nav nav { display: flex; align-items: center; gap: clamp(16px, 3vw, 34px); }
.oa-home-nav nav a { text-decoration: none; font-size: .94rem; font-weight: 600; color: #465371; }
.oa-home-nav nav a:hover { color: var(--home-blue); }
.oa-home-nav nav .oa-home-login { color: var(--home-navy); }
.oa-home-hero {
  overflow: hidden;
  position: relative;
  display: grid;
  grid-template-columns: 1.08fr .92fr;
  align-items: center;
  gap: 40px;
  min-height: 500px;
  padding: 70px max(24px, calc((100vw - 1080px) / 2));
  color: #fff;
  background: radial-gradient(600px 420px at 78% 45%, #2447a1 0%, transparent 72%), linear-gradient(125deg, #071744, #102b70 65%, #0b2058);
}
.oa-home-copy { position: relative; z-index: 1; max-width: 620px; }
.oa-home-eyebrow { margin: 0 0 14px; color: var(--home-gold); font-size: .76rem; font-weight: 800; letter-spacing: .16em; }
.oa-home-hero h1 { max-width: 620px; margin: 0; font-size: clamp(2.5rem, 6vw, 4.8rem); line-height: 1.04; letter-spacing: -.04em; }
.oa-home-intro { max-width: 520px; margin: 22px 0 28px; color: #dce5ff; font-size: 1.08rem; line-height: 1.7; }
.oa-home-actions { display: flex; flex-wrap: wrap; gap: 12px; }
.oa-home-button { min-height: 48px; display: inline-flex; align-items: center; justify-content: center; padding: 12px 20px; border-radius: 10px; font-weight: 700; text-decoration: none; transition: transform .15s ease, background .15s ease; }
.oa-home-button:hover { transform: translateY(-2px); }
.oa-home-button-primary { color: #14213d !important; background: var(--home-gold); }
.oa-home-button-primary:hover { background: #ffd13d; }
.oa-home-button-secondary { color: #fff !important; border: 1px solid rgba(255,255,255,.42); background: rgba(255,255,255,.08); }
.oa-home-visual { position: relative; min-height: 330px; display: grid; place-items: center; }
.oa-home-logo-panel {
  position: relative;
  z-index: 1;
  width: min(290px, 70vw);
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  padding: 30px;
  border: 1px solid rgba(255,255,255,.3);
  border-radius: 42px;
  background: linear-gradient(145deg, rgba(255,255,255,.2), rgba(255,255,255,.07));
  box-shadow: 0 30px 90px rgba(0,0,0,.22);
  backdrop-filter: blur(8px);
}
.oa-home-logo-panel img { width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 12px 16px rgba(0,0,0,.18)); }
.oa-home-logo-panel.is-fallback { background: linear-gradient(145deg, #254aa5, #091945); color: #fff; text-align: center; font-size: 1.45rem; font-weight: 800; line-height: 1.3; }
.oa-home-orbit { position: absolute; border: 1px solid rgba(255,255,255,.18); border-radius: 50%; }
.oa-home-orbit-one { width: 390px; height: 390px; }
.oa-home-orbit-two { width: 470px; height: 470px; border-color: rgba(242,183,5,.18); }
.oa-home-about, .oa-home-contact { width: min(1000px, calc(100% - 48px)); margin: 0 auto; padding: 82px 0; }
.oa-home-about { max-width: 780px; text-align: center; }
.oa-home-about h2, .oa-home-contact h2 { margin: 0 0 16px; color: var(--home-navy); font-size: clamp(1.8rem, 4vw, 2.6rem); line-height: 1.15; letter-spacing: -.025em; }
.oa-home-about > p:last-child { margin: 0 auto; max-width: 680px; color: #5b6785; font-size: 1.04rem; line-height: 1.8; }
.oa-home-contact { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; border-top: 1px solid #e6eaf2; }
.oa-home-contact-details { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; }
.oa-home-contact-details p { margin: 0; display: grid; align-content: start; gap: 7px; }
.oa-home-contact-details strong { color: var(--home-navy); font-size: .88rem; }
.oa-home-contact-details span, .oa-home-contact-details a { color: #66728d; font-size: .95rem; line-height: 1.5; overflow-wrap: anywhere; }
.oa-home-footer { padding: 22px 24px; border-top: 1px solid #e6eaf2; text-align: center; color: #78839a; font-size: .85rem; }
@media (max-width: 760px) {
  .oa-home-nav { width: calc(100% - 32px); min-height: 72px; }
  .oa-home-brand { font-size: .88rem; }
  .oa-home-nav nav { gap: 13px; }
  .oa-home-nav nav a { font-size: .82rem; }
  .oa-home-hero { grid-template-columns: 1fr; gap: 4px; padding: 64px 24px 40px; }
  .oa-home-visual { min-height: 260px; }
  .oa-home-logo-panel { width: 220px; border-radius: 32px; }
  .oa-home-orbit-one { width: 300px; height: 300px; }
  .oa-home-orbit-two { width: 360px; height: 360px; }
  .oa-home-contact { grid-template-columns: 1fr; gap: 28px; padding: 58px 0; }
}
@media (max-width: 460px) {
  .oa-home-nav { align-items: flex-start; flex-direction: column; padding: 14px 0; gap: 12px; }
  .oa-home-nav nav { width: 100%; justify-content: space-between; }
  .oa-home-hero { padding: 50px 20px 34px; }
  .oa-home-hero h1 { font-size: 2.55rem; }
  .oa-home-contact-details { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) { .oa-home-button { transition: none; } }
`;
