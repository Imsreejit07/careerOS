# CareerOS — Master Build Specification

> AI-powered career operating system. One dashboard for resume analysis, job matching, cover letters, interview prep, LinkedIn optimization, and application tracking.

**Target user:** Students, graduates, internship seekers, early-career professionals.

**Business model:** Free tier (2 uses/tool) → Pro ₹299/mo → Lifetime ₹999.

---

## 1. Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser (Next.js)                     │
│  App Router • RSC + Client • Server Actions • Tailwind       │
└───────────────┬─────────────────────────────────────────────┘
                │  HTTPS (Server Actions / Route Handlers)
┌───────────────▼─────────────────────────────────────────────┐
│                       Vercel (Node runtime)                   │
│  Auth middleware • Stripe webhooks • Gemini calls • Storage  │
└──────┬───────────────┬───────────────┬───────────────┬───────┘
       │               │               │               │
       ▼               ▼               ▼               ▼
   Supabase        Supabase       Supabase        Gemini API
   Postgres        Auth           Storage         (free tier)
  (RLS + RPC)   (email/OAuth)  (resume PDFs)    (structured JSON)
       │                                              
       ▼                                              
   PostHog analytics (client + server events)          
       │                                              
       ▼                                              
   Stripe (subscriptions + one-off lifetime payment)    
