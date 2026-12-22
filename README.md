# 🛒 Aniket Cart — Demo Shopping Website

A fully working, Amazon-**like** (original design, no Amazon name/logo/images/layout)
shopping website built as a portfolio project for Aniket.

> **Demo store: no real money or delivery.** Use a dummy address. Payments are
> Razorpay **test mode** only (test card `4111 1111 1111 1111`, any future expiry/CVV).

**Theme:** matches Aniket's portfolio — dark navy `#070b1a`, pink `#fb7185`, teal/cyan `#5eead4` / `#38bdf8`, mobile-first.

## Two modes

| | Demo Mode (default, works right now) | Live Mode (needs free accounts + keys) |
|---|---|---|
| Auth | localStorage accounts in your browser | Firebase Auth (email/password) |
| Data | localStorage (products, orders, stock) | Firestore |
| Orders | same logic locally (`src/lib/orderLogic.js`) | Netlify Functions reprice from Firestore, stock in a transaction |
| Payment | simulated Razorpay test modal + COD | real Razorpay **test** checkout + server signature verification |

Demo mode activates automatically when no `VITE_FIREBASE_*` env vars are set.
Nothing is paid, ever: Firebase Spark, Netlify free, Razorpay test mode are all free.

### Demo logins (demo mode only)
- 👤 Demo User / 👑 Demo Admin: one-tap buttons on the login page (local demo mode only, no password; disabled automatically when Firebase is configured)
- Or sign up with any email/password (stored only in your browser).

### Demo coupons
`WELCOME10` (10% off ≥ ₹999, max ₹300) · `CART20` (20% off ≥ ₹1,999, max ₹600) · `FLAT150` (₹150 off ≥ ₹1,499)

## Features
Home banners/categories/deals/recently-viewed · search suggestions · filters
(category, price, rating, in-stock) + sorting · product page (gallery, MRP/% off,
stock, delivery date, PIN check, reviews, related, Add to Cart, Buy Now) · cart with
Save for Later · wishlist · login/signup · saved addresses with PIN validation ·
checkout (Razorpay test + COD) · My Orders with tracking timeline
(Placed → Packed → Shipped → Out for Delivery → Delivered, auto-advances every
`VITE_DEMO_STEP_MINUTES`, default 2 min) · cancel before shipping · 7-day return ·
printable GST invoice · admin (products CRUD, stock, coupons, orders/status,
reset demo data) · 44 demo products, Unsplash images with local gradient fallback ·
skeleton loaders, empty/error states, toasts.

## Money logic (unit-tested, `src/lib/money.js`)
- All money is **integer paise** internally.
- `% off = round((MRP − price) / MRP × 100)`
- `subtotal = Σ(price × qty)` · one coupon per order with min-order + max-discount cap
- Delivery free from ₹499 subtotal, else ₹40 · COD fee ₹20
- `total = subtotal − coupon + delivery + COD fee`
- Prices GST-inclusive; invoice `GST = amount × rate / (100 + rate)`
- Server recalculates totals and verifies Razorpay signature; stock updates in a
  Firestore transaction with an idempotency key (no overselling, no duplicate
  orders); stock restored on cancel/return. Only buyers can review;
  rating = average of reviews.

## Run locally
```bash
npm install
npm run dev      # demo mode, no keys needed
npm test         # vitest unit + flow tests
npm run build    # production build
```

## Go live — exact steps for Aniket (all free)

