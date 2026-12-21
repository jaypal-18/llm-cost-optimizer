import { Info } from 'lucide-react';

interface MethodologyDisclaimerProps {
  pricingVersion: string;
  pricingVerifiedDate: string;
  disclaimer: string;
}

export function MethodologyDisclaimer({
  pricingVersion,
  pricingVerifiedDate,
  disclaimer,
}: MethodologyDisclaimerProps) {
  return (
    <section
      aria-label="Calculation methodology and disclaimer"
      className="rounded-xl border border-slate-200 bg-slate-100/70 p-5 text-xs text-slate-600"
    >
      <div className="flex items-start gap-2.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <div className="space-y-2">
          <p className="font-semibold text-slate-800">
            Estimate Disclaimer &amp; Calculation Methodology
          </p>
          <p className="leading-relaxed">{disclaimer}</p>
          <div className="grid gap-3 pt-1 sm:grid-cols-2">
            <div>
              <span className="font-semibold text-slate-700">Exact Token Cost Formulas:</span>{' '}
              <code>(requests × tokens / 1,000,000) × pricePer1M</code> computed in integer BigInt
              picodollars and rounded only for display.
            </div>
            <div>
              <span className="font-semibold text-slate-700">Pricing Snapshot:</span> Version{' '}
              <code>{pricingVersion}</code> · Verified <code>{pricingVerifiedDate}</code> · All
              rates in USD per 1M tokens.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
