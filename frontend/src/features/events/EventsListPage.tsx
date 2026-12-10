import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Calendar,
  CalendarPlus,
  Copy,
  Edit,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Lock,
  Palette,
  Search,
  Ticket,
  Trash2,
} from 'lucide-react';
import { eventsApi } from '../../api/endpoints';
import { getApiErrorMessage, resolveAssetUrl } from '../../api/client';
import { ConfirmDialog, EmptyState, LoadingSpinner, StatusBadge } from '../../components/CommonUI';
import type { EventItem, EventStatus } from '../../types';

export function EventsListPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<EventStatus | ''>('');
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const { data } = await eventsApi.getAll({
        search: search || undefined,
        status: statusFilter || undefined,
      });
      setEvents(data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadEvents();
  };

  const handleStatusChange = async (ev: EventItem, payload: { status?: EventStatus; isRegistrationOpen?: boolean }) => {
    try {
      const { data } = await eventsApi.updateStatus(ev.id, payload);
      setEvents((prev) => prev.map((x) => (x.id === ev.id ? data : x)));
      toast.success('Event status updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await eventsApi.delete(deleteTarget.id);
      setEvents((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      toast.success(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setIsDeleting(false);
    }
  };

  const copyPublicUrl = (slug: string) => {
    const url = `${window.location.origin}/events/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success('Public event URL copied!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Events</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Create, customize, publish, and track all events owned by your organization.
          </p>
        </div>
        <Link
          to="/events/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <CalendarPlus className="h-4 w-4" />
          <span>Create Event</span>
        </Link>
      </div>

      {/* Filters */}
      <search className="block rounded-xl bg-white border border-slate-200 p-4 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, category, city, or venue..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3.5 py-2 text-sm"
            />
          </div>
          <select
            aria-label="Filter by event status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as EventStatus | '')}
            className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white"
          >
            <option value="">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Search
          </button>
        </form>
      </search>

      {loading ? (
        <LoadingSpinner label="Loading events..." />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No events found"
          description="Create your first event to design a landing page, set ticket tiers, and collect registrations."
          action={
            <Link
              to="/events/new"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <CalendarPlus className="h-4 w-4" />
              Create Event
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {events.map((ev) => {
            const banner = resolveAssetUrl(ev.bannerImageUrl);
            const capacityPct = ev.maximumCapacity > 0
              ? Math.min(100, Math.round((ev.totalTicketsSold / ev.maximumCapacity) * 100))
              : 0;

            return (
              <div
                key={ev.id}
                className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-sm flex flex-col"
              >
                <div className="h-36 bg-gradient-to-r from-indigo-600 to-sky-500 relative">
                  {banner && <img src={banner} alt={ev.title} className="h-full w-full object-cover" />}
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <StatusBadge status={ev.status} />
                    {!ev.isRegistrationOpen && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-xs font-medium text-white">
                        <Lock className="h-3 w-3" /> Closed
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                        {ev.category} • {ev.eventMode}
                      </span>
                      <Link to={`/events/${ev.id}`} className="block mt-1 text-lg font-bold text-slate-900 hover:text-indigo-600">
                        {ev.title}
                      </Link>
                    </div>
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    {ev.startDate} ({ev.startTime.slice(0, 5)} – {ev.endTime.slice(0, 5)}) •{' '}
                    {ev.venue ? `${ev.venue}${ev.city ? `, ${ev.city}` : ''}` : 'Online Event'}
                  </p>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                      <span>Registrations: {ev.totalRegistrations}</span>
                      <span>
                        {ev.totalTicketsSold} / {ev.maximumCapacity} seats ({capacityPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${capacityPct}%` }} />
                    </div>
                  </div>

                  {/* Quick workspace links */}
                  <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-medium">
                    <Link
                      to={`/events/${ev.id}/edit`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-slate-700 hover:bg-slate-50"
                    >
                      <Edit className="h-3.5 w-3.5" /> Edit
                    </Link>
                    <Link
                      to={`/events/${ev.id}/landing-page`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-slate-700 hover:bg-slate-50"
                    >
                      <Palette className="h-3.5 w-3.5" /> Page
                    </Link>
                    <Link
                      to={`/events/${ev.id}/form-builder`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-slate-700 hover:bg-slate-50"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" /> Form
                    </Link>
                    <Link
                      to={`/events/${ev.id}/tickets`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-slate-700 hover:bg-slate-50"
                    >
                      <Ticket className="h-3.5 w-3.5" /> Tickets
                    </Link>
                  </div>

                  {/* Publish / Close / Public link / Delete */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      {ev.status === 'Draft' ? (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(ev, { status: 'Published' })}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Globe className="h-3.5 w-3.5" /> Publish
                        </button>
                      ) : ev.status === 'Published' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ev, { status: 'Draft' })}
                            className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                          >
                            Unpublish
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ev, { isRegistrationOpen: !ev.isRegistrationOpen })}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            {ev.isRegistrationOpen ? 'Close Reg' : 'Reopen Reg'}
                          </button>
                        </>
                      ) : null}

                      {ev.status === 'Published' && (
                        <>
                          <button
                            type="button"
                            onClick={() => copyPublicUrl(ev.slug)}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                            title="Copy public link"
                          >
                            <Copy className="h-3.5 w-3.5" /> Copy Link
                          </button>
                          <Link
                            to={`/events/${ev.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                          >
                            View <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ev)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      aria-label={`Delete ${ev.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Event?"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"? All landing page settings, ticket categories, and registrations for this event will be removed.`}
        confirmLabel="Delete Event"
        isBusy={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
