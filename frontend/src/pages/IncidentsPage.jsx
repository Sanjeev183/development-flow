import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { listIncidents } from '../api/incidents';
import { listServices } from '../api/services';
import { getErrorMessage } from '../api/client';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import { SeverityBadge, StatusBadge, SlaBadge } from '../components/Badge';
import { formatDate, isOverdue, slaLabel } from '../utils/format';

const initialFilters = {
  search: '',
  status: '',
  severity: '',
  service: '',
  overdue: '',
  sort: 'newest',
};

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [services, setServices] = useState([]);
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listServices()
      .then(setServices)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const params = Object.fromEntries(
          Object.entries(filters).filter(([, value]) => value !== '')
        );
        const data = await listIncidents(params);
        if (!cancelled) setIncidents(data);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load incidents'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [filters]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Incidents</h2>
          <p className="mt-1 text-sm text-slate-500">Search, filter, and manage engineering incidents.</p>
        </div>
        <Link
          to="/incidents/new"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          New incident
        </Link>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3 xl:grid-cols-6">
        <input
          placeholder="Search..."
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2"
        />
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <select
          value={filters.severity}
          onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value }))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All severities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
        <select
          value={filters.service}
          onChange={(e) => setFilters((f) => ({ ...f, service: e.target.value }))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All services</option>
          {services.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={filters.overdue}
          onChange={(e) => setFilters((f) => ({ ...f, overdue: e.target.value }))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">SLA: any</option>
          <option value="true">Overdue only</option>
        </select>
        <select
          value={filters.sort}
          onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="severity">Severity</option>
          <option value="sla">SLA deadline</option>
          <option value="updated">Recently updated</option>
        </select>
      </div>

      {loading ? (
        <LoadingState />
      ) : incidents.length === 0 ? (
        <EmptyState title="No incidents found" description="Try adjusting filters or create a new incident." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Assignee</th>
                <th className="px-4 py-3">SLA</th>
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((incident) => (
                <tr key={incident._id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link to={`/incidents/${incident._id}`} className="font-medium text-blue-700 hover:underline">
                      {incident.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <SeverityBadge value={incident.severity} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={incident.status} />
                  </td>
                  <td className="px-4 py-3 text-slate-600">{incident.service?.name || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{incident.assignee?.name || 'Unassigned'}</td>
                  <td className="px-4 py-3">
                    <SlaBadge overdue={isOverdue(incident) || incident.slaBreached} label={slaLabel(incident)} />
                  </td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(incident.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
