# CareerOS — Deployment Guide

> Step-by-step instructions to deploy CareerOS from zero to production.

---

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | ≥ 18.17 | Runtime |
| npm | ≥ 9 | Package manager |
| Git | any | Source control |
| Vercel CLI *(optional)* | latest | Preview deploys & env management |

You'll also need accounts on:
- **[Supabase](https://supabase.com)** — database, auth, storage
- **[Vercel](https://vercel.com)** — hosting
- **[Stripe](https://stripe.com)** — payments
- **[Google AI Studio](https://aistudio.google.com)** — Gemini API key
- **[PostHog](https://posthog.com)** — product analytics

---

## 1. Clone & Install

```bash
git clone <your-repo-url> careerOS
cd careerOS
npm install
```

Copy the environment template:

```bash
cp .env.local.example .env.local
```

---

## 2. Supabase Setup

### 2.1 Create Project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) → **New Project**.
2. Pick a region close to your users (e.g. `ap-south-1` for India).
3. Set a strong database password — save it somewhere safe.

### 2.2 Run Migrations

1. Open **SQL Editor** in the Supabase dashboard.
2. Paste the contents of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
3. Click **Run**. This creates all tables, RLS policies, RPC functions, and triggers.

### 2.3 Create Storage Bucket

1. Go to **Storage** → **New Bucket**.
2. Name: `resumes`
3. **Public**: Off (private bucket).
4. Max file size: `10 MB`.

### 2.4 Configure Auth Providers

**Email/password** is enabled by default.

**Google OAuth:**
1. Go to [Google Cloud Console](https://console.cloud.google.com) → **APIs & Services** → **Credentials**.
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Add authorized redirect URI: `https://<your-supabase-project>.supabase.co/auth/v1/callback`.
4. Copy the Client ID and Client Secret.
5. In Supabase → **Authentication** → **Providers** → **Google** → enable and paste credentials.

### 2.5 Grab Keys

From **Settings** → **API** in Supabase, copy:

| Key | Env Var |
|-----|---------|
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` |
| `anon` public key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `service_role` secret key | `SUPABASE_SERVICE_ROLE_KEY` |

> [!CAUTION]
> The `service_role` key bypasses Row Level Security. **Never** expose it to the browser — it is only used in server actions and API routes.

---

## 3. Stripe Setup

### 3.1 Create Products

In the [Stripe Dashboard](https://dashboard.stripe.com) → **Products**:

| Product | Pricing | Mode |
|---------|---------|------|
| **CareerOS Pro** | ₹299/month (INR, recurring) | Subscription |
| **CareerOS Lifetime** | ₹999 one-time (INR) | Payment |

Copy each product's **Price ID** (starts with `price_`).

### 3.2 Configure Webhook

1. Go to **Developers** → **Webhooks** → **Add endpoint**.
2. URL: `https://<your-domain>/api/stripe/webhook`
3. Events to listen for:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
4. Copy the **Signing secret** (starts with `whsec_`).

### 3.3 Env Vars

| Key | Value |
|-----|-------|
| `STRIPE_SECRET_KEY` | `sk_live_...` (or `sk_test_...` for dev) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` |
| `NEXT_PUBLIC_STRIPE_PRICE_PRO` | `price_...` (Pro monthly) |
| `NEXT_PUBLIC_STRIPE_PRICE_LIFETIME` | `price_...` (Lifetime) |

---

## 4. Gemini AI Setup

1. Go to [Google AI Studio](https://aistudio.google.com/apikey) → **Create API Key**.
2. Set `GEMINI_API_KEY` in your `.env.local`.

> [!TIP]
> The free tier is generous for early traction. Monitor usage in the Google AI Studio console and upgrade to a paid plan when traffic grows.

---

## 5. PostHog Setup

1. Sign up at [posthog.com](https://posthog.com) → create a project.
2. Copy your **Project API Key** and **Host URL**.

| Key | Value |
|-----|-------|
| `NEXT_PUBLIC_POSTHOG_KEY` | `phc_...` |
| `NEXT_PUBLIC_POSTHOG_HOST` | `https://us.i.posthog.com` (or EU) |

---

## 6. Environment Variables — Complete Reference

Your `.env.local` should look like this (see [`.env.local.example`](.env.local.example)):

```env
# ─── App ─────────────────────────────────────────────
NEXT_PUBLIC_APP_URL=https://your-domain.com

# ─── Supabase ────────────────────────────────────────
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# ─── Gemini AI ───────────────────────────────────────
GEMINI_API_KEY=AI...

# ─── Stripe ──────────────────────────────────────────
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PRICE_PRO=price_...
NEXT_PUBLIC_STRIPE_PRICE_LIFETIME=price_...

# ─── PostHog ─────────────────────────────────────────
NEXT_PUBLIC_POSTHOG_KEY=phc_...
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

---

## 7. Local Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Stripe local testing

Use [Stripe CLI](https://docs.stripe.com/stripe-cli) to forward webhooks:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the printed webhook secret into `.env.local` as `STRIPE_WEBHOOK_SECRET`.

---

## 8. Build & Verify

```bash
npm run build      # production build
npm run start      # preview the production build locally
```

> [!IMPORTANT]
> Always run `npm run build` before deploying. TypeScript and ESLint errors will fail the build.

For type-checking only:

```bash
npm run typecheck
```

---

## 9. Deploy to Vercel

### Option A: Git Integration (Recommended)

1. Push your repo to GitHub / GitLab / Bitbucket.
2. Go to [vercel.com/new](https://vercel.com/new) → **Import** your repo.
3. Framework Preset: **Next.js** (auto-detected).
4. Add **all** environment variables from Section 6 in the Vercel dashboard:
   - **Settings** → **Environment Variables**.
   - Set for **Production**, **Preview**, and **Development** as needed.
5. Click **Deploy**.

Every push to `main` will auto-deploy to production.

### Option B: Vercel CLI

```bash
npm i -g vercel
vercel login
vercel --prod
```

### Post-Deploy Checklist

- [ ] Visit your production URL — landing page loads
- [ ] Sign up with email → redirected to dashboard
- [ ] Google OAuth flow works (update redirect URI if domain changed)
- [ ] Upload a resume PDF → analysis runs
- [ ] Click Upgrade → Stripe Checkout loads
- [ ] Complete a test payment → plan updates to `pro` or `lifetime`
- [ ] PostHog → Live Events shows page views and custom events

---

## 10. Custom Domain

1. In Vercel → **Settings** → **Domains** → add your domain.
2. Update DNS records as instructed (CNAME or A record).
3. Update `NEXT_PUBLIC_APP_URL` to match.
4. Update Stripe webhook URL to the new domain.
5. Update Google OAuth redirect URI in both Google Cloud Console **and** Supabase Auth settings.

---

## 11. Security Notes

### Patched Vulnerabilities

| CVE / Advisory | Severity | Description | Fix Applied |
|----------------|----------|-------------|-------------|
| [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93) | Moderate | PostCSS XSS via unescaped `</style>` in CSS stringify | `postcss` pinned to `^8.5.10` via npm `overrides` in `package.json` |
| CVE-2025-29927 | Critical | Next.js middleware authorization bypass | Fixed in Next.js 15.5.x (current: 15.5.19) |
| CVE-2026-44573 | High | Middleware/proxy bypass | Fixed in Next.js 15.5.19 |
| May 2026 batch | Various | 13 advisories (DoS, SSRF, XSS, cache poisoning) | Fixed in Next.js 15.5.16+ (current: 15.5.19) |

> Build verified: `npm run build` passes with 0 type errors, 0 fatal warnings. 18 routes compiled. All warnings are cosmetic (unused imports).

### Ongoing Security

```bash
# Run regularly to check for new vulnerabilities
npm audit

# Auto-fix where possible
npm audit fix
```

> [!WARNING]
> Keep Next.js updated. The framework has had frequent security releases in 2025–2026. Subscribe to [GitHub security advisories](https://github.com/vercel/next.js/security/advisories) for notifications.

### Best Practices

- **Never commit `.env.local`** — it's in `.gitignore`.
- **Rotate keys** if you suspect a leak.
- **`SUPABASE_SERVICE_ROLE_KEY`** is server-only — never prefix with `NEXT_PUBLIC_`.
- **Stripe webhook signature** validation is built into the webhook route handler. Do not disable it.
- **RLS is enforced** on all Supabase tables — the `service_role` key is only used for webhook-triggered plan updates.

---

## 12. Monitoring & Troubleshooting

| Area | Tool | Where to Check |
|------|------|---------------|
| Application errors | Vercel | **Logs** tab in project dashboard |
| Database | Supabase | **Logs** → **Postgres** |
| Auth issues | Supabase | **Authentication** → **Users** |
| Payments | Stripe | **Developers** → **Logs** |
| Analytics | PostHog | **Live Events** / **Dashboards** |
| Performance | Vercel | **Analytics** → **Web Vitals** |

### Common Issues

**Build fails with type errors:**
```bash
npm run typecheck   # see exact errors
```

**Webhook events not arriving:**
- Verify the webhook URL matches your deployment domain exactly.
- Check Stripe Dashboard → **Developers** → **Webhooks** → click the endpoint → **Attempts** to see delivery logs.
- Ensure `STRIPE_WEBHOOK_SECRET` matches the endpoint's signing secret.

**Auth redirect loops:**
- Confirm `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are correct.
- Check that the middleware matcher isn't blocking the callback route.

**AI responses failing validation:**
- Check Vercel logs for Zod validation errors.
- The system retries once automatically. Persistent failures may indicate a prompt or schema mismatch.

---

## Quick Reference

```bash
npm run dev        # Start dev server
npm run build      # Production build
npm run start      # Serve production build
npm run lint       # ESLint check
npm run typecheck  # TypeScript check
npm audit          # Security audit
```
