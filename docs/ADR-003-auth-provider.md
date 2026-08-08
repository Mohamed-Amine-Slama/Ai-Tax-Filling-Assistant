# ADR-003: Auth provider — Clerk

**Status:** ACCEPTED (revisit at Phase 6 vendor risk assessment)
**Date:** 2026-08-08
**Deciders:** project owner

## Context

Project.md Phase 1.1: "Implement auth with MFA (email/password + TOTP or passkeys). Do not launch without MFA." §1 offers Clerk, Auth0, or custom + WebAuthn.

## Decision

Clerk, with MFA enforced at the organization level before any non-synthetic user exists.

## Rationale

MFA and passkey support are available immediately rather than being something we implement, and Next.js App Router integration is first-class. Given the pilot is deliberately narrow (Project.md §7.1), spending Phase 1 building session management, TOTP enrolment, and account recovery ourselves buys nothing the product needs — while adding security surface we would then own.

## Consequences

- **Positive:** MFA/passkeys on day one; account recovery and session management are the vendor's problem; faster path through Phase 1.
- **Negative:** a third party holds user identity. This adds a required line item to the Phase 6 vendor risk assessment (COMPLIANCE.md §2) and a DPA.
- **Constraint:** Clerk holds identity only. No tax data, SSNs, or financial figures go into Clerk user metadata — that data stays in our encrypted store or with the filing partner. This boundary must be checked in code review.
- **Migration risk:** if Phase 6 legal review finds the vendor arrangement unacceptable, swapping providers touches every authenticated route. Mitigate by keeping Clerk access behind a thin internal auth helper rather than calling the SDK from route handlers directly — the same insulation pattern as `TaxCalcService`.

## Alternatives considered

- **Auth0** — stronger enterprise compliance paperwork, which would help the Phase 6 story. Heavier setup and higher cost; revisit if the vendor risk assessment demands it.
- **Custom + WebAuthn** — no third-party identity vendor and full control of the PII boundary. Rejected for Phase 1: significantly more work and more owned security surface, on the part of the system with the least product differentiation.
