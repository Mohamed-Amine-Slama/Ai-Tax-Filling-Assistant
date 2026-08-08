# ADR-001: Filing partner selection

**Status:** OPEN — blocked on a human decision. Do not implement against a specific partner SDK until this is resolved.
**Date:** —
**Deciders:** `TODO: ASSIGN`

## Context

Project.md §0.1 makes the filing partner the system of record for all tax math and IRS/state submission. The LLM never computes liability. That makes this the single highest-leverage vendor decision in the build: it determines supported forms, state coverage, per-return cost, and who carries accuracy liability.

Project.md §5 explicitly lists this as a decision requiring human negotiation — pricing and contract terms are not something to settle unilaterally.

## Candidates

|                      | Column Tax                        | April                       | Taxfyle                            |
| -------------------- | --------------------------------- | --------------------------- | ---------------------------------- |
| Model                | API-first embedded filing         | Embedded AI-assisted engine | Human-pro marketplace + API        |
| e-file authorization | IRS-authorized provider           | National e-file coverage    | Authorized, pro-mediated           |
| Accuracy guarantee   | Offers one — get scope in writing | Confirm scope               | Human preparer in the loop         |
| Best fit if          | You want pure API, own the UX     | You want pre-fill support   | You want a human reviewer built in |

## Evaluation criteria

Score each candidate before deciding:

1. **Supported forms/schedules** — must cover the pilot scope (W-2, standard deduction, common credits) with headroom for the §4 expansion roadmap.
2. **State coverage** — the pilot state at minimum; check the expansion path.
3. **Sandbox quality** — can Phase 3's integration tests actually run? A weak sandbox blocks the whole golden-path suite in Phase 7.2.
4. **Pricing per return** — including whether it changes at volume.
5. **Accuracy guarantee SLA** — get the exact scope in writing. This directly determines whether E&O insurance is separately required (COMPLIANCE.md §1).
6. **Preparer-of-record status** — does using this partner make them or us the "tax return preparer"? Drives Circular 230 exposure.
7. **Security posture** — SOC 2 report, DPA terms, subprocessor list.

## Decision

`TODO: record the choice, the score against each criterion above, and the contract terms that drove it.`

## Consequences

`TODO: fill in after deciding.`

## Insulation

Regardless of choice, all partner calls go through the `TaxCalcService` interface (Project.md §3.2). No route handler calls a partner SDK directly. This keeps the switching cost bounded if the contract or coverage turns out wrong.
