import { GitCompareArrows } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdvisorVehicleCard } from '@/components/advisor/AdvisorVehicleCard';
import { ROUTES } from '@/constants/navigation';

export function AdvisorRecommendation({ recommendations = [] }) {
  if (recommendations.length === 0) return null;

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
          Grounded Matches ({recommendations.length}) · Dataset-Based Compatibility Estimate
        </p>

        <Link
          to={ROUTES.COMPARE}
          className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--av-accent-ice)] hover:underline"
        >
          <GitCompareArrows className="h-3 w-3" aria-hidden="true" />
          <span>Open Compare Engine</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recommendations.map((rec) => (
          <AdvisorVehicleCard key={rec.slug} recommendation={rec} />
        ))}
      </div>
    </div>
  );
}
