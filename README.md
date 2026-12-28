# Faheem Akbar · Developer portfolio

Public pages cover projects, skills and professional experience. The Node API supports a private editor, contact inbox and optional email notifications. The static pages work without credentials. Contact submissions require a configured API. A direct email link remains available.

## Run and test

Use Node 22 or newer. Run `npm ci`, then `npm test` and `npm run export`. Serve only the generated public directory for a static preview. Use `npx vercel dev` for the API with a local ignored .env.local file. Use a clean output directory for each export. Never serve the repository root with local environment files.

## Configure a preview

1. Create a dedicated Supabase project. Run [db/setup.sql](db/setup.sql) in the SQL editor. It creates three RLS-protected tables, a five-attempt per hour limiter and a public PDF bucket. Check existing storage policies before uploading documents.
2. Enable email/password and TOTP in Supabase Auth. Disable public registration, create and confirm a single owner account and copy its UUID to ADMIN_ID. Set a short access-token lifetime. For first enrollment, on a trusted private terminal only, set temporary ADMIN_EMAIL and ADMIN_PASSWORD along with SUPABASE_URL, SUPABASE_ANON_KEY and ADMIN_ID. Run `node build-scripts/enroll.js`. Add the printed key to an authenticator and verify. Clear scrollback and remove the temporary credentials. Never put them in hosting settings.
3. Import this branch into Vercel with the Other preset. The export script copies public assets only. Configure these server environment variables separately for each environment.

| Variable | Value |
| --- | --- |
| SITE_ORIGIN | Exact HTTPS origin without trailing slash, including preview hostname |
| SUPABASE_URL | Project URL without trailing slash |
| SUPABASE_ANON_KEY | Legacy public anon key |
| SUPABASE_SERVICE_ROLE_KEY | Legacy service role JWT, server only |
| ADMIN_ID | Owner UUID |
| RATE_SECRET | High-entropy random secret, server only |
| TURNSTILE_SITE_KEY, TURNSTILE_SECRET | Cloudflare Turnstile widget for that hostname |
| RESEND_API_KEY, MAIL_FROM, MAIL_TO | Optional notifications, using a verified sender |

4. Enable Vercel Web Analytics for the hosted dashboard. Redeploy after changing configuration. Plain static hosting cannot run these endpoints. Keep the existing domain unchanged until preview checks pass.
5. Open /admin.html and use the owner password and authenticator. The editor manages additional project, skill and certificate entries alongside existing static cards. The newest headline and resume override the static defaults. Only upload public PDFs. Deleting a resume entry does not remove its storage object. Remove old PDFs separately in Supabase Storage. The inbox displays the latest 100 messages. Set a retention policy before collecting personal data.

## Verification

- Confirm invalid submissions fail, a valid contact appears once in the inbox, and the sixth attempt is limited. A saved response confirms database receipt only. Check notification delivery separately in Resend.
- Verify signed-out, non-owner and single-factor sessions cannot access the inbox. Sign out and check the editor again. Access tokens stay in memory and can remain valid until expiry.
- Add, edit and remove a temporary project. Test a PDF, mobile layouts, keyboard navigation and reduced motion.
- The projects page uses public GitHub data and degrades to static cards. The homepage uses a browser model only when already available, otherwise it answers from a small written FAQ. No remote AI credentials are needed.

See [API implementation](api/portfolio.js), [tests](tests/api.test.js) and [historical notes](docs/archive). Archived guides describe the previous implementation and may contain obsolete paths or security claims.
