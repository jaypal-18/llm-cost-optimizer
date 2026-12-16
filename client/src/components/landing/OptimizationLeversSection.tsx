import { Cpu, Database, GitBranch, Layers } from 'lucide-react';

const OPTIMIZATION_FEATURES = [
  {
    title: 'Model optimization',
    description:
      'Match each workload’s task type and quality tolerance to right-sized models instead of defaulting every request to flagship frontier pricing.',
    icon: Cpu,
  },
  {
    title: 'Prompt caching',
    description:
      'Identify workloads with high repeated system prompts, schemas, or context prefixes that benefit from provider prompt-caching discounts.',
    icon: Database,
  },
  {
    title: 'Batch processing',
    description:
      'Separate asynchronous jobs such as classification, extraction, and nightly summarization that qualify for lower-cost batch APIs.',
    icon: Layers,
  },
  {
    title: 'Intelligent routing',
    description:
      'Route routine requests to fast, economical models while reserving high-capability models for complex queries.',
    icon: GitBranch,
  },
] as const;

export function OptimizationLeversSection() {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Optimization levers
          </h2>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            Four practical ways teams reduce AI API spend
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Evaluate workload structure alongside model tiering, caching, batch execution, routing,
            and committed-capacity assumptions.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {OPTIMIZATION_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-6 transition-colors hover:border-slate-300"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-800">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
