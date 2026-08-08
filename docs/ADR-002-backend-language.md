# ADR-002: Backend language — Node.js/TypeScript

**Status:** ACCEPTED
**Date:** 2026-08-08
**Deciders:** project owner

## Context

Project.md §1 leaves the backend open: "Node.js/TypeScript (or Python/FastAPI if the team prefers)."

## Decision

Node.js + TypeScript, with Fastify as the HTTP layer.

## Rationale

The deciding factor is `packages/shared`. The architecture (Project.md §2) makes the Structured Tax Data Store the single source of truth that both the AI layer and the partner API read from and write to. Its schemas are validated in three places: the browser form, the API boundary, and the LLM extraction output (Phase 2.1 constrains extraction against a Zod/Pydantic schema).

With one language, that schema is defined once and imported everywhere. With a Python backend it is defined twice — Zod on the frontend, Pydantic on the backend — and the two drift. Schema drift on a system where the artifact is a filed tax return is a materially worse failure mode than the ecosystem advantages Python would bring.

## Consequences

- **Positive:** one type definition per tax concept, shared end to end; one toolchain in CI; one dependency audit surface.
- **Negative:** the OCR/document-AI ecosystem is stronger in Python. If Phase 2's fallback OCR needs heavy custom image preprocessing, that work runs as a separate Python service behind a queue rather than in-process — an accepted cost, since the fallback path is expected to be narrow.
- Background jobs use BullMQ/Redis rather than Celery.

## Alternatives considered

**Python/FastAPI** — better ML tooling, more natural if extraction work grows deep. Rejected on schema duplication, above.
