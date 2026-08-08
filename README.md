# AI Tax Filing Assistant

AI-assisted tax preparation. The build plan is in [`Project.md`](./Project.md); work proceeds phase by phase.

> **Status: Phase 0 (scaffold).** Not a functioning product. Do not put real taxpayer data anywhere near this yet — see [`docs/COMPLIANCE.md`](./docs/COMPLIANCE.md).

## The one rule that shapes everything

**The LLM never computes tax liability.** All tax math, form generation, and IRS/state submission go through a certified filing partner API, which is the system of record. The model does document extraction, conversation, deduction _discovery_, and explanation — nothing that produces a number on a filed form.

Nothing is ever submitted without explicit human review and approval.

## Layout

```
apps/web         Next.js frontend (App Router, TypeScript)
apps/api         Fastify backend (TypeScript)
packages/shared  Types and Zod schemas shared by both — single source of truth
infra            Docker Compose, database init, deployment config
docs             Compliance checklist and architecture decision records
```

## Getting started

```bash
pnpm install
cp .env.example .env      # fill in the placeholders
pnpm infra:up             # Postgres + Redis
pnpm dev                  # web on :3000, api on :4000
```

| Command          | What it does                |
| ---------------- | --------------------------- |
| `pnpm build`     | Build all packages          |
| `pnpm lint`      | ESLint across the workspace |
| `pnpm typecheck` | TypeScript, strict mode     |
| `pnpm test`      | Vitest suites               |
| `pnpm format`    | Prettier write              |

## Decisions so far

| ADR                                       | Decision                                      | Status                                   |
| ----------------------------------------- | --------------------------------------------- | ---------------------------------------- |
| [001](./docs/ADR-001-filing-partner.md)   | Filing partner (Column Tax / April / Taxfyle) | **OPEN** — needs a human; blocks Phase 3 |
| [002](./docs/ADR-002-backend-language.md) | Node.js + TypeScript backend                  | Accepted                                 |
| [003](./docs/ADR-003-auth-provider.md)    | Clerk for auth, MFA mandatory                 | Accepted                                 |

## Working on Windows / OneDrive

This repo lives on a OneDrive-synced Windows path accessed through WSL. Two consequences worth knowing:

1. **Installs and builds are slow.** `pnpm install` takes several minutes and Next.js builds take minutes rather than seconds. This is `/mnt/c` I/O, not the project. The API's Vitest timeout is raised for the same reason (see `apps/api/vitest.config.ts`).
2. **Exclude `node_modules` from OneDrive sync**, or OneDrive will try to upload tens of thousands of files. Right-click the OneDrive tray icon → Settings → Account → _Choose folders_, and untick every `node_modules` directory under this project. The pnpm content-addressable store is already redirected outside the synced tree via `.npmrc`.

Moving the repo to the WSL native filesystem (`~/projects/`) removes both problems if the slowness becomes painful.

## Security

Report anything security-relevant privately rather than in an issue. Handling of PII is governed by [`docs/COMPLIANCE.md`](./docs/COMPLIANCE.md); SSN handling rules are enforced structurally in `packages/shared/src/pii.ts`.
