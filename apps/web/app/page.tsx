import { SUPPORTED_TAX_YEARS } from '@taxfiling/shared';

export default function Home(): React.ReactElement {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <p className="text-sm font-medium tracking-wide text-[var(--color-accent)] uppercase">
        Phase 0 — scaffold
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Tax Filing Assistant</h1>
      <p className="mt-4 text-lg text-[var(--color-muted)]">
        Supported tax year{SUPPORTED_TAX_YEARS.length === 1 ? '' : 's'}:{' '}
        {SUPPORTED_TAX_YEARS.join(', ')}. Nothing is filed without your explicit review and
        approval.
      </p>

      <div className="mt-10 rounded-lg border border-[var(--color-line)] p-5">
        <h2 className="text-sm font-semibold text-[var(--color-warn)]">
          Not yet a functioning product
        </h2>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          Auth, document upload, extraction, and the filing-partner integration land in Phases 1–3.
          All tax math is performed by a certified filing partner, never by a language model.
        </p>
      </div>
    </main>
  );
}
