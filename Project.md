# AI Tax Filing Assistant — Build Plan

**Purpose of this file:** step-by-step build instructions for Claude Code to scaffold, implement, and harden an AI-powered tax filing assistant. Work through phases in order. Do not skip Phase 0. Do not attempt to build a custom IRS e-file/calculation engine — this plan uses a certified embedded tax-filing API as the system of record for calculations and submission (see Phase 3 for why and how).

---

## 0. Non-negotiable constraints (read first)

1. **The LLM never computes tax liability.** All tax math, form generation, and IRS/state submission go through a certified tax-calculation/e-file partner API (Column Tax, April, or Taxfyle — pick one in Phase 3). The LLM's job is document extraction, conversation, deduction _discovery_ (surfacing candidates for the calc engine / user to confirm), and explanation. Never let a model output a number that ends up on a filed form without it having passed through the deterministic engine.
2. **No submission without human confirmation.** Every return must be explicitly reviewed and approved by the user (and ideally summarized line-by-line) before the app calls the filing API's submit endpoint.
3. **Treat all tax documents and PII as regulated data from day one.** Encryption at rest and in transit, least-privilege access, audit logging, and a documented data retention/deletion policy are Phase 0/1 requirements, not later hardening.
4. **This plan assumes US federal + one pilot state.** Do not add multi-state support until the single-state pipeline is fully tested (see Phase 7).
5. **Legal review checkpoint.** Before Phase 6 (compliance hardening) ships to real users, a human must confirm: business entity structure, Circular 230 exposure (are you a "tax return preparer"?), required disclosures, E&O insurance, and Terms of Service / liability language. Claude Code should scaffold placeholders for these but flag them clearly as `TODO: LEGAL REVIEW REQUIRED`.

---

## 1. Tech stack

| Layer               | Choice                                                                             | Notes                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Frontend            | Next.js (React, TypeScript)                                                        | Server components for sensitive data fetches; App Router                                                                     |
| Backend             | Node.js/TypeScript (or Python/FastAPI if the team prefers)                         | Keep API layer thin; business logic in services                                                                              |
| Database            | PostgreSQL                                                                         | Encrypt sensitive columns (SSN, DOB) with application-level encryption (e.g., `pgcrypto` or KMS-wrapped envelope encryption) |
| File/object storage | S3-compatible bucket, private, versioned                                           | For uploaded documents; signed URLs only                                                                                     |
| AI/LLM              | Claude API (Anthropic)                                                             | Document extraction (vision), deduction interview agent, explanation generation                                              |
| OCR/extraction      | Claude vision + fallback OCR (e.g., Textract/Document AI) for low-confidence cases |                                                                                                                              |
| Tax calc/e-file     | Column Tax API **or** April API (choose one — see Phase 3.1)                       | System of record for all tax math and IRS/state submission                                                                   |
| Auth                | Auth provider with MFA support (e.g., Clerk, Auth0, or custom + WebAuthn)          | MFA required given data sensitivity                                                                                          |
| Background jobs     | Queue (e.g., BullMQ/Redis or SQS)                                                  | For OCR, extraction, and long-running filing status polls                                                                    |
| Infra               | Docker + your cloud of choice                                                      | SOC 2-eligible provider (AWS/GCP/Azure)                                                                                      |
| Monitoring          | Structured logging + error tracking (Sentry) + audit log table                     | Audit log is separate from app logs and immutable                                                                            |

---

## 2. High-level architecture

```
User (web/mobile)
   │
   ▼
Frontend (Next.js)
   │
   ▼
API Gateway / BFF
   │
   ├──> Auth Service (MFA, session mgmt)
   │
   ├──> Document Service ──> Object Storage (encrypted)
   │        │
   │        └──> Extraction Pipeline (queue) ──> Claude Vision + OCR fallback
   │                     │
   │                     └──> Structured Tax Data Store (per-user, encrypted)
   │
   ├──> Deduction Interview Agent (Claude, tool-use)
   │        │
   │        └──> reads Structured Tax Data + asks targeted questions
   │
   ├──> Tax Calc/File Service ──> Column Tax / April API (system of record)
   │        │
   │        └──> Review Summary Generator (Claude explains, does NOT compute)
   │
   ├──> Human Review & Approval Step (blocking, explicit consent)
   │
   └──> Submission Service ──> Filing Partner API ──> IRS/State (MeF)
                │
                └──> Status Polling ──> Notifications
```

Key principle: the **Structured Tax Data Store** is the single source of truth that both the AI layer and the filing partner API read from/write to. The AI never talks to the IRS directly — it only ever talks to the filing partner's API.

---

## 3. Phase-by-phase build steps

### Phase 0 — Project setup & guardrails (Day 1)

1. `git init`, set up monorepo structure:
   ```
   /apps/web        (Next.js frontend)
   /apps/api        (backend services)
   /packages/shared (types, validation schemas)
   /infra           (IaC, Docker, deploy configs)
   /docs            (this file, ADRs, compliance notes)
   ```
