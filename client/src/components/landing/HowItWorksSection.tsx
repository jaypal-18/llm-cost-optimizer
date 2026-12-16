import { BarChart3, ClipboardList, SlidersHorizontal } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Profile each AI workload',
    description:
      'Enter your provider, model identifier, monthly request volume, average input/output tokens, task type, and quality requirement.',
    icon: ClipboardList,
  },
  {
    step: '02',
    title: 'Capture architectural signals',
    description:
      'Specify repeated prompt-prefix share and batch-eligible traffic percentages—without sharing raw customer conversations or API keys.',
    icon: SlidersHorizontal,
  },
  {
    step: '03',
    title: 'Receive structured cost analysis',
    description:
      'Evaluate how model right-sizing, caching, batching, routing, and capacity assumptions apply across every workload in your stack.',
    icon: BarChart3,
  },
] as const;

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="border-b border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            How it works
          </h2>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            Built for transparent, statistics-driven cost analysis
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Instead of requiring invasive log access, you provide structured workload metrics. Every
            recommendation is grounded in your stated traffic profile.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold tracking-wider text-slate-400">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
