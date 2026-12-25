# VendorFlow

> **Every supplier. Every document. Every decision. One place.**

VendorFlow is a free, open-source supplier operations management SaaS designed for small and medium-sized businesses, manufacturing, construction, logistics, IT, and service providers.

It combines supplier onboarding, private compliance document management, expiration reminders, approval workflows, notifications, reporting, and a separate privacy-conscious Master Administration console.

---

## Features

- **Public Marketing Website**: Homepage with interactive animated product preview, Features, Solutions, Free Pricing ($0 / Forever), About, Documentation, and Contact forms.
- **Supplier Management**: Searchable table & grid views, 8 lifecycle statuses, dedicated supplier profiles, internal notes, contacts, activity history, bulk actions, archive confirmation dialogs, and formula-safe CSV export.
- **Self-Service Supplier Onboarding**: CSPRNG invitation tokens (SHA-256 hash stored only), mobile-friendly `/portal/[token]` registration portal, save-draft & resume later, and automatic review request creation.
- **Private Document Vault & Expiry Monitor**: Versioned documents, private Supabase Storage bucket, server-side signed URLs, 30/14/7/0-day deduplicated reminders via `POST /api/cron/expiry-check`, and miniature document-preview cards.
- **Approval Workflows**: Create, assign, approve, reject, or request corrections with comment timelines and self-approval blocking policy.
- **Notifications & Email**: In-app notification centre with read/unread state & preferences, plus optional Resend transactional emails.
- **Reports & Analytics**: Organization-scoped status/compliance charts, expiration reports, print-friendly layouts, and safe CSV exports.
- **Separate Master Admin Console (`/master-admin`)**: Server-side gated by `MASTER_ADMIN_EMAIL`, offering aggregate platform metrics, user management, feature flags, maintenance mode, audit logs, and consent-gated first-party page analytics—without unrestricted access to tenant supplier documents.

---

## Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Framer Motion, Lucide Icons, Recharts, Zod
- **Backend & Database**: Supabase (PostgreSQL, Auth, Row Level Security, Private Storage), Next.js Route Handlers
- **Email**: Resend (optional; graceful fallback keeps in-app notifications functional)
- **Deployment**: Vercel

---

## Local Setup

```bash
git clone https://github.com/ayush0033/VendorFlow.git
cd VendorFlow
npm install
cp .env.example .env.local
npm run dev
```

Visit `http://localhost:3001`.

### Demo Mode vs. Live Supabase Mode

- When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are **not** configured, VendorFlow runs in a clearly labeled **Local Demo Environment** persisted to `data/vendorflow-demo.json` (git-ignored) containing fictional sample data.
- When Supabase credentials **are** configured, real authentication, PostgreSQL persistence, RLS tenant isolation, and private Storage signed URLs activate.

---

## Supabase Database Setup

1. Create a new Supabase project.
2. Execute the migrations in order inside the SQL Editor:
   - `supabase/migrations/20261225000001_initial_schema.sql`
   - `supabase/migrations/20261225000002_rls_and_security.sql`
   - `supabase/migrations/20261225000003_storage_and_triggers.sql`
3. Run `supabase/seed.sql` to create default feature flags and singleton application settings (no fake production users).
4. Set environment variables from `.env.example` (including `MASTER_ADMIN_EMAIL=gelotayush@gmail.com`).

---

## Verification Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

---

## Deployment on Vercel

1. Push this repository to GitHub.
2. Import into Vercel and configure the environment variables from `.env.example`.
3. `vercel.json` schedules the daily expiration monitor (`/api/cron/expiry-check`). Make sure `CRON_SECRET` is set in Vercel.

---

## Security & Compliance Note

VendorFlow implements tenant-isolated RLS policies, RBAC, hashed invitation tokens, private storage buckets, short-lived signed URLs, rate limiting on public endpoints, CSV formula-injection neutralization, audit logging, and opt-in first-party analytics. Deployments subject to GDPR or industry certifications should perform their own legal review, data-processing agreements, backup verification, and security audits.

---

## Support Open-Source Development

Enjoying VendorFlow? Help support independent open-source development:

[Support VendorFlow ☕](https://buymeacoffee.com/gelotayushf)

Custom functionality or business inquiries: **gelotayush@gmail.com**

## License

MIT License — see [LICENSE](./LICENSE).
