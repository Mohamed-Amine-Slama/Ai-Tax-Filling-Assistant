import { z } from 'zod';

/**
 * Tax years this build supports. Deliberately a closed set, not an open
 * integer range: deduction rules, standard-deduction amounts, and partner API
 * schemas are all year-versioned (Project.md §4.1), so accepting a year we
 * have no rules reference for would silently produce wrong guidance.
 *
 * Extend this list only alongside a corresponding versioned rules reference.
 */
export const SUPPORTED_TAX_YEARS = [2025] as const;

export type TaxYear = (typeof SUPPORTED_TAX_YEARS)[number];

/**
 * Derived from SUPPORTED_TAX_YEARS rather than restated, so adding a year is a
 * single-line edit and the schema can never drift from the supported set.
 * Coerces because tax year commonly arrives as a route or query parameter.
 */
export const taxYearSchema = z.coerce
  .number()
  .int()
  .refine((n): n is TaxYear => (SUPPORTED_TAX_YEARS as readonly number[]).includes(n), {
    message: `Unsupported tax year. Supported: ${SUPPORTED_TAX_YEARS.join(', ')}`,
  });

/**
 * Filing statuses. The pilot scope (Project.md §7.1) is W-2 employees in a
 * single state; all five statuses are modelled, but eligibility rules are only
 * validated for the pilot cohort.
 */
export const FILING_STATUSES = [
  'single',
  'married_filing_jointly',
  'married_filing_separately',
  'head_of_household',
  'qualifying_surviving_spouse',
] as const;

export type FilingStatus = (typeof FILING_STATUSES)[number];

export const filingStatusSchema = z.enum(FILING_STATUSES);
