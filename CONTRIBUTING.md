# Contributing to VendorFlow

Thank you for helping improve VendorFlow!

## Development Workflow

1. Fork the repository and create a feature branch (`feat/short-description` or `fix/short-description`).
2. Install dependencies: `npm install`.
3. Run checks before opening a pull request:
   - `npm run typecheck`
   - `npm run lint`
   - `npm test`
   - `npm run build`
4. Keep changes modular, typed, and aligned with the design system (`#14213D` navy, `#625BFF` indigo, `#16B8A6` teal, `#F7F8FC` canvas).

## Security Guidelines

- Never commit `.env.local`, API keys, service role keys, or real supplier documents.
- Never weaken organization-level tenant isolation or Row Level Security policies.
- Add or update tests in `tests/security.test.ts` when changing RBAC, tokens, CSV export, or approval rules.

## Questions & Custom Features

Reach out to `gelotayush@gmail.com` or open a GitHub Issue.
