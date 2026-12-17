import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageLayout } from '../components/layout/PageLayout';
import { WorkloadForm } from '../components/workload/WorkloadForm';

export function WorkloadPage() {
  return (
    <PageLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to overview</span>
          </Link>

          <div className="mt-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                AI Workload Intake
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
                Describe your AI workload in plain English or add workload cards manually below.
                Your entries stay in this browser session automatically so refreshing will not clear
                your progress.
              </p>
            </div>
          </div>
        </div>

        <WorkloadForm />
      </div>
    </PageLayout>
  );
}
