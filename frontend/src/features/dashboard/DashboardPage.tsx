import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  FileEdit,
  Ticket,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dashboardApi } from '../../api/endpoints';
import { getApiErrorMessage } from '../../api/client';
import { EmptyState, LoadingSpinner, StatusBadge } from '../../components/CommonUI';
import type { DashboardSummary } from '../../types';

export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [eventTab, setEventTab] = useState<'upcoming' | 'past'>('upcoming');

  useEffect(() => {
    dashboardApi
      .getSummary()
      .then(({ data }) => setSummary(data))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading organization dashboard..." />;
  if (!summary) return null;

  const stats = [
    { label: 'Total Events', value: summary.totalEvents, icon: Calendar, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Published Events', value: summary.publishedEvents, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Draft Events', value: summary.draftEvents, icon: FileEdit, color: 'bg-amber-50 text-amber-600' },
    { label: 'Total Registrations', value: summary.totalRegistrations, icon: Users, color: 'bg-sky-50 text-sky-600' },
    { label: 'Total Tickets Sold', value: summary.totalTicketsSold, icon: Ticket, color: 'bg-violet-50 text-violet-600' },
  ];

  const displayedEvents = eventTab === 'upcoming' ? summary.upcomingEvents : summary.pastEvents;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Organization Dashboard</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Real-time overview of your events, ticket inventory, and attendee registrations.
          </p>
        </div>
        <Link
          to="/events/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <CalendarPlus className="h-4 w-4" />
          <span>Create New Event</span>
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  {item.label}
                </span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">{item.value}</p>
            </div>
          );
        })}
      </div>

      {/* Chart + Upcoming/Past Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-indigo-600" />
                <span>Registration Analytics (Last 14 Days)</span>
              </h2>
              <p className="text-xs text-slate-500">Daily registrations and tickets reserved</p>
            </div>
            <Link to="/reports" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              Full Reports →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.registrationTrend}>
                <defs>
                  <linearGradient id="regGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="registrations"
                  name="Registrations"
                  stroke="#4f46e5"
                  strokeWidth={2}
                  fill="url(#regGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="ticketsSold"
                  name="Tickets Sold"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Events Timeline</h2>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setEventTab('upcoming')}
                className={`rounded-md px-2.5 py-1 ${
                  eventTab === 'upcoming' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Upcoming ({summary.upcomingEvents.length})
              </button>
              <button
                type="button"
                onClick={() => setEventTab('past')}
                className={`rounded-md px-2.5 py-1 ${
                  eventTab === 'past' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Past ({summary.pastEvents.length})
              </button>
            </div>
          </div>

          {displayedEvents.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-slate-500 text-sm">
              <Calendar className="h-8 w-8 text-slate-300 mb-2" />
              <p>No {eventTab} events yet.</p>
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {displayedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-lg border border-slate-200 p-3 hover:border-indigo-200 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/events/${ev.id}`}
                      className="text-sm font-semibold text-slate-900 hover:text-indigo-600 line-clamp-1"
                    >
                      {ev.title}
                    </Link>
                    <StatusBadge status={ev.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {ev.startDate} • {ev.totalTicketsSold}/{ev.maximumCapacity} seats
                  </p>
                  <div className="mt-2 flex items-center gap-3 text-xs">
                    <Link to={`/events/${ev.id}/landing-page`} className="text-indigo-600 font-medium hover:underline">
                      Page Builder
                    </Link>
                    {ev.status === 'Published' && (
                      <Link
                        to={`/events/${ev.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
                      >
                        Public Link <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Registrations */}
      <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">Recent Registrations</h2>
          <Link to="/registrations" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
            View All →
          </Link>
        </div>

        {summary.recentRegistrations.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No registrations yet"
            description="Publish an event and share its public link to start collecting registrations."
          />
        ) : (
          <div className="responsive-table-wrapper" tabIndex={0} role="region" aria-label="Recent registrations">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Reference</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Attendee</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Event</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Ticket</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {summary.recentRegistrations.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-600">{r.referenceNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{r.fullName}</p>
                      <p className="text-xs text-slate-500">{r.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{r.eventTitle}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {r.tickets.map((t) => `${t.ticketCategoryName} (${t.quantity})`).join(', ')}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(r.registeredAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
