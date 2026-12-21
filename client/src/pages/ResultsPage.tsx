import { AlertTriangle, ArrowLeft, Download, Edit3, Layers, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadingState } from '../components/common/LoadingState';
import { ValidationMessage } from '../components/common/ValidationMessage';
import { AnalysisAssumptionsPanel } from '../components/dashboard/AnalysisAssumptionsPanel';
import { CostBreakdownChart } from '../components/dashboard/CostBreakdownChart';
import { DashboardSummaryCards } from '../components/dashboard/DashboardSummaryCards';
import { MethodologyDisclaimer } from '../components/dashboard/MethodologyDisclaimer';
import { ModelComparisonTable } from '../components/dashboard/ModelComparisonTable';
import { OptimizationStrategiesPanel } from '../components/dashboard/OptimizationStrategiesPanel';
import { WorkloadResultsTable } from '../components/dashboard/WorkloadResultsTable';
import { PageLayout } from '../components/layout/PageLayout';
import { useWorkloadSession } from '../hooks/useWorkloadSession';
import { validateWorkloads } from '../schemas/workloadSchema';
import { calculateCostAnalysis } from '../services/analysisService';
import { WorkloadApiError } from '../services/workloadService';
import {
  DEFAULT_ANALYSIS_OPTIONS,
  type AnalysisOptions,
  type FullAnalysisResult,
} from '../types/analysis';

const OPTIONS_STORAGE_KEY = 'llm-cost-optimizer:analysis-options:v1';

function loadStoredOptions(): AnalysisOptions {
  try {
    const raw = window.sessionStorage.getItem(OPTIONS_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_ANALYSIS_OPTIONS;
    }
    const parsed = JSON.parse(raw) as Partial<AnalysisOptions>;
    return {
      enableModelDowngrade:
        typeof parsed.enableModelDowngrade === 'boolean'
          ? parsed.enableModelDowngrade
          : DEFAULT_ANALYSIS_OPTIONS.enableModelDowngrade,
      enablePromptCaching:
        typeof parsed.enablePromptCaching === 'boolean'
          ? parsed.enablePromptCaching
          : DEFAULT_ANALYSIS_OPTIONS.enablePromptCaching,
      cacheHitRateAssumptionPercent:
        typeof parsed.cacheHitRateAssumptionPercent === 'number' &&
        parsed.cacheHitRateAssumptionPercent >= 0 &&
        parsed.cacheHitRateAssumptionPercent <= 100
          ? parsed.cacheHitRateAssumptionPercent
          : DEFAULT_ANALYSIS_OPTIONS.cacheHitRateAssumptionPercent,
      enableBatchProcessing:
        typeof parsed.enableBatchProcessing === 'boolean'
          ? parsed.enableBatchProcessing
          : DEFAULT_ANALYSIS_OPTIONS.enableBatchProcessing,
      enableIntelligentRouting:
        typeof parsed.enableIntelligentRouting === 'boolean'
          ? parsed.enableIntelligentRouting
          : DEFAULT_ANALYSIS_OPTIONS.enableIntelligentRouting,
      routingSimpleTrafficPercent:
        typeof parsed.routingSimpleTrafficPercent === 'number' &&
        parsed.routingSimpleTrafficPercent >= 0 &&
        parsed.routingSimpleTrafficPercent <= 100
          ? parsed.routingSimpleTrafficPercent
          : DEFAULT_ANALYSIS_OPTIONS.routingSimpleTrafficPercent,
      enableCommittedCapacityDiscount:
        typeof parsed.enableCommittedCapacityDiscount === 'boolean'
          ? parsed.enableCommittedCapacityDiscount
          : DEFAULT_ANALYSIS_OPTIONS.enableCommittedCapacityDiscount,
      committedCapacityDiscountPercent:
        typeof parsed.committedCapacityDiscountPercent === 'number' &&
        parsed.committedCapacityDiscountPercent >= 0 &&
        parsed.committedCapacityDiscountPercent <= 50
          ? parsed.committedCapacityDiscountPercent
          : DEFAULT_ANALYSIS_OPTIONS.committedCapacityDiscountPercent,
    };
  } catch {
    return DEFAULT_ANALYSIS_OPTIONS;
  }
}

