# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in VendorFlow, please do **not** open a public GitHub issue.

Instead, email **gelotayush@gmail.com** with:
- A clear description of the issue and affected route/module.
- Steps to reproduce.
- Any suggested remediation.

You can expect an acknowledgment within 72 hours.

## Core Security Controls

- **Tenant Isolation**: Supabase Row Level Security (RLS) restricts every business table by `organization_id`.
- **Master Admin Scoping**: `/master-admin` is enforced server-side via `MASTER_ADMIN_EMAIL` and intentionally excludes unrestricted access to tenant supplier documents.
- **Invitation Tokens**: Generated with CSPRNG (`crypto.randomBytes(32)`), stored exclusively as SHA-256 hashes, verified via `crypto.timingSafeEqual`.
- **Document Vault**: Private Supabase Storage bucket accessed via short-lived signed URLs after server authorization.
- **Safe CSV Exports**: Formula-injection mitigation (CWE-1236) prefixes `=`, `+`, `-`, `@`, tab, and CR cells.
- **Remaining Compliance Work**: Self-hosters should configure distributed rate limiting (e.g., Upstash Redis), automated backups, log retention policies, legal DPAs, and independent penetration testing prior to regulated production use.
