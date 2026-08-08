import { describe, expect, it } from 'vitest';
import { buildRedactionPaths, SsnFormatError, toSsnLast4 } from './pii.js';

// All SSNs below are structurally valid but belong to no real person: the
// IRS/SSA reserve nothing in these ranges for issuance in a way that maps to
// an individual, and these are used only to exercise format logic.
describe('toSsnLast4', () => {
  it('extracts the last four digits from a hyphenated SSN', () => {
    expect(toSsnLast4('123-45-6789')).toBe('6789');
  });

  it('extracts the last four digits from an unhyphenated SSN', () => {
    expect(toSsnLast4('123456789')).toBe('6789');
  });

  it('tolerates surrounding whitespace', () => {
    expect(toSsnLast4('  123-45-6789  ')).toBe('6789');
  });

  it.each([
    ['000-12-3456', 'area number 000'],
    ['666-12-3456', 'area number 666'],
    ['900-12-3456', 'area numbers 900-999'],
    ['123-00-4567', 'group number 00'],
    ['123-45-0000', 'serial number 0000'],
    ['12-345-6789', 'wrong grouping'],
    ['1234567', 'too short'],
    ['1234567890', 'too long'],
    ['abc-de-fghi', 'non-numeric'],
    ['', 'empty'],
  ])('rejects %s (%s)', (input) => {
    expect(() => toSsnLast4(input)).toThrow(SsnFormatError);
  });

  it('never includes the rejected value in the error message', () => {
    // Project.md §0.3: a validation failure must not be the thing that writes
    // an SSN into an error tracker.
    try {
      toSsnLast4('000-12-3456');
      expect.unreachable('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(SsnFormatError);
      expect((err as Error).message).not.toContain('000');
      expect((err as Error).message).not.toContain('3456');
    }
  });
});

describe('buildRedactionPaths', () => {
  it('covers top-level, nested, and doubly-nested occurrences', () => {
    const paths = buildRedactionPaths();
    expect(paths).toContain('ssn');
    expect(paths).toContain('*.ssn');
    expect(paths).toContain('*.*.ssn');
  });

  it('covers every declared PII field name', () => {
    const paths = new Set(buildRedactionPaths());
    expect(paths.has('dateOfBirth')).toBe(true);
    expect(paths.has('routingNumber')).toBe(true);
    expect(paths.has('priorYearAgi')).toBe(true);
  });
});
