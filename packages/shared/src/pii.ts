import { z } from 'zod';

/**
 * Structural enforcement of Project.md §0.3 and Phase 0.6: raw SSNs are never
 * stored and never cross a service boundary as a plain string.
 *
 * Two representations are permitted anywhere in this codebase:
 *   - `SsnLast4`      — the last four digits, safe to persist and display.
 *   - `EncryptedSsn`  — an opaque KMS envelope, only decryptable by the
 *                       service that holds the key, and only at the moment of
 *                       a partner-API submission.
 *
 * Both are branded so a bare `string` cannot be assigned into an SSN field by
 * mistake. The only way to produce them is through the parsers below, which
 * means every SSN in the system has passed through validation.
 */

declare const brand: unique symbol;
type Brand<T, B> = T & { readonly [brand]: B };

export type SsnLast4 = Brand<string, 'SsnLast4'>;
export type EncryptedSsn = Brand<string, 'EncryptedSsn'>;

const SSN_FULL = /^(?!000|666|9\d\d)\d{3}-?(?!00)\d{2}-?(?!0000)\d{4}$/;
const SSN_LAST4 = /^\d{4}$/;

/**
 * Derives the storable last-4 from a full SSN.
 *
 * The full value is intentionally not returned. Callers that need to transmit
 * the full SSN to the filing partner must encrypt it in the same call stack
 * that collected it and never hold the plaintext beyond that scope.
 *
 * @throws {SsnFormatError} if the input is not a structurally valid SSN.
 */
export function toSsnLast4(fullSsn: string): SsnLast4 {
  const normalized = fullSsn.trim();
  if (!SSN_FULL.test(normalized)) {
    // Note: the invalid value is deliberately excluded from the message so it
    // cannot reach a log line or an error-tracking service.
    throw new SsnFormatError('SSN is not structurally valid');
  }
  return normalized.replace(/-/g, '').slice(-4) as SsnLast4;
}

export class SsnFormatError extends Error {
  override readonly name = 'SsnFormatError';
}

export const ssnLast4Schema = z
  .string()
  .regex(SSN_LAST4, 'Must be exactly four digits')
  .transform((v) => v as SsnLast4);

export const encryptedSsnSchema = z
  .string()
  .min(1)
  .transform((v) => v as EncryptedSsn);

/**
 * Field names that must be redacted before anything is written to a log sink,
 * an error tracker, or an LLM prompt. Consumed by the API's pino redaction
 * config and by the prompt-construction layer.
 *
 * Keep this list in sync as new PII-bearing fields are modelled. A field
 * belongs here if leaking it would identify a taxpayer or expose their
 * financial position.
 */
export const PII_FIELD_NAMES = [
  'ssn',
  'fullSsn',
  'socialSecurityNumber',
  'taxpayerId',
  'tin',
  'ein',
  'dateOfBirth',
  'dob',
  'bankAccountNumber',
  'routingNumber',
  'accountNumber',
  'driversLicenseNumber',
  'priorYearAgi',
  'address',
  'streetAddress',
  'phone',
  'phoneNumber',
] as const;

export type PiiFieldName = (typeof PII_FIELD_NAMES)[number];

/**
 * Builds pino-compatible redaction paths covering the PII field names at the
 * top level, one level deep, and inside common array wrappers.
 */
export function buildRedactionPaths(): string[] {
  const paths: string[] = [];
  for (const field of PII_FIELD_NAMES) {
    paths.push(field, `*.${field}`, `*.*.${field}`);
  }
  return paths;
}
