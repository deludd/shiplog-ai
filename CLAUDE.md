# ShipLog AI

AI-powered changelog generator. Connects to GitHub, Azure DevOps, or GitLab, reads commits and merged PRs, uses Claude AI to produce user-friendly changelogs, publishes to a hosted page with embeddable widget. SaaS: Free / $19 / $39 per month.

## Tech Stack
- Next.js 15 (App Router, TypeScript strict, Server Components default)
- Tailwind CSS v4 + shadcn/ui
- Supabase (PostgreSQL, Auth with GitHub OAuth, RLS on every table)
- AI: Anthropic Claude API via @anthropic-ai/sdk (default), OpenAI fallback
- Git providers: GitHub (@octokit/rest), Azure DevOps (REST API v7.1), GitLab (REST API v4)
- Payments: Stripe (Checkout Sessions, Customer Portal, Webhooks)
- Email: Resend
- Hosting: Vercel

## Commands
```
npm run dev          # Dev server localhost:3000
npm run build        # Production build — MUST pass before commits
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
```

## Architecture
```
src/
├── app/
│   ├── (auth)/login/                    # OAuth login page
│   ├── (auth)/api/auth/callback/        # OAuth callback
│   ├── (dashboard)/projects/            # Project list, new, [id] detail
│   ├── (dashboard)/settings/            # Profile, billing
│   ├── (public)/[org]/[project]/changelog/  # Public changelog page (SSR)
│   ├── api/webhooks/github/             # GitHub webhook handler
│   ├── api/webhooks/azure-devops/       # Azure DevOps webhook handler
│   ├── api/webhooks/stripe/             # Stripe webhook handler
│   ├── api/generate/                    # AI changelog generation
│   └── api/widget/[projectId]/          # Embeddable JS widget
├── lib/
│   ├── git/types.ts                     # GitCommit, GitPR, GitRepo interfaces
│   ├── git/github.ts                    # GitHub provider
│   ├── git/azure-devops.ts              # Azure DevOps provider
│   ├── git/gitlab.ts                    # GitLab provider (stub)
│   ├── git/index.ts                     # createGitProvider() factory
│   ├── ai/claude.ts                     # Claude API integration
│   ├── ai/openai.ts                     # OpenAI fallback
│   ├── ai/prompts.ts                    # System prompt for changelog generation
│   ├── ai/index.ts                      # generateChangelog() with auto-fallback
│   ├── supabase/server.ts               # Server client (@supabase/ssr)
│   ├── supabase/client.ts               # Browser client
│   └── stripe.ts                        # Stripe helpers
├── components/ui/                       # shadcn/ui primitives
├── components/changelog/                # Timeline, cards, badges
├── components/dashboard/                # Sidebar, project cards
└── components/marketing/                # Landing page sections
```

## Database (Supabase)
Tables: profiles (extends auth.users, has stripe_customer_id, plan enum free/starter/pro), projects (user_id, name, slug, git_provider enum github/azure-devops/gitlab, repo_full_name, git_access_token, webhook_id, ai_provider enum claude/openai, changelog_tone, is_public, auto_generate), changelog_entries (project_id, title, summary, version_tag, content_json jsonb, status enum draft/published/archived, published_at), changelog_items (entry_id, type enum new/improved/fixed/removed/security, title, description, pr_number, sort_order), subscribers (project_id, email, confirmed, token), webhook_events (provider, external_id for idempotency). RLS on every table. Users CRUD own data. Public reads published entries of public projects.

## Git Provider Abstraction
All providers implement IGitProvider interface: listRepos(), getCommits(), getPullRequests(), setupWebhook(). Factory createGitProvider('github'|'azure-devops'|'gitlab'). All downstream code is provider-agnostic. Azure DevOps uses api-version=7.1, repo path is org/project/repo (3 segments).

## AI Generation
Claude Haiku 4.5 default, Sonnet for Pro plan. Fallback to GPT-4o-mini. System prompt: group changes into New/Improved/Fixed/Removed/Security, rewrite git jargon to user language, generate catchy title + 2-sentence summary, ignore housekeeping commits, output structured JSON.

## Pricing & Limits
- FREE: 1 project, 5 entries/month, "Powered by ShipLog" badge
- STARTER $19/mo: 3 projects, unlimited entries, no badge, widget
- PRO $39/mo: 10 projects, custom domain, email notifications, API access

## Pages
/ = landing (hero, how-it-works 3 steps, features grid, pricing 3 tiers, FAQ, footer). Dark theme, modern, gradients.
/login = OAuth buttons (GitHub, Azure DevOps, GitLab).
/dashboard/projects = card grid of connected projects.
/dashboard/projects/new = choose provider → OAuth → pick repo → create project.
/dashboard/projects/[id] = project detail, recent commits, "Generate Changelog" button, entries list.
/dashboard/projects/[id]/entries/[entryId] = edit draft, publish button.
/dashboard/settings/billing = current plan, upgrade, Stripe portal link.
/{org}/{project}/changelog = PUBLIC page, vertical timeline, colored badges (green=new, blue=improved, yellow=fixed, red=removed, purple=security), subscribe email form.

## Embeddable Widget
Script tag loads JS from /api/widget/[projectId]. Shows badge with update count, opens sidebar with entries on click. Shadow DOM, inline CSS, no external deps.

## Key Rules
- TypeScript strict, no `any`, use `unknown` + type guards
- Server Components by default, "use client" only for interactivity
- Named exports (except page.tsx/layout.tsx)
- @/ import alias for all internal imports
- @supabase/ssr (NOT deprecated @supabase/auth-helpers)
- cookies() is ASYNC in Next.js 15 — always await
- Supabase client created per-request in Server Components
- All tables MUST have RLS enabled
- Stripe webhooks: use request.text() for raw body, NOT request.json()
- Validate API inputs with Zod
- Tailwind CSS v4: NO tailwind.config.ts, use @theme in globals.css, use @import "tailwindcss"
- shadcn/ui components.json: tailwind.config must be empty string ""
- NEVER commit .env files, NEVER log secret values

## Verification — after every change
Run typecheck + lint + build. All must pass.