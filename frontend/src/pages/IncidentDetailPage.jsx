import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  addComment,
  deleteIncident,
  getIncident,
  listActivity,
  listComments,
  updateIncident,
} from '../api/incidents';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import LoadingState from '../components/LoadingState';
import ConfirmDialog from '../components/ConfirmDialog';
import { SeverityBadge, StatusBadge, SlaBadge } from '../components/Badge';
import { formatDate, isOverdue, slaLabel } from '../utils/format';

export default function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [incident, setIncident] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [commentBody, setCommentBody] = useState('');
  const [resolveForm, setResolveForm] = useState({
    resolutionSummary: '',
    rootCause: '',
    correctiveActions: '',
  });
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function refresh() {
    const [inc, commentsData, activityData] = await Promise.all([
      getIncident(id),
      listComments(id),
      listActivity(id),
    ]);
    setIncident(inc);
    setComments(commentsData);
    setActivity(activityData);
    setResolveForm({
      resolutionSummary: inc.resolutionSummary || '',
      rootCause: inc.rootCause || '',
      correctiveActions: inc.correctiveActions || '',
    });
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        await refresh();
      } catch (err) {
        if (!cancelled) toast.error(getErrorMessage(err, 'Failed to load incident'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleAddComment(e) {
    e.preventDefault();
    try {
      await addComment(id, commentBody);
      setCommentBody('');
      toast.success('Note added');
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not add comment'));
    }
  }

  async function handleResolve(e) {
    e.preventDefault();
    try {
      await updateIncident(id, {
        status: 'resolved',
        ...resolveForm,
      });
      toast.success('Incident resolved');
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not resolve incident'));
    }
  }

  async function handleStatus(status) {
    try {
      await updateIncident(id, { status });
      toast.success(`Status set to ${status}`);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Status update failed'));
    }
  }

  async function handleDelete() {
    try {
      await deleteIncident(id);
      toast.success('Incident deleted');
      navigate('/incidents');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Delete failed'));
    } finally {
      setConfirmOpen(false);
    }
  }

  if (loading) return <LoadingState />;
  if (!incident) return <div className="text-sm text-rose-600">Incident not found.</div>;

  const overdue = isOverdue(incident) || incident.slaBreached;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/incidents" className="text-sm text-blue-700 hover:underline">
            ← Incidents
          </Link>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900">{incident.title}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <SeverityBadge value={incident.severity} />
            <StatusBadge value={incident.status} />
            <SlaBadge overdue={overdue} label={slaLabel(incident)} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/incidents/${id}/edit`}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Edit
          </Link>
          {incident.status === 'open' ? (
            <button
              type="button"
              onClick={() => handleStatus('investigating')}
              className="rounded-lg bg-violet-600 px-3 py-2 text-sm font-medium text-white"
            >
              Start investigating
            </button>
          ) : null}
          {isAdmin ? (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-medium text-white"
            >
              Delete
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h3 className="text-lg font-semibold">Details</h3>
          <p className="whitespace-pre-wrap text-sm text-slate-700">{incident.description}</p>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Service</dt>
              <dd className="font-medium">{incident.service?.name || '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Assignee</dt>
              <dd className="font-medium">{incident.assignee?.name || 'Unassigned'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Reporter</dt>
              <dd className="font-medium">{incident.reporter?.name || '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">SLA deadline</dt>
              <dd className="font-medium">{formatDate(incident.slaDeadline)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Created</dt>
              <dd className="font-medium">{formatDate(incident.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Resolved at</dt>
              <dd className="font-medium">{formatDate(incident.resolvedAt)}</dd>
            </div>
          </dl>

          {(incident.resolutionSummary || incident.rootCause || incident.correctiveActions) && (
            <div className="space-y-2 border-t border-slate-100 pt-4 text-sm">
              <h4 className="font-semibold">Resolution</h4>
              {incident.resolutionSummary ? <p>{incident.resolutionSummary}</p> : null}
              {incident.rootCause ? (
                <p>
                  <span className="font-medium">Root cause:</span> {incident.rootCause}
                </p>
              ) : null}
              {incident.correctiveActions ? (
                <p>
                  <span className="font-medium">Corrective actions:</span> {incident.correctiveActions}
                </p>
              ) : null}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold">Resolve incident</h3>
          <p className="mt-1 text-xs text-slate-500">Resolution summary is required by the API.</p>
          <form onSubmit={handleResolve} className="mt-4 space-y-3">
            <textarea
              required
              rows={3}
              placeholder="Resolution summary"
              value={resolveForm.resolutionSummary}
              onChange={(e) => setResolveForm((f) => ({ ...f, resolutionSummary: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Root cause"
              value={resolveForm.rootCause}
              onChange={(e) => setResolveForm((f) => ({ ...f, rootCause: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Corrective actions"
              value={resolveForm.correctiveActions}
              onChange={(e) => setResolveForm((f) => ({ ...f, correctiveActions: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Mark resolved
            </button>
          </form>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold">Investigation notes</h3>
          <form onSubmit={handleAddComment} className="mt-4 space-y-3">
            <textarea
              required
              rows={3}
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Add a note..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white">
              Add note
            </button>
          </form>
          <div className="mt-4 space-y-3">
            {comments.length === 0 ? (
              <p className="text-sm text-slate-500">No notes yet.</p>
            ) : (
              comments.map((c) => (
                <div key={c._id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm">
                  <div className="font-medium text-slate-800">{c.author?.name || 'Unknown'}</div>
                  <div className="text-xs text-slate-500">{formatDate(c.createdAt)}</div>
                  <p className="mt-2 whitespace-pre-wrap text-slate-700">{c.body}</p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold">Activity timeline</h3>
          <div className="mt-4 space-y-3">
            {activity.length === 0 ? (
              <p className="text-sm text-slate-500">No activity recorded.</p>
            ) : (
              activity.map((a) => (
                <div key={a._id} className="border-l-2 border-blue-200 pl-3 text-sm">
                  <div className="font-medium text-slate-800">{a.action.replaceAll('_', ' ')}</div>
                  <div className="text-xs text-slate-500">
                    {a.actor?.name || 'System'} · {formatDate(a.createdAt)}
                  </div>
                  {a.details ? <p className="mt-1 text-slate-600">{a.details}</p> : null}
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete incident?"
        message="This permanently deletes the incident, comments, and activity history."
        confirmLabel="Delete"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
