import type { Stats } from "@/lib/jobs/types";
import { formatIsoDate } from "../lib/format";

function KpiCard({ label, value, sub }: { label: string; value: number | null; sub: string | null }) {
  return (
    <div className="jt-card p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">{label}</p>
      {value === null ? (
        <div className="mt-2 h-8 w-14 animate-pulse rounded bg-app-soft" aria-hidden />
      ) : (
        <p className="mt-1 text-3xl font-semibold">{value}</p>
      )}
      {sub === null ? (
        <div className="mt-2 h-3 w-24 animate-pulse rounded bg-app-soft" aria-hidden />
      ) : (
        <p className="mt-1 text-xs text-zinc-500">{sub}</p>
      )}
    </div>
  );
}

export default function KpiCards({ stats, loading }: { stats: Stats | null; loading: boolean }) {
  const ready = !loading && stats !== null;

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      <KpiCard
        label="Total applied"
        value={ready ? stats.total_applied : null}
        sub={ready ? `${stats.active} still active` : null}
      />
      <KpiCard
        label="Rejected"
        value={ready ? stats.rejected : null}
        sub={ready ? `${stats.rejected_pct}% of total` : null}
      />
      <KpiCard
        label="No response"
        value={ready ? stats.no_response : null}
        sub={ready ? `${stats.no_response_pct}% of total` : null}
      />
      <KpiCard
        label="Offered"
        value={ready ? stats.offered : null}
        sub={
          ready
            ? stats.nearest_offer_deadline
              ? `Reply by ${formatIsoDate(stats.nearest_offer_deadline)}`
              : "No pending replies"
            : null
        }
      />
    </div>
  );
}