export function ResultsPage() {
  const { workloads } = useWorkloadSession();
  const [options, setOptions] = useState<AnalysisOptions>(loadStoredOptions);
  const [analysis, setAnalysis] = useState<FullAnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [selectedWorkloadId, setSelectedWorkloadId] = useState<string>('');
  const [requestSeq, setRequestSeq] = useState(0);
  const [submittedOptions, setSubmittedOptions] = useState<AnalysisOptions>(loadStoredOptions);

  const validation = useMemo(() => validateWorkloads(workloads), [workloads]);
  const hasWorkloads = workloads.length > 0;
  const isReadyForAnalysis = hasWorkloads && !validation.hasErrors;

  useEffect(() => {
    try {
      window.sessionStorage.setItem(OPTIONS_STORAGE_KEY, JSON.stringify(options));
    } catch {
      // Ignore storage quota errors gracefully.
    }
  }, [options]);

  const handleRecalculate = useCallback(() => {
    setSubmittedOptions(options);
    setRequestSeq((prev) => prev + 1);
    setIsLoading(true);
    setApiError(null);
  }, [options]);

  useEffect(() => {
    if (!isReadyForAnalysis) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    calculateCostAnalysis(workloads, submittedOptions, controller.signal)
      .then((result) => {
        if (!active || controller.signal.aborted) {
          return;
        }
        setAnalysis(result);
        setApiError(null);
        setSelectedWorkloadId((prev) =>
          result.workloads.some((w) => w.workloadId === prev)
            ? prev
            : (result.workloads[0]?.workloadId ?? ''),
        );
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) {
          return;
        }
        if (error instanceof WorkloadApiError) {
          setApiError(error.formError || error.message);
        } else {
          setApiError('Unable to calculate cost analysis. Please verify the API server is running.');
        }
      })
      .finally(() => {
        if (active && !controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [isReadyForAnalysis, workloads, submittedOptions, requestSeq]);

  const activeAnalysis = isReadyForAnalysis ? analysis : null;
  const showInitialLoading = isReadyForAnalysis && !activeAnalysis && !apiError;

  const handleExportJson = () => {
    if (!activeAnalysis) {
      return;
    }
    const blob = new Blob([JSON.stringify(activeAnalysis, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `llm-cost-analysis-${activeAnalysis.pricingVerifiedDate}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const selectedOptimization =
    activeAnalysis?.optimizations.find((opt) => opt.workloadId === selectedWorkloadId) ??
    activeAnalysis?.optimizations[0] ??
    null;

  return (
    <PageLayout>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Link
              to="/analyze"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to workload intake</span>
            </Link>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Cost Analysis Dashboard
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Estimated monthly costs, sequential optimization opportunities, and official model
              comparisons based on your configured workloads.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeAnalysis ? (
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export JSON</span>
              </button>
            ) : null}

            <Link
              to="/analyze"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit Workloads</span>
            </Link>
          </div>
        </div>

        {/* Empty State */}
        {!hasWorkloads ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No workloads to analyze yet
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
              Add at least one AI workload in Workload Intake to calculate estimated costs and
              compare alternative models.
            </p>
            <Link
              to="/analyze"
              className="mt-5 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              Go to Workload Intake
            </Link>
          </div>
        ) : null}

        {/* Validation-Incomplete State */}
        {hasWorkloads && validation.hasErrors ? (
          <ValidationMessage
            variant="warning"
            title="Finish completing your workload entries"
            description="One or more saved workloads are missing required fields or have invalid values. Return to Workload Intake to fix highlighted fields before viewing cost estimates."
          />
        ) : null}

        {hasWorkloads && validation.hasErrors ? (
          <div>
            <Link
              to="/analyze"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
            >
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              <span>Complete Workload Details</span>
            </Link>
          </div>
        ) : null}

        {/* Loading State (initial) */}
        {showInitialLoading || (isReadyForAnalysis && isLoading && !activeAnalysis) ? (
          <LoadingState
            message="Calculating deterministic cost analysis..."
            detail="Evaluating official provider rates and sequential optimization levers."
          />
        ) : null}

        {/* API Error State */}
        {apiError ? (
          <div className="space-y-3">
            <ValidationMessage
              variant="error"
              title="Cost analysis failed"
              description={apiError}
            />
            <button
              type="button"
              onClick={handleRecalculate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry Analysis</span>
            </button>
          </div>
        ) : null}

        {/* Successful Analysis State */}
        {activeAnalysis ? (
          <>
            <DashboardSummaryCards
              summary={activeAnalysis.summary}
              meterlineEnabled={activeAnalysis.optionsUsed.enableCommittedCapacityDiscount}
            />

            {activeAnalysis.unpricedWorkloads.length > 0 ? (
              <div
                role="alert"
                className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  <span>
                    {activeAnalysis.unpricedWorkloads.length}{' '}
                    {activeAnalysis.unpricedWorkloads.length === 1 ? 'workload has' : 'workloads have'}{' '}
                    unavailable official pricing
                  </span>
                </div>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-amber-900">
                  {activeAnalysis.unpricedWorkloads.map((item) => (
                    <li key={item.workloadId}>
                      <span className="font-medium">{item.name}</span> ({item.provider} /{' '}
                      <code>{item.modelIdentifier}</code>): {item.reason}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <AnalysisAssumptionsPanel
              options={options}
              isRecalculating={isLoading}
              onChange={setOptions}
              onRecalculate={handleRecalculate}
            />

            <CostBreakdownChart
              optimizations={activeAnalysis.optimizations}
              strategyTotals={activeAnalysis.summary.strategyTotals}
            />

            <WorkloadResultsTable
              workloads={activeAnalysis.workloads}
              optimizations={activeAnalysis.optimizations}
              selectedWorkloadId={selectedOptimization?.workloadId ?? ''}
              onSelectWorkload={setSelectedWorkloadId}
            />

            {selectedOptimization ? (
              <>
                <OptimizationStrategiesPanel optimization={selectedOptimization} />
                <ModelComparisonTable optimization={selectedOptimization} />
              </>
            ) : null}

            <MethodologyDisclaimer
              pricingVersion={activeAnalysis.pricingVersion}
              pricingVerifiedDate={activeAnalysis.pricingVerifiedDate}
              disclaimer={activeAnalysis.disclaimer}
            />
          </>
        ) : null}
      </div>
    </PageLayout>
  );
}
