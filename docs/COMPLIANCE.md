# Compliance Checklist

> **Status: NOT COMPLETE. This product must not handle real taxpayer data until every item below is checked off with a named owner and a date.**

**Owner:** `TODO: ASSIGN` — a single named human is accountable for this document. Phase 0's definition of done requires this field to be filled in.
**Last reviewed:** never
**Gates:** Phase 6 sign-off gates production launch (Project.md §6).

---

## How to use this file

Every item is `[ ]` until a named person has verified it and recorded the date. "Claude Code scaffolded it" is never sufficient evidence for a compliance item — several of these require a licensed professional or counsel, and are marked `LEGAL REVIEW REQUIRED`.

---

## 1. Entity, licensing, and preparer status

- [ ] **TODO: LEGAL REVIEW REQUIRED** — Business entity formed and registered. Owner: `TODO`
- [ ] **TODO: LEGAL REVIEW REQUIRED** — Determine who is the "tax return preparer" of record: this product, or the filing partner. This determination drives nearly every item below. Owner: `TODO`
- [ ] **TODO: LEGAL REVIEW REQUIRED** — IRS Circular 230 exposure assessment completed and documented. Owner: `TODO`
- [ ] **TODO: LEGAL REVIEW REQUIRED** — Determine whether a PTIN and/or EFIN is required for the entity, or whether the partner's authorization covers the arrangement. Owner: `TODO`
- [ ] **TODO: LEGAL REVIEW REQUIRED** — E&O insurance bound, **or** written confirmation that the filing partner's accuracy guarantee fully covers this use. Verbal assurance is not sufficient. Owner: `TODO`

## 2. Data security controls

Mapped to IRS Publication 4557 (Safeguarding Taxpayer Data) and the GLBA Safeguards Rule.

- [ ] Written Information Security Plan (WISP) exists — Pub 4557 requires one. Owner: `TODO`
- [ ] Encryption in transit: TLS 1.2+ enforced on all external endpoints. Owner: `TODO`
- [ ] Encryption at rest: database, object storage, and backups, with customer-managed KMS keys. Owner: `TODO`
- [ ] No raw SSNs stored. Last-4 plus KMS-envelope-encrypted full value only where unavoidable; prefer the partner API holding the sensitive fields. _Structurally enforced in `packages/shared/src/pii.ts` — verify no code path bypasses it._ Owner: `TODO`
- [ ] Least-privilege access control; production data access requires MFA and is logged. Owner: `TODO`
- [ ] MFA enforced for all end users (Project.md Phase 1.1) and all internal operators. Owner: `TODO`
- [ ] Immutable audit log of every read/write of tax data (`who, what, when, from where`), stored separately from application logs. Owner: `TODO`
- [ ] PII redaction verified in logs, error tracking (Sentry), and LLM prompts. _Registry in `packages/shared/src/pii.ts`; wired into the API logger._ Owner: `TODO`
- [ ] Incident response plan documented, including the FTC Safeguards breach-notification obligation and IRS Stakeholder Liaison contact. Owner: `TODO`
- [ ] Vendor risk assessment for: filing partner, Anthropic, Clerk, OCR fallback vendor, cloud provider, error tracking. Owner: `TODO`
- [ ] Signed agreements (DPA/BAA-equivalent) with each vendor above. Owner: `TODO`

## 3. AI-specific controls

- [ ] Verified that no LLM output reaches a filed form without passing through the partner's deterministic engine (Project.md §0.1). Owner: `TODO`
- [ ] **Prompt injection blast radius tested**: a malicious uploaded "document" cannot exfiltrate another user's data, escalate privileges, or reach production secrets. This is an explicit Phase 6 definition-of-done item, not a nice-to-have. Owner: `TODO`
- [ ] Deduction eligibility comes from the versioned rules reference, not model parametric knowledge (Project.md §4.1). Owner: `TODO`
- [ ] Rate limiting and cost monitoring on all AI endpoints. Owner: `TODO`
- [ ] Human review checkpoint is genuinely blocking and cannot be bypassed by an API caller. Owner: `TODO`

## 4. User-facing legal

- [ ] **TODO: LEGAL REVIEW REQUIRED** — Terms of Service. Owner: `TODO`
- [ ] **TODO: LEGAL REVIEW REQUIRED** — Privacy Policy, including the GLBA privacy notice. Owner: `TODO`
- [ ] **TODO: LEGAL REVIEW REQUIRED** — IRC §7216 consent for use/disclosure of tax return information. This is a specific, formally worded consent — generic ToS acceptance does not satisfy it. Owner: `TODO`
- [ ] **TODO: LEGAL REVIEW REQUIRED** — Accuracy guarantee wording, and what it actually commits the business to. Owner: `TODO`
- [ ] **TODO: LEGAL REVIEW REQUIRED** — Disclosure that AI is used, and what it is and is not used for. Owner: `TODO`
- [ ] **TODO: LEGAL REVIEW REQUIRED** — State-specific preparer disclosures for the pilot state. Owner: `TODO`

## 5. Data lifecycle

- [ ] Retention policy documented. Note: IRC §6107 / Circular 230 impose record-retention duties that may conflict with "delete everything on request" — resolve this with counsel rather than picking one. Owner: `TODO`
- [ ] Working "delete my data" flow implemented and tested. Owner: `TODO`
- [ ] Backup retention and restore tested. Owner: `TODO`

## 6. Pre-launch security verification

- [ ] Dependency audit clean (`pnpm audit`), no known-exploitable criticals. Owner: `TODO`
- [ ] Secrets scanning in CI. _Wired in `.github/workflows/ci.yml`._ Owner: `TODO`
- [ ] Penetration test, or at minimum an automated DAST scan, completed before any real PII is handled. Owner: `TODO`
- [ ] Licensed tax professional spot-checked the first pilot cohort's returns (Project.md Phase 7.3). Owner: `TODO`

---

## Open questions for the team

These are flagged in Project.md §5 as decisions Claude Code must **not** make unilaterally:

1. Filing partner: Column Tax vs. April vs. Taxfyle — see `ADR-001-filing-partner.md`.
2. Whether this product eventually becomes an IRS Authorized e-file Provider itself.
3. Business entity and liability structure.
4. Exact wording of user-facing disclosures and guarantees.
