import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Building2, Calendar, LogOut, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import { adminApi } from '../../api/endpoints';
import { getApiErrorMessage } from '../../api/client';
import { ConfirmDialog, LoadingSpinner, StatusBadge } from '../../components/CommonUI';
import { useAuth } from '../../context/AuthContext';
import type { AdminEvent, AdminOrganization, AdminOverview } from '../../types';

export function AdminPanelPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [orgs, setOrgs] = useState<AdminOrganization[]>([]);
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [takedownTarget, setTakedownTarget] = useState<AdminEvent | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ov, orgRes, evRes] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getOrganizations(),
        adminApi.getEvents(),
      ]);
      setOverview(ov.data);
      setOrgs(orgRes.data);
      setEvents(evRes.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleOrg = async (org: AdminOrganization) => {
    try {
      const { data } = await adminApi.toggleOrganizationActive(org.id);
      setOrgs((prev) => prev.map((o) => (o.id === data.id ? data : o)));
      toast.success(`Organization ${data.isActive ? 'activated' : 'deactivated'}.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleTakedown = async () => {
    if (!takedownTarget) return;
    try {
      const { data } = await adminApi.takedownEvent(takedownTarget.id);
      setEvents((prev) => prev.map((e) => (e.id === data.id ? data : e)));
      toast.success(`Event "${data.title}" has been taken down.`);
      setTakedownTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading Platform Admin Console..." />;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 text-white px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-indigo-400" />
          <span className="font-bold text-lg">EventForge Platform Admin</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-slate-300 hidden sm:inline">{user?.email}</span>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-slate-700"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {overview && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Organizations', value: overview.totalOrganizations, icon: Building2 },
              { label: 'Active Orgs', value: overview.activeOrganizations, icon: ShieldCheck },
              { label: 'Total Events', value: overview.totalEvents, icon: Calendar },
              { label: 'Published Events', value: overview.publishedEvents, icon: Calendar },
              { label: 'Platform Registrations', value: overview.totalRegistrations, icon: Users },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                    <span>{s.label}</span>
                    <Icon className="h-4 w-4 text-indigo-600" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-slate-900">{s.value}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Organizations */}
        <section className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-4">Registered Organizations</h2>
          <div className="responsive-table-wrapper" tabIndex={0} role="region" aria-label="Organizations">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Organization</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Contact</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Events</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Registrations</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orgs.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{o.name}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>{o.email}</div>
                      <div className="text-xs text-slate-400">{o.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-right">{o.eventCount}</td>
                    <td className="px-4 py-3 text-right">{o.totalRegistrations}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={o.isActive ? 'Active' : 'Cancelled'} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleOrg(o)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          o.isActive
                            ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {o.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Events Moderation */}
        <section className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-4">All Platform Events</h2>
          <div className="responsive-table-wrapper" tabIndex={0} role="region" aria-label="Platform events">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Event</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Organization</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Date</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Regs</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{ev.title}</td>
                    <td className="px-4 py-3 text-slate-600">{ev.organizationName}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{ev.startDate}</td>
                    <td className="px-4 py-3 text-right">{ev.registrationCount}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={ev.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {ev.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => setTakedownTarget(ev)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" /> Take Down
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <ConfirmDialog
        open={!!takedownTarget}
        title="Take Down Event?"
        message={`Cancel and unpublish "${takedownTarget?.title}"? Public registration will close immediately.`}
        confirmLabel="Take Down Event"
        onConfirm={handleTakedown}
        onCancel={() => setTakedownTarget(null)}
      />
    </div>
  );
}