2. Set up TypeScript strict mode, ESLint, Prettier, pre-commit hooks.
3. Set up `.env.example` with placeholders for all secrets (never commit real secrets):
   ```
   ANTHROPIC_API_KEY=
   DATABASE_URL=
   S3_BUCKET=
   S3_KMS_KEY_ID=
   TAX_PARTNER_API_KEY=       # Column Tax / April sandbox key
   TAX_PARTNER_ENV=sandbox
   AUTH_PROVIDER_KEY=
   ```
4. Create `/docs/COMPLIANCE.md` with a checklist stub (see Phase 6) so it's visible from day one.
5. Set up CI (lint, typecheck, test) on every PR before any feature work begins.
6. Provision a Postgres instance with encryption at rest enabled; do NOT store raw SSNs — store last-4 + a KMS-encrypted full value if needed at all, and prefer letting the filing partner API hold the sensitive fields where possible.

**Definition of done:** empty app builds, deploys to a staging environment, CI is green, and `/docs/COMPLIANCE.md` exists with an owner assigned.

---

### Phase 1 — Auth, user model, document upload (Week 1)

1. Implement auth with MFA (email/password + TOTP or passkeys). Do not launch without MFA.
2. Build user profile model: filing status, dependents, state of residence, prior-year AGI (for identity verification with IRS if needed).
3. Build the document upload flow:
   - Drag-and-drop / mobile camera capture
   - Client-side file type/size validation
   - Direct-to-S3 upload via signed URL (never proxy large files through your app server unencrypted)
   - Store a document record: `{id, user_id, type (unclassified initially), s3_key, uploaded_at, status}`
4. Build an audit log table: every read/write of tax data records `who, what, when, from where`. This is required for compliance and for debugging extraction errors later.

**Definition of done:** a user can sign up with MFA, log in, and upload a photo/PDF of a document that lands encrypted in storage with an audit trail entry.

---

### Phase 2 — Document extraction pipeline (Weeks 2–3)

1. Build a background job triggered on upload:
   - Step 1: **Classify** the document (W-2, 1099-NEC, 1099-INT, 1099-DIV, 1098 mortgage interest, K-1, receipt, other) using Claude vision with a constrained classification prompt.
   - Step 2: **Extract** structured fields for the identified type using a JSON-schema-constrained prompt (define a Zod/Pydantic schema per document type first, then prompt Claude to fill it, validating output against the schema).
   - Step 3: **Confidence scoring** — if any required field has low model confidence (ask the model to self-report per-field confidence, or use a second extraction pass and diff), flag the document for manual user confirmation instead of auto-accepting.
2. Build a review UI where the user sees the extracted fields next to the original document image and can correct any value before it's saved to the Structured Tax Data Store.
3. Persist extracted, user-confirmed data into typed tables (`w2_records`, `1099_records`, etc.) linked to the user and tax year.
4. Write a test suite with a set of anonymized/synthetic sample documents per type (W-2, various 1099s at minimum) and assert extraction accuracy before moving on.

**Definition of done:** uploading a real (test) W-2 and 1099 produces correctly structured, user-confirmed data in the database, with low-confidence fields routed to manual review rather than silently accepted.

---

### Phase 3 — Tax calculation & filing integration (Weeks 3–5)

1. **Choose a filing partner** and get sandbox API access:
   - Column Tax — API-first, IRS-authorized e-file provider, offers accuracy/refund guarantees.
   - April — embedded AI-assisted tax engine, pre-fill support, national e-file coverage.
   - Evaluate both on: supported forms/schedules, state coverage, sandbox quality, pricing per return, SLA on accuracy guarantees. Document the decision in `/docs/ADR-001-filing-partner.md`.
2. Build the `TaxCalcService` abstraction layer in your backend — do NOT call the partner API directly from routes. This isolates you if you ever need to switch partners.
   ```ts
   interface TaxCalcService {
     createReturn(userId, taxYear): Promise<ReturnId>;
     pushStructuredData(returnId, data): Promise<void>;
     getCalculatedSummary(returnId): Promise<TaxSummary>; // partner-computed, not LLM-computed
     submitReturn(returnId, userConfirmation): Promise<SubmissionStatus>;
     getSubmissionStatus(returnId): Promise<SubmissionStatus>;
   }
   ```
