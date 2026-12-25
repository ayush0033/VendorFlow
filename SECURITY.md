# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability or glitch in VendorFlow, please do **not** open a public GitHub issue or disclose it publicly before a fix is available.

Instead, email **gelotayush@gmail.com** with:
- A clear description of the vulnerability and affected route/module.
- Minimal steps to reproduce.
- Any suggested remediation.
- Your GitHub profile URL (or display name) if you would like credit upon verification.

You can expect an acknowledgment within 72 hours.

---

## No Monetary Reward — Security Glitch Finders Recognition

VendorFlow is a **free, independent, open-source project**. Because of this, **we do not offer financial bug bounties or cash rewards** for security reports.

However, we deeply value responsible security researchers! Every verified, responsibly disclosed vulnerability earns a permanent spot in our **Security Glitch Finders** section below (and linked from our README), showcasing your profile to the open-source community.

### Security Glitch Finders (Hall of Fame)

> *No verified vulnerabilities reported yet — be the first responsible researcher listed here!*

<!-- Example entry format:
| Researcher | Profile | Summary | Date |
| --- | --- | --- | --- |
| Name / Handle | https://github.com/username | Short non-sensitive summary | YYYY-MM-DD |
-->

---

## Layered Encryption & Security Architecture

VendorFlow applies defense-in-depth across transit, storage, access control, and browser security:

- **In-Transit Encryption**: Production deployments enforce HTTPS / TLS 1.3 via AWS Amplify Hosting with `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`.
- **Authenticated Field Encryption at Rest (`AES-256-GCM`)**: Sensitive supplier fields (`registrationNumber`, `taxReference`, and onboarding portal `draftPayload`) are encrypted server-side using `crypto` AES-256-GCM (`enc:v1:<iv>:<tag>:<ciphertext>`) with a 96-bit random IV and 128-bit authentication tag keyed by `VENDORFLOW_ENCRYPTION_KEY`. Tampering is detected and rejected on decryption.
- **Optional Client-Side End-to-End File Encryption (Web Crypto API)**: Users can encrypt sensitive compliance files directly inside the browser (`PBKDF2-SHA256` with 310,000 iterations → `AES-256-GCM`) inside **Settings → Encrypted File Tool** before uploading. Because keys never leave the browser, lost passphrases cannot be recovered by VendorFlow.
- **Strict Tenant Isolation**: Supabase Row Level Security (RLS) restricts every business table by `organization_id`.
- **Master Admin Scoping**: `/master-admin` is enforced server-side via `MASTER_ADMIN_EMAIL` and intentionally excludes unrestricted access to private tenant supplier documents.
- **Invitation Token Security**: Generated via CSPRNG (`crypto.randomBytes(32)`), stored exclusively as SHA-256 hashes, and verified with `crypto.timingSafeEqual`.
- **Private Document Vault**: Private Supabase Storage bucket (`supplier-documents`) accessed solely via short-lived signed URLs after server authorization.
- **Browser & API Hardening**: Strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `Referrer-Policy`, `Permissions-Policy`, CSRF same-origin enforcement on state-changing `/api/*` routes, sliding-window rate limiting on public routes, and CSV formula-injection neutralization (CWE-1236).

## Honest Scope & Remaining Production Work

VendorFlow implements strong technical encryption and access-control foundations. Before claiming formal regulatory compliance (e.g., GDPR, SOC 2, ISO 27001), self-hosters and operators should configure:
- An explicit 256-bit `VENDORFLOW_ENCRYPTION_KEY` stored in AWS Amplify / secret manager (never in source control).
- Distributed rate limiting (e.g., Upstash Redis) across serverless instances.
- Regular PostgreSQL backups, key rotation procedures, legal DPAs, and independent penetration testing.
