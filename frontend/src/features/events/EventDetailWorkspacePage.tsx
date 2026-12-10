import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Copy,
  Edit,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Lock,
  Palette,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { eventsApi } from '../../api/endpoints';
import { getApiErrorMessage, resolveAssetUrl } from '../../api/client';
import { ConfirmDialog, LoadingSpinner, StatusBadge } from '../../components/CommonUI';
import type { EventItem, EventStatus } from '../../types';

export function EventDetailWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!id) return;
    eventsApi
      .getById(id)
      .then(({ data }) => setEvent(data))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const updateStatus = async (payload: { status?: EventStatus; isRegistrationOpen?: boolean }) => {
    if (!event) return;
    try {
      const { data } = await eventsApi.updateStatus(event.id, payload);
      setEvent(data);
      toast.success('Event updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!event) return;
    try {
      await eventsApi.delete(event.id);
      toast.success('Event deleted.');
      navigate('/events');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading event workspace..." />;
  if (!event) return null;

  const publicUrl = `${window.location.origin}/events/${event.slug}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/events" className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">{event.title}</h1>
              <StatusBadge status={event.status} />
            </div>
            <p className="text-sm text-slate-600 mt-0.5">
              {event.category} • {event.startDate} to {event.endDate}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {event.status === 'Draft' ? (
            <button
              type="button"
              onClick={() => updateStatus({ status: 'Published' })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Globe className="h-4 w-4" /> Publish Event
            </button>
          ) : event.status === 'Published' ? (
            <>
              <button
                type="button"
                onClick={() => updateStatus({ status: 'Draft' })}
                className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100"
              >
                Unpublish
              </button>
              <button
                type="button"
                onClick={() => updateStatus({ isRegistrationOpen: !event.isRegistrationOpen })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Lock className="h-4 w-4" />
                {event.isRegistrationOpen ? 'Close Registrations' : 'Reopen Registrations'}
              </button>
              <button
                type="button"
                onClick={() => updateStatus({ status: 'Cancelled' })}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
              >
                Cancel Event
              </button>
            </>
          ) : null}
        </div>
      </div>

      {event.status === 'Published' && (
        <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">Public Event URL</p>
            <p className="truncate text-sm font-mono text-indigo-950 mt-0.5">{publicUrl}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(publicUrl);
                toast.success('Copied public link!');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Copy className="h-3.5 w-3.5" /> Copy
            </button>
            <Link
              to={`/events/${event.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Open Page <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Workspace Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Link
          to={`/events/${event.id}/edit`}
          className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm hover:border-indigo-300 transition-colors"
        >
          <Edit className="h-6 w-6 text-indigo-600 mb-3" />
          <h2 className="font-semibold text-slate-900">Event Details</h2>
          <p className="text-xs text-slate-500 mt-1">Edit schedule, venue, capacity &amp; banners.</p>
        </Link>

        <Link
          to={`/events/${event.id}/landing-page`}
          className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm hover:border-indigo-300 transition-colors"
        >
          <Palette className="h-6 w-6 text-indigo-600 mb-3" />
          <h2 className="font-semibold text-slate-900">Landing Page Builder</h2>
          <p className="text-xs text-slate-500 mt-1">Templates, sections, colors &amp; live preview.</p>
        </Link>

        <Link
          to={`/events/${event.id}/form-builder`}
          className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm hover:border-indigo-300 transition-colors"
        >
          <FileSpreadsheet className="h-6 w-6 text-indigo-600 mb-3" />
          <h2 className="font-semibold text-slate-900">Registration Form</h2>
          <p className="text-xs text-slate-500 mt-1">Add custom participant fields &amp; rules.</p>
        </Link>

        <Link
          to={`/events/${event.id}/tickets`}
          className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm hover:border-indigo-300 transition-colors"
        >
          <Ticket className="h-6 w-6 text-indigo-600 mb-3" />
          <h2 className="font-semibold text-slate-900">Ticket Categories</h2>
          <p className="text-xs text-slate-500 mt-1">{event.totalTicketsSold} / {event.maximumCapacity} tickets sold.</p>
        </Link>

        <Link
          to={`/attendees?eventId=${event.id}`}
          className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm hover:border-indigo-300 transition-colors"
        >
          <Users className="h-6 w-6 text-indigo-600 mb-3" />
          <h2 className="font-semibold text-slate-900">Attendees ({event.totalRegistrations})</h2>
          <p className="text-xs text-slate-500 mt-1">Search, filter &amp; export participants.</p>
        </Link>
      </div>

      {/* Overview Card */}
      <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-6">
          {event.bannerImageUrl && (
            <img
              src={resolveAssetUrl(event.bannerImageUrl)}
              alt={event.title}
              className="w-full md:w-72 h-44 rounded-lg object-cover border shrink-0"
            />
          )}
          <div className="flex-1 space-y-2 text-sm text-slate-700">
            <h3 className="text-base font-semibold text-slate-900">Description</h3>
            <p className="whitespace-pre-line">{event.description}</p>
            <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
              <p><strong>Organizer:</strong> {event.organizerName}</p>
              <p><strong>Contact:</strong> {event.contactEmail} • {event.contactNumber}</p>
              <p><strong>Venue:</strong> {event.venue || 'Online'} {event.city ? `(${event.city})` : ''}</p>
              <p><strong>Mode:</strong> {event.eventMode}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" /> Delete Event
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete Event?"
        message={`Permanently delete "${event.title}"? This action cannot be undone.`}
        confirmLabel="Delete Event"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
