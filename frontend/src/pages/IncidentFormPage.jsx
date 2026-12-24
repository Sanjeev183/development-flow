import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { createIncident, getIncident, updateIncident } from '../api/incidents';
import { listServices } from '../api/services';
import { listUsers } from '../api/users';
import { getErrorMessage } from '../api/client';
import LoadingState from '../components/LoadingState';

const emptyForm = {
  title: '',
  description: '',
  severity: 'medium',
  status: 'open',
  service: '',
  assignee: '',
  slaDeadline: '',
  resolutionSummary: '',
  rootCause: '',
  correctiveActions: '',
};

function toLocalInputValue(date) {
  if (!date) return '';
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function IncidentFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [services, setServices] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [serviceList, userList] = await Promise.all([listServices(), listUsers()]);
        if (!cancelled) {
          setServices(serviceList);
          setUsers(userList);
        }

        if (isEdit) {
          const incident = await getIncident(id);
          if (!cancelled) {
            setForm({
              title: incident.title,
              description: incident.description,
              severity: incident.severity,
              status: incident.status,
              service: incident.service?._id || incident.service,
              assignee: incident.assignee?._id || '',
              slaDeadline: toLocalInputValue(incident.slaDeadline),
              resolutionSummary: incident.resolutionSummary || '',
              rootCause: incident.rootCause || '',
              correctiveActions: incident.correctiveActions || '',
            });
            if (incident.assignee) {
              setUsers((prev) => {
                if (prev.some((u) => u.id === incident.assignee._id || u._id === incident.assignee._id)) {
                  return prev;
                }
                return [
                  ...prev,
                  {
                    id: incident.assignee._id,
                    _id: incident.assignee._id,
                    name: incident.assignee.name,
                    email: incident.assignee.email,
                    role: incident.assignee.role,
                  },
                ];
              });
            }
          }
        } else {
          const defaultDeadline = new Date(Date.now() + 8 * 60 * 60 * 1000);
          if (!cancelled) {
            setForm((f) => ({
              ...f,
              slaDeadline: toLocalInputValue(defaultDeadline),
              service: serviceList[0]?._id || '',
            }));
          }
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load form data'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  function updateField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        assignee: form.assignee || null,
        slaDeadline: new Date(form.slaDeadline).toISOString(),
      };

      if (isEdit) {
        const incident = await updateIncident(id, payload);
        toast.success('Incident updated');
        navigate(`/incidents/${incident._id}`);
      } else {
        const incident = await createIncident(payload);
        toast.success('Incident created');
        navigate(`/incidents/${incident._id}`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Save failed'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState label="Loading form..." />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link to="/incidents" className="text-sm text-blue-700 hover:underline">
          ← Back to incidents
        </Link>
        <h2 className="mt-2 text-2xl font-semibold text-slate-900">
          {isEdit ? 'Edit incident' : 'Report incident'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Title</span>
          <input
            required
            value={form.title}
            onChange={(e) => updateField('title', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="block text-sm">
          <span className="mb-1 block font-medium">Description</span>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Severity</span>
            <select
              value={form.severity}
              onChange={(e) => updateField('severity', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Status</span>
            <select
              value={form.status}
              onChange={(e) => updateField('status', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="open">Open</option>
              <option value="investigating">Investigating</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Service</span>
            <select
              required
              value={form.service}
              onChange={(e) => updateField('service', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="">Select service</option>
              {services.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Assignee</span>
            <select
              value={form.assignee}
              onChange={(e) => updateField('assignee', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id || u._id} value={u.id || u._id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm md:col-span-2">
            <span className="mb-1 block font-medium">SLA deadline</span>
            <input
              type="datetime-local"
              required
              value={form.slaDeadline}
              onChange={(e) => updateField('slaDeadline', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
        </div>

        {(form.status === 'resolved' || form.status === 'closed' || form.resolutionSummary) && (
          <div className="space-y-4 border-t border-slate-100 pt-4">
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Resolution summary</span>
              <textarea
                rows={3}
                value={form.resolutionSummary}
                onChange={(e) => updateField('resolutionSummary', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="Required when resolving"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Root cause</span>
              <textarea
                rows={2}
                value={form.rootCause}
                onChange={(e) => updateField('rootCause', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Corrective actions</span>
              <textarea
                rows={2}
                value={form.correctiveActions}
                onChange={(e) => updateField('correctiveActions', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create incident'}
          </button>
        </div>
      </form>
    </div>
  );
}
