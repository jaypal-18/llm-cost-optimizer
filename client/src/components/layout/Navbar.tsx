import { Activity } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Activity className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight">LLM Cost Optimizer</span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-4 sm:gap-6">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `text-sm font-medium transition-colors ${
                isActive ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
              }`
            }
          >
            Overview
          </NavLink>
          <NavLink
            to="/analyze"
            className={({ isActive }) =>
              `text-sm font-medium transition-colors ${
                isActive ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
              }`
            }
          >
            Workload Intake
          </NavLink>
          <NavLink
            to="/results"
            className={({ isActive }) =>
              `text-sm font-medium transition-colors ${
                isActive ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
              }`
            }
          >
            Results
          </NavLink>
          <Link
            to="/analyze"
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          >
            Analyze My AI Costs
          </Link>
        </nav>
      </div>
    </header>
  );
}
