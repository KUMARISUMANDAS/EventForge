import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Edit, Plus, Ticket, Trash2, X } from 'lucide-react';
import { eventsApi, ticketsApi } from '../../api/endpoints';
import { getApiErrorMessage } from '../../api/client';
import { ConfirmDialog, EmptyState, LoadingSpinner, StatusBadge } from '../../components/CommonUI';
import type { EventItem, TicketCategory, TicketStatus } from '../../types';

interface TicketFormState {
  name: string;
  description: string;
  price: number;
  totalQuantity: number;
  saleStartDate: string;
  saleEndDate: string;
  status: TicketStatus;
}

const EMPTY_FORM: TicketFormState = {
  name: '',
  description: '',
  price: 0,
  totalQuantity: 100,
  saleStartDate: '',
  saleEndDate: '',
  status: 'Active',
};

export function TicketCategoriesPage() {
  const { id } = useParams<{ id?: string }>();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(id ?? '');
  const [tickets, setTickets] = useState<TicketCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingTicket, setEditingTicket] = useState<TicketCategory | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<TicketFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TicketCategory | null>(null);

  useEffect(() => {
    eventsApi
      .getAll()
      .then(({ data }) => {
        setEvents(data);
        if (id) setSelectedEventId(id);
        else if (data.length > 0) setSelectedEventId(data[0].id);
        else setLoading(false);
      })
      .catch((err) => {
        toast.error(getApiErrorMessage(err));
        setLoading(false);
      });
  }, [id]);

  const loadTickets = async (eventId: string) => {
    setLoading(true);
    try {
      const { data } = await ticketsApi.getAll(eventId);
      setTickets(data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedEventId) loadTickets(selectedEventId);
  }, [selectedEventId]);

  const openCreate = (presetName?: string) => {
    setEditingTicket(null);
    setForm({ ...EMPTY_FORM, name: presetName ?? '' });
    setShowForm(true);
  };

  const openEdit = (t: TicketCategory) => {
    setEditingTicket(t);
    setForm({
      name: t.name,
      description: t.description ?? '',
      price: t.price,
      totalQuantity: t.totalQuantity,
      saleStartDate: t.saleStartDate ? t.saleStartDate.slice(0, 16) : '',
      saleEndDate: t.saleEndDate ? t.saleEndDate.slice(0, 16) : '',
      status: t.status,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId) return;
    if (!form.name.trim()) {
      toast.error('Ticket name is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        price: Number(form.price) || 0,
        totalQuantity: Number(form.totalQuantity) || 1,
        saleStartDate: form.saleStartDate ? new Date(form.saleStartDate).toISOString() : null,
        saleEndDate: form.saleEndDate ? new Date(form.saleEndDate).toISOString() : null,
        status: form.status,
      };

      if (editingTicket) {
        const { data } = await ticketsApi.update(selectedEventId, editingTicket.id, payload);
        setTickets((prev) => prev.map((t) => (t.id === data.id ? data : t)));
        toast.success('Ticket category updated.');
      } else {
        const { data } = await ticketsApi.create(selectedEventId, payload);
        setTickets((prev) => [...prev, data]);
        toast.success('Ticket category created.');
      }
      setShowForm(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !selectedEventId) return;
    try {
      await ticketsApi.delete(selectedEventId, deleteTarget.id);
      setTickets((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      toast.success('Ticket category deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading && events.length === 0) return <LoadingSpinner label="Loading ticket categories..." />;

  if (events.length === 0) {
    return (
      <EmptyState
        icon={<Ticket className="h-6 w-6" />}
        title="No events found"
        description="Create an event before configuring ticket tiers."
        action={
          <Link to="/events/new" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
            Create Event
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Ticket Categories</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Manage ticket tiers, pricing (free or pending-payment), sale windows, and quantities.
            </p>
          </div>
          {!id && (
            <select
              aria-label="Select event"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          type="button"
          onClick={() => openCreate()}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Add Ticket Category
        </button>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 font-medium">Quick presets:</span>
        {['General Admission', 'Silver Pass', 'Gold Pass', 'VIP Pass'].map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => openCreate(preset)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
          >
            + {preset}
          </button>
        ))}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-xl bg-white border border-indigo-200 p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              {editingTicket ? `Edit "${editingTicket.name}"` : 'New Ticket Category'}
            </h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-700">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Ticket Name *</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g., General Admission"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Price (0 = Free)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Total Quantity *</label>
              <input
                type="number"
                min={1}
                value={form.totalQuantity}
                onChange={(e) => setForm({ ...form, totalQuantity: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Sale Start (Optional)</label>
              <input
                type="datetime-local"
                value={form.saleStartDate}
                onChange={(e) => setForm({ ...form, saleStartDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Sale End (Optional)</label>
              <input
                type="datetime-local"
                value={form.saleEndDate}
                onChange={(e) => setForm({ ...form, saleEndDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as TicketStatus })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Active">Active</option>
                <option value="Paused">Paused</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="What does this pass include?"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingTicket ? 'Update Ticket' : 'Create Ticket'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <LoadingSpinner label="Loading tickets..." />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title="No ticket categories configured"
          description="Add at least one ticket category so visitors can register for this event."
          action={
            <button
              type="button"
              onClick={() => openCreate('General Admission')}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Add General Admission
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tickets.map((t) => {
            const pct = t.totalQuantity > 0 ? Math.round((t.soldQuantity / t.totalQuantity) * 100) : 0;
            return (
              <div key={t.id} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{t.name}</h3>
                      {t.description && <p className="text-xs text-slate-500 mt-0.5">{t.description}</p>}
                    </div>
                    <StatusBadge status={t.status} />
                  </div>

                  <div className="mt-4 flex items-baseline justify-between">
                    <span className="text-xl font-extrabold text-indigo-600">
                      {t.price === 0 ? 'Free' : `₹${t.price.toFixed(2)}`}
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      {t.remainingQuantity} remaining of {t.totalQuantity} ({t.soldQuantity} sold)
                    </span>
                  </div>

                  <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${pct}%` }} />
                  </div>

                  {(t.saleStartDate || t.saleEndDate) && (
                    <p className="mt-3 text-xs text-slate-500">
                      Sale Window: {t.saleStartDate ? new Date(t.saleStartDate).toLocaleString() : 'Now'} →{' '}
                      {t.saleEndDate ? new Date(t.saleEndDate).toLocaleString() : 'Event End'}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(t)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Edit className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(t)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Ticket Category?"
        message={`Delete "${deleteTarget?.name}"? Categories with existing registrations cannot be deleted (pause them instead).`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
