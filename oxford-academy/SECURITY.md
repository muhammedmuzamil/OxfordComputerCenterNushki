# Security and deployment notes

## Applied in the application

- Supabase client configuration accepts HTTPS project URLs only. Local development may still use Vite's loopback origin; OAuth is refused on other insecure origins.
- Passwords are handled transiently by Supabase Auth over TLS. The app does not store passwords in local storage, records, URLs, or logs, and does not ship a service-role key or client-side encryption key.
- Admission and profile requests are allowlisted, length-limited, validated before storage, and rendered as React text. Readiness responses and notes have explicit limits. The UI uses generic auth/submission errors rather than exposing raw provider, SQL, or stack messages.
- Gallery photos accept JPEG, PNG, and WebP only; MIME and file signatures are checked, source size is capped at 12 MB, dimensions at 40 megapixels, and output is resized/compressed to at most 180 KB. Persisted photo data URLs are restricted to small base64 raster images.
- `public/_headers` provides CSP, frame/content-type/referrer/permissions headers, and HSTS for compatible static hosts. The CSP allows the app's Unsplash hero images and Supabase HTTPS/WebSocket endpoints only.
- `supabase/migrations/202612120001_security_hardening.sql` is additive and replaces the broad record-store policies with admin, assigned-faculty, linked-student, and public catalog/admission scopes. `202612120002_self_service_profile_photos.sql` adds a role-verified RPC that updates only the caller's linked student/faculty photo, or a separate admin photo record. `202612120003_teacher_self_profile.sql` adds a teacher-only RPC for the signed-in teacher's own profile details and photo/avatar; it can create a self-linked faculty profile when one does not exist, but never accepts course or batch assignment changes. It does not grant direct teacher writes to protected roster records. These migrations do not alter auth account rows.
- `index.html` includes Oxford Open Graph and Twitter share metadata pointing to the 1200×630 `public/oxford-share-card.jpg` asset. Its absolute preview URL currently uses `https://oxfordcomputercenter.com/`.

## Required before publishing

1. Apply the database migrations in order: `20261210_academy_records.sql`, `20261212_academy_reference_data.sql`, `202612120001_security_hardening.sql`, `202612120002_self_service_profile_photos.sql`, then `202612120003_teacher_self_profile.sql`. Confirm that `public.profiles` has RLS enabled, a user can read only their own profile, and only an authorized administrator/server-side function can grant or change privileged roles. The app's dashboard visibility is not a substitute for these database rules.
2. Set `VITE_SUPABASE_URL` to the project's HTTPS URL and use only the public publishable/anon key in the browser. Keep the Supabase service-role key and any mail-provider credentials in a server-side Edge Function/worker secret store.
3. In Supabase Auth, allow only the intended HTTPS site URLs and OAuth callback URLs. Configure Google/Facebook providers in Supabase; the browser redirects back to the current site origin.
4. On the hosting provider, enable HTTPS redirects, use TLS 1.2 or newer, and serve `public/_headers`. HSTS takes effect only after the site is already reached over HTTPS. If the app uses a custom Supabase domain or adds external fonts/images/providers, update the CSP `connect-src`, `img-src`, or other relevant source list narrowly.
5. Public admission inserts have database checks, but anonymous endpoints still need abuse controls. For production, route public submissions through a Supabase Edge Function or equivalent server endpoint with rate limiting (and optional CAPTCHA), server-side schema validation, and notification email delivery. Never place encryption keys or privileged database credentials in React code.
6. For share links to use `oxfordcomputercenter.com`, connect that custom domain to the Cloudflare Pages project and point its DNS records there before sharing. If publishing under a different Pages hostname, update the absolute `og:url`, `og:image`, and `twitter:image` values in `index.html` to that HTTPS hostname until the custom domain is connected; social crawlers need a publicly reachable absolute image URL.

## Local data limitation

The existing offline/browser persistence remains for compatibility and availability. `localStorage` is readable by the person using that browser and is not a confidentiality or authorization boundary. Production private records should be sourced from Supabase under the RLS migration; avoid using a shared/public browser profile for staff or student accounts, and clear pre-deployment browser data when appropriate. Client-side encryption would not protect data if its key shipped with the application.
