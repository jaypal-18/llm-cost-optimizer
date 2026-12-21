import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatUsd } from '../../services/analysisService';
import type { StrategyTotalsSummary, WorkloadOptimizationResult } from '../../types/analysis';

interface CostBreakdownChartProps {
  optimizations: WorkloadOptimizationResult[];
  strategyTotals: StrategyTotalsSummary[];
}

function truncateLabel(text: string, maxLength = 18): string {
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength - 1)}…`;
}

export function CostBreakdownChart({
  optimizations,
  strategyTotals,
}: CostBreakdownChartProps) {
  const workloadChartData = optimizations
    .filter((opt) => opt.calculationStatus === 'calculated')
    .map((opt) => ({
      name: truncateLabel(opt.workloadName),
      fullName: opt.workloadName,
      current: Number(opt.baselineMonthlyCostUsd.toFixed(2)),
      optimized: Number(opt.optimizedMonthlyCostUsd.toFixed(2)),
    }));

  const strategyChartData = strategyTotals.map((s) => ({
    name: truncateLabel(
      s.strategyName
        .replace('Model Right-Sizing / Alternative', 'Model Switch')
        .replace('Meterline Committed Capacity Discount', 'Meterline (Assump.)')
        .replace('Intelligent Model Routing', 'Routing'),
      20,
    ),
    fullName: s.strategyName,
    savings: Number(s.estimatedMonthlySavingsUsd.toFixed(2)),
    isAssumption: s.isAssignmentAssumption,
  }));

  const hasStrategySavings = strategyChartData.some((s) => s.savings > 0);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Chart 1: Current vs Optimized Monthly Cost by Workload */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="text-sm font-semibold text-slate-900">
          Estimated Monthly Cost by Workload
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Baseline vs. potential optimized monthly spend (USD).
        </p>

        {workloadChartData.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-xs text-slate-500">
            No calculable workloads available for charting.
          </div>
        ) : (
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={workloadChartData}
                margin={{ top: 8, right: 12, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `$${v}`}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatUsd(Number(value)),
                    name === 'current' ? 'Current Est.' : 'Optimized Est.',
                  ]}
                  labelFormatter={(_label, payload) => {
                    const first = payload?.[0]?.payload as { fullName?: string } | undefined;
                    return first?.fullName ?? '';
                  }}
                  contentStyle={{
                    borderRadius: '0.5rem',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  formatter={(value) =>
                    value === 'current' ? 'Current Est.' : 'Optimized Est.'
                  }
                  wrapperStyle={{ fontSize: '12px' }}
                />
                <Bar dataKey="current" fill="#64748b" radius={[4, 4, 0, 0]} maxBarSize={44} />
                <Bar dataKey="optimized" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Chart 2: Sequential Savings Breakdown by Strategy */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="text-sm font-semibold text-slate-900">
          Savings Breakdown by Optimization Strategy
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Incremental monthly savings (applied sequentially, zero double-counting).
        </p>

        {!hasStrategySavings ? (
          <div className="flex h-64 items-center justify-center px-6 text-center text-xs text-slate-500">
            No strategy savings applied under the current assumptions. Adjust toggles above or add
            caching/batching percentages to model potential savings.
          </div>
        ) : (
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={strategyChartData}
                margin={{ top: 8, right: 12, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `$${v}`}
                />
                <Tooltip
                  formatter={(value: unknown) => [formatUsd(Number(value)), 'Est. Monthly Savings']}
                  labelFormatter={(_label, payload) => {
                    const first = payload?.[0]?.payload as { fullName?: string } | undefined;
                    return first?.fullName ?? '';
                  }}
                  contentStyle={{
                    borderRadius: '0.5rem',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="savings" radius={[4, 4, 0, 0]} maxBarSize={48}>
                  {strategyChartData.map((entry) => (
                    <Cell
                      key={entry.fullName}
                      fill={entry.isAssumption ? '#d97706' : '#059669'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
