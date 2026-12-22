# Security notes — Aniket Cart

- No passwords, API secrets or private keys are committed to this repo.
  `.gitignore` blocks `.env*` (except `.env.example` with blank values),
  key files and service-account JSON.
- Demo mode is local-only: demo accounts have **no password** and are
  entered via one-tap buttons. They are hard-blocked as soon as Firebase
  env vars are configured, and live admin access requires a Firebase
  custom claim (`admin: true`) — see `scripts/set-admin.mjs`.
- Real secrets (Razorpay secret, Firebase service account) belong only in
  Netlify environment variables, never in `VITE_` variables or code.
- Firestore rules are deny-by-default; orders are owner/admin only.
- If a secret is ever committed by mistake: rotate/revoke it first, then
  clean history — deleting the file alone is not enough.
