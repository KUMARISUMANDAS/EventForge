import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BarChart3, Ticket, TrendingUp, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { eventsApi, reportsApi } from '../../api/endpoints';
import { getApiErrorMessage } from '../../api/client';
import { LoadingSpinner } from '../../components/CommonUI';
import type { EventItem, ReportsOverview } from '../../types';

export function ReportsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [report, setReport] = useState<ReportsOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    eventsApi.getAll().then(({ data }) => setEvents(data)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    reportsApi
      .getOverview(selectedEventId || undefined)
      .then(({ data }) => setReport(data))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [selectedEventId]);

  if (loading) return <LoadingSpinner label="Generating analytics reports..." />;
  if (!report) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports &amp; Analytics</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track event-wise registrations, ticket category sales, remaining capacity, and trends.
          </p>
        </div>

        <select
          aria-label="Filter report by event"
          value={selectedEventId}
          onChange={(e) => setSelectedEventId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
        >
          <option value="">All Organization Events</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Registrations</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{report.totalRegistrations}</p>
          </div>
          <div className="h-11 w-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Tickets Sold</p>
            <p className="mt-2 text-3xl font-bold text-emerald-600">{report.totalTicketsSold}</p>
          </div>
          <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Ticket className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Available Tickets</p>
            <p className="mt-2 text-3xl font-bold text-sky-600">{report.totalAvailableTickets}</p>
          </div>
          <div className="h-11 w-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <BarChart3 className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-indigo-600" />
            <span>Available vs. Sold Tickets by Event</span>
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.eventWiseRegistrations}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="eventTitle" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="ticketsSold" name="Sold" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="ticketsRemaining" name="Remaining" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-indigo-600" />
            <span>30-Day Registration Trend</span>
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={report.registrationTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="registrations"
                  name="Registrations"
                  stroke="#4f46e5"
                  fill="#4f46e5"
                  fillOpacity={0.18}
                />
                <Area
                  type="monotone"
                  dataKey="ticketsSold"
                  name="Tickets"
                  stroke="#0ea5e9"
                  fill="#0ea5e9"
                  fillOpacity={0.1}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Event-wise Table */}
      <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Event-wise Registration Breakdown</h2>
        <div className="responsive-table-wrapper" tabIndex={0} role="region" aria-label="Event-wise registrations">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Event</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Active Regs</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Confirmed</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Pending Pay</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Cancelled</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Sold / Cap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.eventWiseRegistrations.map((row) => (
                <tr key={row.eventId}>
                  <td className="px-4 py-3 font-medium text-slate-900">{row.eventTitle}</td>
                  <td className="px-4 py-3 text-right font-semibold">{row.totalRegistrations}</td>
                  <td className="px-4 py-3 text-right text-emerald-600">{row.confirmedRegistrations}</td>
                  <td className="px-4 py-3 text-right text-amber-600">{row.pendingPaymentRegistrations}</td>
                  <td className="px-4 py-3 text-right text-rose-600">{row.cancelledRegistrations}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs">
                    {row.ticketsSold} / {row.maximumCapacity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ticket Category Sales Table */}
      <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Ticket Category Sales</h2>
        <div className="responsive-table-wrapper" tabIndex={0} role="region" aria-label="Ticket category sales">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Event</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Category</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Price</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Sold</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Remaining</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Total Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.ticketCategorySales.map((tc) => (
                <tr key={tc.ticketCategoryId}>
                  <td className="px-4 py-3 text-slate-700">{tc.eventTitle}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{tc.ticketName}</td>
                  <td className="px-4 py-3 text-right">{tc.price === 0 ? 'Free' : `₹${tc.price.toFixed(2)}`}</td>
                  <td className="px-4 py-3 text-right font-semibold text-indigo-600">{tc.soldQuantity}</td>
                  <td className="px-4 py-3 text-right text-emerald-600">{tc.remainingQuantity}</td>
                  <td className="px-4 py-3 text-right">{tc.totalQuantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
