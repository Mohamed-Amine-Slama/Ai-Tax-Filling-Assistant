# Infrastructure

## Local development

```bash
pnpm infra:up      # Postgres 16 + Redis 7
pnpm infra:down
pnpm infra:logs
```

`docker-compose.yml` is **local development only**. It has no encryption at rest, a hardcoded password, and ports bound to the host. Never load real taxpayer data into it — use synthetic fixtures.

## Staging / production requirements

Project.md Phase 0.6 requires encryption at rest before any environment touches real data. These are not yet provisioned — they need cloud credentials and a human decision on provider.

**TODO: PROVISION** — tracked as an open Phase 0 item.

| Requirement       | Detail                                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Managed Postgres  | Encryption at rest with a **customer-managed** KMS key, not a provider-default key. Automated backups, also encrypted. |
| Network isolation | Database in a private subnet. No public endpoint.                                                                      |
| Object storage    | Private, versioned bucket. SSE-KMS. Public access blocked at the account level. Signed URLs with short expiry only.    |
| Secrets           | A secrets manager (AWS Secrets Manager / GCP Secret Manager). Never environment variables baked into an image.         |
| TLS               | 1.2+ enforced at the load balancer, HSTS on.                                                                           |
| Backups           | Encrypted, restore tested. Retention aligned with the policy in COMPLIANCE.md §5.                                      |
| Audit             | Cloud-provider audit logging enabled and shipped off-box, separate from application logs.                              |

## Key management note

`pgcrypto` is enabled in the local init script and provides encryption primitives. It does **not** provide key custody.

The intended production design is envelope encryption: a KMS-held master key wraps a data encryption key that the application holds in memory. Do not adopt `pgp_sym_encrypt` with a literal passphrase stored in the database or in a migration — that puts the key next to the ciphertext and provides no real protection.

## Deployment

Container images build from `apps/*/Dockerfile`. The deploy pipeline is **not yet wired** — Phase 0's definition of done calls for a staging deploy, which needs cloud credentials that have not been provided. CI currently builds and verifies the artifacts without publishing them.