### 1. GitHub repo
1. github.com → **New repository** → name: `aniket-cart` → Public → Create.
2. Tell Tyson "repo ban gaya" — code push + portfolio card will be handled from there.
   (The Muse GitHub App cannot create repos, that's why this step is yours.)

### 2. Firebase (Auth + Firestore)
1. console.firebase.google.com → **Add project** → name `aniket-cart` → create (Spark/free plan).
2. **Build → Authentication → Get started → Email/Password → Enable.**
3. **Build → Firestore Database → Create database → Production mode** → pick a region (e.g. asia-south1).
4. **Project settings (⚙️) → Your apps → Web `</>`** → register app `aniket-cart` →
   copy the `firebaseConfig` values (apiKey, authDomain, projectId, storageBucket,
   messagingSenderId, appId). These are public identifiers, safe in frontend env vars.
5. Deploy security rules: Firestore → **Rules** tab → paste `firestore.rules` → Publish.
   (Or with Firebase CLI: `firebase deploy --only firestore:rules`.)
6. **Project settings → Service accounts → Generate new private key** → downloads a JSON.
   ⚠️ This is a SECRET. Base64-encode it and keep it only for Netlify env vars:
   - Mac/Linux: `base64 -i service-account.json`
   - Never commit this file to GitHub.
7. Seed products/coupons + make yourself admin (from this folder):
   ```bash
   FIREBASE_SERVICE_ACCOUNT_BASE64=<paste-base64> node scripts/seed-firestore.mjs
   # sign up once in the deployed app with your email first, then:
   FIREBASE_SERVICE_ACCOUNT_BASE64=<paste-base64> node scripts/set-admin.mjs your@email.com
   ```
   Then log out/in in the app — you'll get the Admin panel.

### 3. Razorpay (TEST mode only)
1. razorpay.com → sign up (free) → Dashboard stays in **Test Mode** (toggle top-left).
2. **Settings → API Keys → Generate Test Key** → copy **Key ID** (`rzp_test_…`) and
   **Key Secret**. Secret goes ONLY in Netlify env vars, never in code/GitHub.
3. Test payment: card `4111 1111 1111 1111`, any future expiry, any CVV.

### 4. Netlify (hosting + Functions)
1. app.netlify.com → **Add new site → Import from GitHub** → choose `aniket-cart`.
   Build command `npm run build`, publish `dist` (already in `netlify.toml`).
2. **Site settings → Environment variables** → add:
   | Variable | Value |
   |---|---|
   | `VITE_FIREBASE_API_KEY` … `VITE_FIREBASE_APP_ID` | from step 2.4 (6 vars, see `.env.example`) |
   | `VITE_RAZORPAY_KEY_ID` | `rzp_test_…` |
   | `FIREBASE_SERVICE_ACCOUNT_BASE64` | base64 from step 2.6 (secret) |
   | `RAZORPAY_KEY_ID` | `rzp_test_…` |
   | `RAZORPAY_KEY_SECRET` | test secret (secret) |
   | `ADMIN_EMAILS` | your email (extra admin safety) |
3. **Deploys → Trigger deploy.** Open the site, sign up, run the full test:
   search → cart → coupon → pay (test card) → order → stock drops → cancel → stock returns.
4. Only after that passes: add the Aniket Cart card (Live Demo + GitHub) to the portfolio.

## Project structure
```
src/lib/money.js        shared money/status logic (frontend + functions + tests)
src/lib/orderLogic.js   cart pricing, stock apply/restore, PIN validation
src/lib/firebase.js     Firebase Auth/Firestore + function calls (env-gated)
src/data/products.js    44 demo products + coupons (seed)
src/store.jsx           app state: demo-mode store + live auth
src/pages/              Home, Search, Product, Cart, Wishlist, Auth, Checkout,
                        Orders, OrderDetail, Invoice, Admin, Account
netlify/functions/      create-order, verify-payment, cancel-order, return-order, add-review
firestore.rules         users see only their own data; admin writes catalogue
scripts/                seed-firestore.mjs, set-admin.mjs
tests/                  vitest: money math + end-to-end logic flow
```

## Security notes
- Secret keys live only in Netlify env vars — never in GitHub or `VITE_` variables.
- Firestore rules: products/coupons public read + admin write; orders owner-read,
  server/admin write; users only their own addresses/cart/wishlist.
- Demo-mode passwords are hashed and never leave the browser, but demo mode is
  for demonstration only — real users must go through Firebase Auth (live mode).
