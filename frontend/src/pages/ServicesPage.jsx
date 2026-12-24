import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { createService, deleteService, listServices, updateService } from '../api/services';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';

const emptyForm = { name: '', description: '', status: 'operational' };

export default function ServicesPage() {
  const { isAdmin } = useAuth();
  const [services, setServices] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);

  async function refresh() {
    const data = await listServices();
    setServices(data);
  }

  useEffect(() => {
    refresh()
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editingId) {
        await updateService(editingId, form);
        toast.success('Service updated');
      } else {
        await createService(form);
        toast.success('Service created');
      }
      setForm(emptyForm);
      setEditingId(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Save failed'));
    }
  }

  async function handleDelete() {
    try {
      await deleteService(deleteId);
      toast.success('Service deleted');
      setDeleteId(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Delete failed'));
    }
  }

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">Services</h2>
        <p className="mt-1 text-sm text-slate-500">
          Application services with live incident counts from MongoDB.
        </p>
      </div>

      {isAdmin ? (
        <form
          onSubmit={handleSubmit}
          className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-4"
        >
          <input
            required
            placeholder="Name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2"
          />
          <select
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="operational">Operational</option>
            <option value="degraded">Degraded</option>
            <option value="outage">Outage</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white md:col-span-4 md:w-fit"
          >
            {editingId ? 'Update service' : 'Add service'}
          </button>
        </form>
      ) : null}

      {services.length === 0 ? (
        <EmptyState
          title="No services yet"
          description={isAdmin ? 'Create the first service above.' : 'Ask an admin to add services.'}
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Critical</th>
                {isAdmin ? <th className="px-4 py-3">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service._id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium">{service.name}</td>
                  <td className="px-4 py-3 text-slate-600">{service.description || '—'}</td>
                  <td className="px-4 py-3 capitalize">{service.status}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {service.stats?.totalIncidents ?? 0}
                  </td>
                  <td className="px-4 py-3 text-amber-700">
                    {service.stats?.activeIncidents ?? 0}
                  </td>
                  <td className="px-4 py-3 text-rose-700">
                    {service.stats?.criticalIncidents ?? 0}
                  </td>
                  {isAdmin ? (
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="text-blue-700 hover:underline"
                          onClick={() => {
                            setEditingId(service._id);
                            setForm({
                              name: service.name,
                              description: service.description || '',
                              status: service.status,
                            });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="text-rose-700 hover:underline"
                          onClick={() => setDeleteId(service._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete service?"
        message="Services with linked incidents cannot be deleted."
        confirmLabel="Delete"
        onCancel={() => setDeleteId(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