3. Map your Structured Tax Data Store fields to the partner API's expected schema. Write integration tests against the partner's sandbox for: single W-2 filer, W-2 + 1099-NEC filer, filer with dependents.
4. Implement status polling/webhooks for submission state (accepted, rejected, needs correction) and surface rejections back to the user in plain language (generated by Claude from the partner's error payload — again, explanation only, not recalculation).

**Definition of done:** a synthetic test user's data flows from your Structured Tax Data Store into the partner sandbox, gets a calculated summary back, and a mock submission returns a status you can display.

---

### Phase 4 — AI deduction/credit discovery agent (Weeks 5–6)

1. Build a conversational agent (Claude with tool use) whose tools are read-only queries against the user's Structured Tax Data Store plus a curated, versioned **rules reference** (not the model's parametric knowledge) describing common deductions/credits eligibility criteria for the current tax year (home office, student loan interest, charitable contributions, dependent care, education credits, etc.). Keep this rules reference as structured data your team maintains and versions — do not let the model freelance on eligibility criteria.
2. The agent's flow per session:
   - Read what's already known about the user (filing status, income sources, dependents).
   - Ask only the questions still needed to check eligibility for deductions relevant to the user's situation (skip irrelevant ones — don't ask a W-2-only filer about business mileage).
   - For each candidate deduction the user confirms applies, write a structured "claimed deduction candidate" record with the user's answer and a citation to the rule.
   - Never write directly to the return — candidates flow to the Tax Calc partner API as inputs, which computes the actual effect on the return.
3. Build the "why this deduction" explanation surface: for every suggested deduction, show a plain-language explanation and the underlying rule citation, so the user (and any human reviewer) can sanity-check it.

**Definition of done:** a synthetic user with a home office and student loans is asked targeted questions, confirms both, and both show up as structured candidate deductions with explanations, which then flow into the partner API and affect the calculated refund/liability.

---

### Phase 5 — Review, approval, and submission flow (Week 7)

1. Build a full return summary screen: income, deductions/credits claimed, calculated refund/liability — all numbers sourced directly from the partner API's calculated summary, not regenerated by the LLM.
2. Require explicit, itemized user approval (checkbox per major section, or a single "I have reviewed and confirm this is accurate" with the full summary rendered above it — pick based on your compliance review).
3. Only after approval, call `submitReturn`. Log the approval event (who, when, what version of the return) to the audit log — this is your evidentiary record.
4. Build the post-submission experience: status tracking, amendment flow entry point (even if amendments route to human support initially), and support escalation path.

**Definition of done:** a synthetic end-to-end return goes from document upload → extraction → deduction interview → calculated summary → explicit user approval → sandbox submission → status displayed to user.

---

### Phase 6 — Compliance, security, and legal hardening (Weeks 7–8, gates production launch)

1. Complete `/docs/COMPLIANCE.md` with sign-off on:
   - Business entity/registration and whether you or your filing partner is the "tax return preparer" of record.
   - IRS Circular 230 exposure assessment.
   - Data security controls mapped to IRS Publication 4557 and GLBA safeguards (encryption, access control, incident response plan, vendor risk assessment of your filing partner and any OCR vendor).
   - E&O insurance in place (or fully covered by partner's accuracy guarantee — get this in writing).
   - Terms of Service, Privacy Policy, and required IRS/state disclosures reviewed by counsel.
2. Security pass: dependency audit, secrets scanning in CI, penetration test (or at minimum an automated DAST scan) before handling real PII.
3. Data retention/deletion: implement a documented policy and a working "delete my data" flow.
4. Rate-limit and monitor the AI extraction and interview endpoints for abuse/cost control.

**Definition of done:** every item above has an owner and a checked-off status; production secrets are not touchable by the AI extraction pipeline's blast radius (i.e., a prompt injection in a malicious uploaded "document" cannot exfiltrate other users' data — test this explicitly).

---

### Phase 7 — Testing, pilot, and narrow launch (Weeks 8–10)

1. Scope the pilot narrowly: **W-2 employees only, single state, standard deduction + a small set of well-tested itemized deductions/credits.** Explicitly block self-employment, K-1s, crypto, and multi-state in the UI with a "coming soon" message rather than silently mishandling them.
2. Build a golden-path test suite covering at least 10 synthetic filer profiles spanning the supported scope, with known-correct expected outcomes, run against the partner sandbox on every deploy.
3. Recruit a small internal/friends-and-family pilot group; require a licensed tax professional to spot-check a sample of completed returns before real submission, at least for the first pilot cohort.
4. Track: extraction accuracy rate, time-to-file, deduction-find rate vs. standard deduction baseline, and any partner API rejection rate. Set explicit go/no-go thresholds before expanding scope (e.g., additional states, self-employment income).

**Definition of done:** a defined pilot cohort successfully files real returns through the full pipeline, with human spot-checks confirming accuracy, and metrics captured to decide on scope expansion.

---

## 4. Expansion roadmap (post-pilot, not in initial build)

- Additional states
- Self-employment / Schedule C support
- Investment income (Schedule D, crypto)
- Year-round tax planning features (withholding optimization, estimated tax payments)
- Multi-year data reuse (pre-fill from prior year)

Do not start on these until Phase 7's go/no-go metrics are met for the pilot scope.

---

## 5. Open decisions Claude Code should flag to the team, not decide unilaterally

- Filing partner choice (Column Tax vs. April vs. Taxfyle) — pricing and contract terms need human negotiation.
- Whether the product itself becomes an IRS Authorized e-file Provider eventually, or stays permanently on top of a partner.
- Business entity/liability structure and insurance — legal/finance decision.
- Exact wording of user-facing disclosures and guarantees — legal review required before shipping copy.
