import { useEffect, useState } from 'react';
import { fetchApiHealth } from '../../services/healthService';

type ApiStatus = 'checking' | 'online' | 'offline';

export function Footer() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking');

  useEffect(() => {
    const controller = new AbortController();

    fetchApiHealth(controller.signal)
      .then((data) => {
        setApiStatus(data.status === 'ok' ? 'online' : 'offline');
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setApiStatus('offline');
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="text-sm font-semibold text-slate-900">LLM Cost Optimizer</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Analytical workload modeling from usage statistics — never inspects raw conversation logs.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1">
            <span
              className={`h-2 w-2 rounded-full ${
                apiStatus === 'online'
                  ? 'bg-emerald-500'
                  : apiStatus === 'offline'
                    ? 'bg-amber-500'
                    : 'bg-slate-400'
              }`}
              aria-hidden="true"
            />
            <span>
              {apiStatus === 'online'
                ? 'API Connected'
                : apiStatus === 'offline'
                  ? 'API Offline'
                  : 'Checking API'}
            </span>
          </span>
          <span>MVP · Day 1 Foundation</span>
        </div>
      </div>
    </footer>
  );
}
