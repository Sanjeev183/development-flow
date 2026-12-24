import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getDashboardStats } from '../api/dashboard';
import { getErrorMessage } from '../api/client';
import LoadingState from '../components/LoadingState';
import { SeverityBadge, StatusBadge } from '../components/Badge';
import { formatDate } from '../utils/format';

function StatCard({ label, value, tone = 'default' }) {
  const tones = {
    default: 'border-slate-200',
    danger: 'border-rose-200 bg-rose-50',
    warn: 'border-amber-200 bg-amber-50',
    ok: 'border-emerald-200 bg-emerald-50',
  };
  return (
    <div className={`rounded-2xl border bg-white p-5 shadow-sm ${tones[tone]}`}>
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-2 text-3xl font-semibold text-slate-900">{value}</div>
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await getDashboardStats();
        if (!cancelled) setStats(data);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load dashboard'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <LoadingState label="Loading dashboard..." />;
  if (!stats) return <div className="text-sm text-rose-600">Unable to load dashboard stats.</div>;

  const { totals, severityDistribution, recentActivity } = stats;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Dashboard</h2>
          <p className="mt-1 text-sm text-slate-500">Live incident metrics from MongoDB.</p>
        </div>
        <Link
          to="/incidents/new"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Report incident
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total incidents" value={totals.total} />
        <StatCard label="Open" value={totals.open} />
        <StatCard label="Investigating" value={totals.investigating} tone="warn" />
        <StatCard label="Critical" value={totals.critical} tone="danger" />
        <StatCard label="Resolved" value={totals.resolved} tone="ok" />
        <StatCard label="Overdue" value={totals.overdue} tone="danger" />
        <StatCard label="Active" value={totals.active} />
        <StatCard label="Closed" value={totals.closed} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold">Severity distribution</h3>
          <div className="mt-4 space-y-3">
            {Object.entries(severityDistribution).map(([key, count]) => (
              <div key={key} className="flex items-center justify-between gap-3">
                <SeverityBadge value={key} />
                <div className="h-2 flex-1 rounded-full bg-slate-100">
                  <div
                    className="h-2 rounded-full bg-blue-600"
                    style={{
                      width: `${totals.total ? Math.max(8, (count / totals.total) * 100) : 0}%`,
                    }}
                  />
                </div>
                <span className="w-8 text-right text-sm font-medium text-slate-700">{count}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold">Recent activity</h3>
          <div className="mt-4 divide-y divide-slate-100">
            {recentActivity.length === 0 ? (
              <p className="text-sm text-slate-500">No incidents yet.</p>
            ) : (
              recentActivity.map((item) => (
                <Link
                  key={item._id}
                  to={`/incidents/${item._id}`}
                  className="flex items-start justify-between gap-3 py-3 hover:bg-slate-50"
                >
                  <div>
                    <div className="font-medium text-slate-900">{item.title}</div>
                    <div className="mt-1 text-xs text-slate-500">
                      {item.service?.name || 'Unknown service'} · {formatDate(item.updatedAt)}
                    </div>
                  </div>
                  <StatusBadge value={item.status} />
                </Link>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
