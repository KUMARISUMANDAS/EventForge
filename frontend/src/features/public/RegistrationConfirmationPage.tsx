import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, CheckCircle2, Clock, Printer } from 'lucide-react';
import { publicEventsApi } from '../../api/endpoints';
import { LoadingSpinner, StatusBadge } from '../../components/CommonUI';
import type { Registration } from '../../types';

export function RegistrationConfirmationPage() {
  const { slug, referenceNumber } = useParams<{ slug: string; referenceNumber: string }>();
  const location = useLocation();
  const initial = (location.state as { registration?: Registration } | null)?.registration ?? null;

  const [registration, setRegistration] = useState<Registration | null>(initial);
  const [loading, setLoading] = useState(!initial);

  useEffect(() => {
    if (initial || !slug || !referenceNumber) return;
    publicEventsApi
      .getConfirmation(slug, referenceNumber)
      .then(({ data }) => setRegistration(data))
      .finally(() => setLoading(false));
  }, [slug, referenceNumber, initial]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingSpinner label="Loading confirmation pass..." />
      </div>
    );
  }

  if (!registration) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="rounded-xl bg-white border p-8 text-center max-w-md">
          <h1 className="text-lg font-bold text-slate-900">Confirmation Not Found</h1>
          <Link to={`/events/${slug}`} className="mt-4 inline-block text-sm font-semibold text-indigo-600">
            ← Back to Event Page
          </Link>
        </div>
      </div>
    );
  }

  const qrPayload = JSON.stringify({
    ref: registration.referenceNumber,
    event: registration.eventSlug,
    attendee: registration.fullName,
    email: registration.email,
  });

  return (
    <div className="min-h-screen bg-slate-100 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-between print:hidden">
          <Link to={`/events/${slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-900">
            <ArrowLeft className="h-4 w-4" /> Back to Event Page
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" /> Print / Save Ticket PDF
          </button>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 to-sky-500 p-6 text-white flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-white/90">
                {registration.isPaymentPending ? (
                  <Clock className="h-5 w-5" />
                ) : (
                  <CheckCircle2 className="h-5 w-5" />
                )}
                <span>
                  {registration.isPaymentPending ? 'Spot Reserved — Payment Pending' : 'Registration Confirmed'}
                </span>
              </div>
              <h1 className="mt-1 text-2xl font-extrabold">{registration.eventTitle}</h1>
              <p className="mt-1 text-xs font-mono bg-white/15 inline-block px-2.5 py-1 rounded">
                Reference ID: {registration.referenceNumber}
              </p>
            </div>
            <div className="bg-white p-2.5 rounded-xl shrink-0">
              <QRCodeSVG value={qrPayload} size={96} />
            </div>
          </div>

          <div className="p-6 space-y-5">
            {registration.isPaymentPending && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
                <strong>Payment Integration Pending:</strong> Paid ticket checkout is currently outside demo scope. Your registration is recorded under <strong>Pending Payment</strong>.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Attendee Name</p>
                <p className="font-semibold text-slate-900 mt-0.5">{registration.fullName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Status</p>
                <div className="mt-1">
                  <StatusBadge status={registration.status} />
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Email</p>
                <p className="text-slate-800 mt-0.5">{registration.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Mobile</p>
                <p className="text-slate-800 mt-0.5">{registration.mobileNumber}</p>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Ticket Details</h2>
              <div className="space-y-2">
                {registration.tickets.map((t, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-2.5 text-sm">
                    <span className="font-medium text-slate-900">
                      {t.ticketCategoryName} × {t.quantity}
                    </span>
                    <span className="font-semibold text-slate-700">
                      {t.unitPrice === 0 ? 'Free' : `₹${(t.unitPrice * t.quantity).toFixed(2)}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {registration.fieldValues.length > 0 && (
              <div className="border-t border-slate-100 pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Submitted Participant Details
                </h2>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  {registration.fieldValues.map((fv, i) => (
                    <div key={i} className="rounded-lg bg-slate-50 p-3">
                      <dt className="text-xs text-slate-500">{fv.fieldLabel}</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">{fv.fieldValue || '—'}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
