import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CalendarX2 } from 'lucide-react';
import { publicEventsApi } from '../../api/endpoints';
import { getApiErrorMessage } from '../../api/client';
import { LoadingSpinner } from '../../components/CommonUI';
import { PublicEventRenderer } from '../../components/PublicEventRenderer';
import type { PublicEventDetail } from '../../types';

export function PublicEventPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<PublicEventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    publicEventsApi
      .getBySlug(slug)
      .then(({ data }) => setDetail(data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleRegister = async (payload: {
    fullName: string;
    email: string;
    mobileNumber: string;
    ticketCategoryId: string;
    numberOfTickets: number;
    fieldAnswers: { formFieldId?: string; fieldKey: string; fieldLabel: string; fieldValue: string }[];
  }) => {
    if (!slug) return;
    try {
      const { data } = await publicEventsApi.register(slug, payload);
      toast.success('Registration completed!');
      navigate(`/events/${slug}/confirmation/${data.referenceNumber}`, { state: { registration: data } });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not complete registration.'));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingSpinner label="Loading event page..." />
      </div>
    );
  }

  if (notFound || !detail) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-8 text-center shadow-sm">
          <CalendarX2 className="h-12 w-12 text-slate-400 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-slate-900">Event Not Available</h1>
          <p className="mt-2 text-sm text-slate-600">
            This event may not exist, is still in draft mode, or is no longer published.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Organizer Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PublicEventRenderer
      event={detail.event}
      landingPage={detail.landingPage}
      formFields={detail.formFields}
      ticketCategories={detail.ticketCategories}
      organizationLogoUrl={detail.organizationLogoUrl}
      remainingEventCapacity={detail.remainingEventCapacity}
      canRegister={detail.canRegister}
      registrationClosedReason={detail.registrationClosedReason}
      onSubmitRegistration={handleRegister}
    />
  );
}
