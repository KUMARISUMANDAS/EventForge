import { useEffect, useId, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, Eye, Search, Users, X, XCircle } from 'lucide-react';
import { eventsApi, registrationsApi, ticketsApi } from '../../api/endpoints';
import { getApiErrorMessage } from '../../api/client';
import { ConfirmDialog, EmptyState, LoadingSpinner, StatusBadge } from '../../components/CommonUI';
import type { EventItem, Registration, RegistrationStatus, TicketCategory } from '../../types';

export function RegistrationsAndAttendeesPage({ mode }: { mode: 'registrations' | 'attendees' }) {
  const [searchParams] = useSearchParams();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [tickets, setTickets] = useState<TicketCategory[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [eventId, setEventId] = useState(searchParams.get('eventId') ?? '');
  const [ticketCategoryId, setTicketCategoryId] = useState('');
  const [statusFilter, setStatusFilter] = useState<RegistrationStatus | ''>('');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const [detailTarget, setDetailTarget] = useState<Registration | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Registration | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const detailTitleId = useId();

  useEffect(() => {
    eventsApi
      .getAll()
      .then(({ data }) => setEvents(data))
      .catch((err) => toast.error(getApiErrorMessage(err)));
  }, []);

  useEffect(() => {
    if (!eventId) {
      setTickets([]);
      setTicketCategoryId('');
      return;
    }
    ticketsApi
      .getAll(eventId)
      .then(({ data }) => setTickets(data))
      .catch(() => setTickets([]));
  }, [eventId]);

  const loadRegistrations = async (targetPage = page) => {
    setLoading(true);
    try {
      const { data } = await registrationsApi.getAll({
        eventId: eventId || undefined,
        ticketCategoryId: ticketCategoryId || undefined,
        status: statusFilter || undefined,
        search: search || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        page: targetPage,
        pageSize: 15,
      });
      setRegistrations(data.items);
      setTotalCount(data.totalCount);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRegistrations(page);
  }, [eventId, ticketCategoryId, statusFilter, fromDate, toDate, page]);

  useEffect(() => {
    const dialog = detailDialogRef.current;
    if (!dialog) return;
    if (detailTarget && !dialog.open) dialog.showModal();
    else if (!detailTarget && dialog.open) dialog.close();
  }, [detailTarget]);

  const handleStatusChange = async (reg: Registration, nextStatus: RegistrationStatus) => {
    try {
      const { data } = await registrationsApi.updateStatus(reg.id, nextStatus);
      setRegistrations((prev) => prev.map((r) => (r.id === reg.id ? data : r)));
      if (detailTarget?.id === reg.id) setDetailTarget(data);
      toast.success('Registration status updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      const { data } = await registrationsApi.cancel(cancelTarget.id);
      setRegistrations((prev) => prev.map((r) => (r.id === data.id ? data : r)));
      toast.success('Registration cancelled and ticket capacity restored.');
      setCancelTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setIsCancelling(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await registrationsApi.exportCsv({
        eventId: eventId || undefined,
        ticketCategoryId: ticketCategoryId || undefined,
        status: statusFilter || undefined,
        search: search || undefined,
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendees-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV exported.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Export failed.'));
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / 15));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {mode === 'attendees' ? 'Attendees Directory' : 'Event Registrations'}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {mode === 'attendees'
              ? 'Inspect participant profiles, dynamic form answers, check-in status, and export CSV.'
              : 'Track registrations, manage statuses, cancel bookings, and export reports.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filters */}
      <search className="block rounded-xl bg-white border border-slate-200 p-4 shadow-sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadRegistrations(1);
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
        >
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone, or ref..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <select
            aria-label="Filter by event"
            value={eventId}
            onChange={(e) => {
              setPage(1);
              setEventId(e.target.value);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by ticket category"
            value={ticketCategoryId}
            onChange={(e) => {
              setPage(1);
              setTicketCategoryId(e.target.value);
            }}
            disabled={!eventId}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100"
          >
            <option value="">All Ticket Tiers</option>
            {tickets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value as RegistrationStatus | '');
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Statuses</option>
            <option value="Confirmed">Confirmed</option>
            <option value="PendingPayment">Pending Payment</option>
            <option value="CheckedIn">Checked In</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Apply Filters
          </button>

          <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <label className="flex items-center gap-1.5">
              <span>From:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded border border-slate-300 px-2 py-1 text-xs"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span>To:</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded border border-slate-300 px-2 py-1 text-xs"
              />
            </label>
            {(eventId || ticketCategoryId || statusFilter || search || fromDate || toDate) && (
              <button
                type="button"
                onClick={() => {
                  setEventId('');
                  setTicketCategoryId('');
                  setStatusFilter('');
                  setSearch('');
                  setFromDate('');
                  setToDate('');
                  setPage(1);
                }}
                className="text-indigo-600 font-semibold hover:underline"
              >
                Reset all
              </button>
            )}
          </div>
        </form>
      </search>

      {loading ? (
        <LoadingSpinner label="Loading registrations..." />
      ) : registrations.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No matching registrations"
          description="Try clearing filters or share your published event link to collect participant registrations."
        />
      ) : (
        <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="responsive-table-wrapper" tabIndex={0} role="region" aria-label="Registrations list">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Ref #</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Attendee</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Event</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Ticket &amp; Qty</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {registrations.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-600 whitespace-nowrap">
                      {r.referenceNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{r.fullName}</p>
                      <p className="text-xs text-slate-500">{r.email}</p>
                      <p className="text-xs text-slate-400">{r.mobileNumber}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{r.eventTitle}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {r.tickets.map((t, i) => (
                        <div key={i}>
                          {t.ticketCategoryName} × {t.quantity}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(r.registeredAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      {r.status === 'Cancelled' ? (
                        <StatusBadge status={r.status} />
                      ) : (
                        <select
                          aria-label={`Update status for ${r.fullName}`}
                          value={r.status}
                          onChange={(e) => handleStatusChange(r, e.target.value as RegistrationStatus)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium"
                        >
                          <option value="Confirmed">Confirmed</option>
                          <option value="CheckedIn">Checked In</option>
                          <option value="PendingPayment">Pending Payment</option>
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => setDetailTarget(r)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" /> Details
                      </button>
                      {r.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(r)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span>
              Showing page {page} of {totalPages} ({totalCount} total)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Native Detail Modal */}
      <dialog
        ref={detailDialogRef}
        aria-labelledby={detailTitleId}
        onCancel={(e) => {
          e.preventDefault();
          setDetailTarget(null);
        }}
        className="w-full max-w-lg"
      >
        {detailTarget && (
          <div className="rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-200 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h1 id={detailTitleId} className="text-lg font-bold text-slate-900">
                  {detailTarget.fullName}
                </h1>
                <p className="text-xs font-mono text-indigo-600">{detailTarget.referenceNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
                aria-label="Close details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="font-medium text-slate-900">{detailTarget.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Mobile</p>
                <p className="font-medium text-slate-900">{detailTarget.mobileNumber}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Event</p>
                <p className="font-medium text-slate-900">{detailTarget.eventTitle}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <StatusBadge status={detailTarget.status} />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Tickets</p>
              {detailTarget.tickets.map((t, i) => (
                <div key={i} className="flex justify-between text-sm bg-slate-50 rounded-lg px-3 py-2">
                  <span>{t.ticketCategoryName} × {t.quantity}</span>
                  <span className="font-semibold">{t.unitPrice === 0 ? 'Free' : `₹${(t.unitPrice * t.quantity).toFixed(2)}`}</span>
                </div>
              ))}
            </div>

            {detailTarget.fieldValues.length > 0 && (
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Custom Registration Responses
                </p>
                <dl className="space-y-2 text-sm">
                  {detailTarget.fieldValues.map((fv, i) => (
                    <div key={i} className="flex justify-between gap-4 border-b border-slate-100 pb-1.5">
                      <dt className="text-slate-500">{fv.fieldLabel}</dt>
                      <dd className="font-medium text-slate-900 text-right">{fv.fieldValue || '—'}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                autoFocus
                onClick={() => setDetailTarget(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </dialog>

      <ConfirmDialog
        open={!!cancelTarget}
        title="Cancel Registration?"
        message={`Cancel registration ${cancelTarget?.referenceNumber} for ${cancelTarget?.fullName}? Ticket inventory will be restored automatically.`}
        confirmLabel="Cancel Registration"
        isBusy={isCancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