```

**Why Server Actions over API routes:** fewer files, type-safe end-to-end, automatic CSRF protection, progressive enhancement. We use Route Handlers only where required (Stripe webhooks, OAuth callbacks, PostHog ingest proxies).

**Data flow rules:**
1. Client → Server Action → Supabase (auth-validated) → response. Never trust the client for usage limits or plan state — always enforce in RLS / RPC / server action.
2. AI calls happen **server-side only**. API keys never leave Vercel.
3. All AI responses are validated against a Zod schema before persisting/rendering. Invalid responses are retried once, then surfaced as graceful errors.

---

## 2. Database Design (Supabase Postgres)

### Tables

**`profiles`** (1:1 with `auth.users`)
```sql
id              uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
email           text NOT NULL
full_name       text
plan            text NOT NULL DEFAULT 'free'  -- 'free' | 'pro' | 'lifetime'
stripe_customer_id        text
stripe_subscription_id    text
lifetime_purchase_at      timestamptz
current_period_end        timestamptz  -- for monthly billing
created_at      timestamptz DEFAULT now()
updated_at      timestamptz DEFAULT now()
```

**`resumes`** — uploaded source PDFs and parsed text
```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
user_id       uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE
storage_path  text NOT NULL   -- path in Supabase Storage bucket
file_name     text NOT NULL
raw_text      text            -- extracted text (for AI input)
file_size     int
created_at    timestamptz DEFAULT now()
```

**`analyses`** — every AI output, one row per run (resume analysis, job match, etc.)
```sql
id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
user_id         uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE
resume_id       uuid REFERENCES resumes(id) ON DELETE SET NULL
type            text NOT NULL  -- 'resume_analysis' | 'job_match' | 'cover_letter' | 'interview_prep' | 'linkedin' | 'resume_tailoring'
input_hash      text           -- dedupe key (sha256 of normalized inputs)
result          jsonb NOT NULL -- validated structured output
job_description text           -- for types that take a JD
created_at      timestamptz DEFAULT now()
```
Index on `(user_id, type, created_at DESC)`.

**`applications`** — kanban tracker
```sql
id          uuid PRIMARY KEY DEFAULT gen_random_uuid()
user_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE
company     text NOT NULL
role        text NOT NULL
status      text NOT NULL DEFAULT 'saved'  -- saved|applied|oa|interview|offer|rejected
url         text
notes       text
applied_at  date
created_at  timestamptz DEFAULT now()
updated_at  timestamptz DEFAULT now()
```

**`usage_events`** — metered usage for free-tier limits
```sql
id          uuid PRIMARY KEY DEFAULT gen_random_uuid()
user_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE
tool        text NOT NULL  -- 'resume_analysis' | 'job_match' | ...
created_at  timestamptz DEFAULT now()
```
Used by `check_usage_limit()` RPC.

**`analytics_events`** — product analytics mirror (PostHog also gets these)
```sql
id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY
user_id     uuid
event       text NOT NULL
properties  jsonb DEFAULT '{}'
created_at  timestamptz DEFAULT now()
```

### Row Level Security (RLS)

Enabled on every table. Policies: `user_id = auth.uid()` for all CRUD. Created via a single SQL migration that the founder runs once in the Supabase SQL editor.

### RPC functions

```sql
-- Returns { allowed: bool, used: int, limit: int }
check_usage_limit(p_tool text)
-- Returns counts grouped by tool for the dashboard
get_dashboard_stats()
```

Full SQL lives in `supabase/migrations/0001_init.sql`.

---

## 3. Folder Structure

```
D:\careerOS\
├── src\
│   ├── app\
│   │   ├── (marketing)\            # public landing page group
│   │   │   ├── page.tsx
│   │   │   └── layout.tsx
│   │   ├── (auth)\
│   │   │   ├── login\page.tsx
│   │   │   ├── signup\page.tsx
│   │   │   ├── callback\route.ts   # OAuth callback
│   │   │   └── layout.tsx
│   │   ├── (app)\                  # authenticated app
│   │   │   ├── dashboard\page.tsx
│   │   │   ├── resume\
│   │   │   │   ├── page.tsx        # list + upload
│   │   │   │   ├── analyze\page.tsx
│   │   │   │   └── [id]\page.tsx   # analysis result
│   │   │   ├── job-match\page.tsx
│   │   │   ├── cover-letter\page.tsx
│   │   │   ├── interview\page.tsx
│   │   │   ├── linkedin\page.tsx
│   │   │   ├── tracker\page.tsx
│   │   │   ├── settings\page.tsx
│   │   │   ├── upgrade\page.tsx
│   │   │   └── layout.tsx          # sidebar + topbar + usage banner
│   │   ├── api\
│   │   │   ├── stripe\checkout\route.ts
│   │   │   ├── stripe\webhook\route.ts
│   │   │   └── og\route.ts         # dynamic OG image
│   │   ├── layout.tsx              # root (providers)
│   │   └── globals.css
│   ├── components\
│   │   ├── ui\                     # shadcn primitives
│   │   ├── marketing\
│   │   ├── dashboard\
│   │   ├── tools\                  # per-tool forms + results
│   │   └── shared\                 # UpgradePrompt, EmptyState, etc.
│   ├── lib\
│   │   ├── supabase\
│   │   │   ├── client.ts
│   │   │   ├── server.ts
│   │   │   └── middleware.ts
│   │   ├── ai\
│   │   │   ├── gemini.ts           # client + retry
│   │   │   ├── prompts.ts          # all system prompts
│   │   │   ├── schemas.ts          # Zod schemas per tool
│   │   │   └── tools.ts            # runResumeAnalysis(), etc.
│   │   ├── stripe.ts
│   │   ├── usage.ts                # checkUsageLimit()
│   │   ├── pdf.ts                  # extract text from PDF
│   │   ├── analytics.ts            # track() wrapper
│   │   └── utils.ts
│   ├── actions\                    # server actions
│   │   ├── auth.ts
│   │   ├── resume.ts
│   │   ├── analyze.ts              # all AI tools
│   │   ├── tracker.ts
│   │   └── billing.ts
│   ├── hooks\
│   │   ├── use-user.ts
│   │   └── use-usage.ts
│   ├── providers\
│   │   ├── posthog.tsx
│   │   └── theme.tsx
│   ├── types\
│   │   └── index.ts
│   └── middleware.ts               # auth gate
├── supabase\
│   ├── migrations\
│   │   └── 0001_init.sql
│   └── config.toml
├── public\
├── .env.local.example
├── SPEC.md
├── DEPLOY.md
├── README.md
└── package.json
```

---

## 4. API Design (Server Actions surface)

Server Actions are the primary API. Each is `use server`, validates input with Zod, checks auth + usage, calls AI with validation+retry, persists, emits analytics.

| Action | Input | Output |
|--------|-------|--------|
| `uploadResume(formData)` | File (PDF) | `{ resumeId }` |
| `analyzeResume(resumeId)` | uuid | `ResumeAnalysisResult` |
| `analyzeJobMatch({resumeId, jobDescription})` | obj | `JobMatchResult` |
| `tailorResume({resumeId, jobDescription})` | obj | `TailoredResumeResult` |
| `generateCoverLetter({resumeId, jobDescription})` | obj | `{ coverLetter }` |
| `generateInterviewPrep({jobDescription})` | obj | `InterviewPrepResult` |
| `optimizeLinkedIn({profileText})` | obj | `LinkedInResult` |
| `createApplication(input)` / `updateApplication` / `deleteApplication` / `listApplications` | obj | row(s) |
| `createCheckoutSession({plan})` | `'pro' \| 'lifetime'` | `{ url }` |
| `signIn` / `signUp` / `signOut` | creds | redirect |

Stripe webhooks (`/api/stripe/webhook`) handle `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`.

---

## 5. UI Design

**Style:** Dark-mode-first, premium, minimal. Inter font. Tight spacing. Subtle gradients, glassmorphism accents, ring focus. Inspired by Linear/Vercel/Arc/Notion.

**Design tokens (Tailwind):**
- Background `#08090A`, surface `#0E0F11`, border `#1C1D1F`
- Primary `#6366F1` → `#8B5CF6` gradient (indigo→violet)
- Accent success `#10B981`, warn `#F59E0B`, danger `#EF4444`
- Score colors: ≥80 green, 60–79 amber, <60 red

