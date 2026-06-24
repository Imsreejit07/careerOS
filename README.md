# CareerOS

AI-powered career operating system. Everything a student or early-career professional needs to land interviews — in one dashboard.

## Features

- **Resume Analyzer** — ATS score, health score, keyword analysis, recruiter feedback
- **Job Match** — Paste a JD, see match percentage, missing skills, improvement plan
- **Resume Tailoring** — Rewrite your resume to maximize match for a specific role
- **Cover Letter Generator** — Tailored cover letters from your resume + JD
- **Interview Prep** — Technical/behavioral questions, STAR examples, prep tips
- **LinkedIn Optimizer** — Optimized headline, about section, and skill recommendations
- **Application Tracker** — Kanban board for tracking every application

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router, Server Actions, RSC) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS + shadcn/ui |
| Auth | Supabase Auth (email + Google OAuth) |
| Database | Supabase Postgres (RLS, RPCs, triggers) |
| Storage | Supabase Storage (resume PDFs) |
| AI | Gemini 1.5 Flash (free tier, structured JSON output) |
| Payments | Stripe (Pro monthly + Lifetime one-off) |
| Analytics | PostHog (optional, free tier) |
| Hosting | Vercel (free tier) |

## Getting Started

See [DEPLOY.md](DEPLOY.md) for complete setup and deployment instructions.

## Quick Start

```bash
npm install
cp .env.local.example .env.local
# Fill in your env vars (see DEPLOY.md)
npm run dev
```

Open http://localhost:3000.

## Business Model

| Plan | Price | Limits |
|------|-------|--------|
| Free | ₹0 | 2 uses per tool per month |
| Pro | ₹299/mo | Unlimited everything |
| Lifetime | ₹999 one-time | Unlimited forever |

## Project Structure

```
src/
├── app/          # 18 routes (pages + API)
├── components/   # 25+ UI components (shadcn + custom)
├── lib/          # Core modules (supabase, AI, stripe, analytics, utils)
├── actions/      # Server actions (auth, resume, analyze, tracker, billing)
├── providers/    # Theme + PostHog
├── types/        # TypeScript definitions + Supabase DB types
└── middleware.ts  # Auth gate
```

## License

All rights reserved. This is a commercial product.