**Patterns enforced everywhere:**
- Skeleton loaders (no spinner-only)
- Empty states with CTA
- Error boundaries with retry
- Toasts for success/error
- Usage banner in app shell: "2/2 free uses — Upgrade"

---

## 6. Component Tree

```
<RootLayout>
  <ThemeProvider>
  <PostHogProvider>
  <Toaster>
    <AppLayout>  (in (app) group)
      <Sidebar>  nav + plan badge + usage meter
      <Topbar>   breadcrumbs + upgrade button + avatar menu
      <UsageBanner>  (when free & near limit)
      <page content>
```

Per tool page → `<ToolForm>` → loading skeleton → `<ToolResult>` → `<UpgradePrompt>` if free.

---

## 7. Authentication Flow

1. Email/password (Supabase Auth) + Google OAuth.
2. `middleware.ts` protects `/dashboard/*` — redirects to `/login` if no session.
3. New signups get `plan='free'`, seeded by a DB trigger on `auth.users` insert → inserts `profiles` row.
4. Server actions re-check session via `createServerClient()`; never trust client-passed userId.
5. OAuth `/callback` exchanges code, sets cookies, redirects to `/dashboard`.

---

## 8. Subscription System

**Plans:** `free` / `pro` / `lifetime`.

**Enforcement** (`lib/usage.ts`):
```ts
async function canUseTool(tool: ToolName): Promise<{allowed, reason}>
```
- `lifetime`/`pro` → always allowed
- `free` → counts `usage_events` in current calendar month per tool, limit = 2

**Upgrade surfaces:**
- After every analysis completes (sticky "Unlock Unlimited" card on result page)
- Usage banner when used ≥ 1 of 2
- Hard paywall modal when limit hit
- Dedicated `/upgrade` page comparing both

**Stripe flow:**
- `createCheckoutSession` → Stripe Checkout (mode: subscription for Pro, payment for Lifetime)
- Webhook updates `profiles.plan` + `stripe_*` fields + `current_period_end`
- `customer.subscription.deleted` → revert to `free`
- Lifetime = one-off payment; webhook sets `plan='lifetime'`, `lifetime_purchase_at`

**Billing grace:** If `plan='pro'` and `current_period_end < now()`, treat as `free` (checked in `canUseTool`).

---

## 9. AI Workflows

**Single client** (`lib/ai/gemini.ts`) wraps Gemini with:
- JSON-mode response
- Retry once on schema failure
- Structured error type
- Token/latency logging

**Per tool** (`lib/ai/tools.ts`):
```ts
export async function runResumeAnalysis(resumeText): Promise<ResumeAnalysisResult>
```
Each: prompt (with few-shot examples) → Gemini JSON → Zod validate → retry once → return typed result.

**Zod schemas** (`lib/ai/schemas.ts`) define the exact shape of every result, e.g.:

```ts
ResumeAnalysisResult = {
  atsScore: number(0-100),
  healthScore: number(0-100),
  strengths: string[],
  weaknesses: { issue: string, severity: 'high'|'med'|'low', fix: string }[],
  missingKeywords: string[],
  recruiterFeedback: string,
  improvementPlan: string[]
}
```

All results persisted to `analyses.result` as JSONB and rendered deterministically.

---

## 10. Analytics

**PostHog** for product analytics (autocapture + explicit `track()`).
**Mirror table** `analytics_events` for first-party retention.

**Events:** `signup`, `resume_uploaded`, `analysis_run` (with `tool` prop), `analysis_viewed`, `upgrade_prompt_shown`, `upgrade_clicked`, `checkout_started`, `upgrade_completed`, `application_status_changed`, `subscription_canceled`.

`lib/analytics.ts` exposes `track(event, props)` usable from server and client.

---

## 11. Deployment

- **Frontend:** Vercel (auto-deploy from git). Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PRICE_PRO`, `NEXT_PUBLIC_STRIPE_PRICE_LIFETIME`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`, `NEXT_PUBLIC_APP_URL`.
- **Database/Auth/Storage:** Supabase free tier. Run `supabase/migrations/0001_init.sql` in SQL editor. Create storage bucket `resumes` (private). Add Google OAuth creds.
- **Payments:** Stripe — create Pro product (₹299/mo, INR) and Lifetime one-off (₹999). Configure webhook → `/api/stripe/webhook`.
- **AI:** Gemini API free tier key.
- **Analytics:** PostHog Cloud free tier.

See `DEPLOY.md` for the step-by-step.

---

## Engineering principles

1. **Type safety end-to-end.** Zod at every boundary.
2. **Server is the source of truth** for plan/usage. Client only reflects.
3. **AI failure is never fatal.** Validate → retry → graceful error UI.
4. **Every action is traceable.** PostHog + `analytics_events`.
5. **Ship-deployable slices.** Dashboard + auth first; each tool is additive.
