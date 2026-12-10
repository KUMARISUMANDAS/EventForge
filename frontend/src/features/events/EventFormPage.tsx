import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Image as ImageIcon, Save, Upload } from 'lucide-react';
import { eventsApi } from '../../api/endpoints';
import { getApiErrorMessage, resolveAssetUrl } from '../../api/client';
import { LoadingSpinner } from '../../components/CommonUI';
import { useAuth } from '../../context/AuthContext';
import type { EventMode } from '../../types';

interface EventFormValues {
  title: string;
  slug: string;
  category: string;
  description: string;
  eventMode: EventMode;
  onlineMeetingUrl: string;
  promoVideoUrl: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  fullAddress: string;
  city: string;
  state: string;
  country: string;
  organizerName: string;
  contactEmail: string;
  contactNumber: string;
  maximumCapacity: number;
}

const CATEGORIES = [
  'Technology',
  'Conference',
  'Workshop',
  'Hackathon',
  'Webinar',
  'Business',
  'Design',
  'Cultural',
  'Community',
];

export function EventFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [pendingBanner, setPendingBanner] = useState<File | null>(null);
  const [pendingLogo, setPendingLogo] = useState<File | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<EventFormValues>({
    defaultValues: {
      title: '',
      slug: '',
      category: 'Technology',
      description: '',
      eventMode: 'Offline',
      onlineMeetingUrl: '',
      promoVideoUrl: '',
      startDate: todayStr,
      endDate: todayStr,
      startTime: '10:00',
      endTime: '17:00',
      venue: '',
      fullAddress: '',
      city: '',
      state: '',
      country: 'India',
      organizerName: user?.organizationName ?? '',
      contactEmail: user?.email ?? '',
      contactNumber: '+91 9876543210',
      maximumCapacity: 200,
    },
  });

  const eventMode = watch('eventMode');

  useEffect(() => {
    if (!id) return;
    eventsApi
      .getById(id)
      .then(({ data }) => {
        setBannerUrl(data.bannerImageUrl ?? null);
        setLogoUrl(data.logoImageUrl ?? null);
        setGalleryUrls(data.galleryImageUrls ?? []);
        reset({
          title: data.title,
          slug: data.slug,
          category: data.category,
          description: data.description,
          eventMode: data.eventMode,
          onlineMeetingUrl: data.onlineMeetingUrl ?? '',
          promoVideoUrl: data.promoVideoUrl ?? '',
          startDate: data.startDate,
          endDate: data.endDate,
          startTime: data.startTime.slice(0, 5),
          endTime: data.endTime.slice(0, 5),
          venue: data.venue ?? '',
          fullAddress: data.fullAddress ?? '',
          city: data.city ?? '',
          state: data.state ?? '',
          country: data.country ?? '',
          organizerName: data.organizerName,
          contactEmail: data.contactEmail,
          contactNumber: data.contactNumber,
          maximumCapacity: data.maximumCapacity,
        });
      })
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, reset]);

  const normalizeTime = (val: string) => (val.length === 5 ? `${val}:00` : val);

  const onSubmit = async (values: EventFormValues) => {
    setSaving(true);
    try {
      const payload = {
        ...values,
        slug: values.slug.trim() || null,
        startTime: normalizeTime(values.startTime),
        endTime: normalizeTime(values.endTime),
        maximumCapacity: Number(values.maximumCapacity),
        bannerImageUrl: bannerUrl,
        logoImageUrl: logoUrl,
        galleryImageUrls: galleryUrls,
      };

      const saved = isEdit
        ? (await eventsApi.update(id!, payload)).data
        : (await eventsApi.create(payload)).data;

      if (pendingBanner) {
        await eventsApi.uploadMedia(saved.id, 'banner', pendingBanner);
      }
      if (pendingLogo) {
        await eventsApi.uploadMedia(saved.id, 'logo', pendingLogo);
      }

      toast.success(isEdit ? 'Event updated successfully!' : 'Event created! Now customize its landing page.');
      navigate(isEdit ? `/events/${saved.id}` : `/events/${saved.id}/landing-page`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const uploadImmediate = async (mediaType: 'banner' | 'logo' | 'gallery', file: File) => {
    if (!id) {
      if (mediaType === 'banner') {
        setPendingBanner(file);
        setBannerUrl(URL.createObjectURL(file));
      } else if (mediaType === 'logo') {
        setPendingLogo(file);
        setLogoUrl(URL.createObjectURL(file));
      }
      return;
    }

    try {
      const { data } = await eventsApi.uploadMedia(id, mediaType, file);
      if (mediaType === 'banner') setBannerUrl(data.url);
      else if (mediaType === 'logo') setLogoUrl(data.url);
      else setGalleryUrls((prev) => [...prev, data.url]);
      toast.success('Image uploaded.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading event details..." />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link to="/events" className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isEdit ? 'Edit Event Details' : 'Create New Event'}
          </h1>
          <p className="text-sm text-slate-600">
            Step 1 of event setup: details, schedule, venue/online mode, and media assets.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Section 1: Basic Info */}
        <section className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
            1. Basic Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="title" className="block text-sm font-medium text-slate-700 mb-1">
                Event Title <span className="text-rose-500">*</span>
              </label>
              <input
                id="title"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                placeholder="e.g., Annual Tech Conference 2026"
                {...register('title', { required: 'Event title is required.' })}
              />
              {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>}
            </div>

            <div>
              <label htmlFor="category" className="block text-sm font-medium text-slate-700 mb-1">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                id="category"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                {...register('category', { required: true })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="slug" className="block text-sm font-medium text-slate-700 mb-1">
                Public URL Slug (Optional)
              </label>
              <input
                id="slug"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                placeholder="auto-generated-from-title"
                {...register('slug')}
              />
            </div>

            <div>
              <label htmlFor="eventMode" className="block text-sm font-medium text-slate-700 mb-1">
                Event Format
              </label>
              <select
                id="eventMode"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                {...register('eventMode')}
              >
                <option value="Offline">Offline (In-Person)</option>
                <option value="Online">Online (Virtual)</option>
                <option value="Hybrid">Hybrid (In-Person + Online)</option>
              </select>
            </div>

            <div>
              <label htmlFor="maximumCapacity" className="block text-sm font-medium text-slate-700 mb-1">
                Maximum Event Capacity <span className="text-rose-500">*</span>
              </label>
              <input
                id="maximumCapacity"
                type="number"
                min={1}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                {...register('maximumCapacity', { required: 'Capacity is required.', min: { value: 1, message: 'Must be at least 1.' } })}
              />
              {errors.maximumCapacity && (
                <p className="mt-1 text-xs text-rose-600">{errors.maximumCapacity.message}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="description" className="block text-sm font-medium text-slate-700 mb-1">
                Event Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="description"
                rows={4}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                placeholder="Describe what attendees will learn, experience, and take away..."
                {...register('description', { required: 'Description is required.' })}
              />
              {errors.description && (
                <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
              )}
            </div>
          </div>
        </section>

        {/* Section 2: Date, Time & Location */}
        <section className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
            2. Schedule &amp; Location
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label htmlFor="startDate" className="block text-sm font-medium text-slate-700 mb-1">
                Start Date *
              </label>
              <input
                id="startDate"
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                {...register('startDate', { required: true })}
              />
            </div>
            <div>
              <label htmlFor="endDate" className="block text-sm font-medium text-slate-700 mb-1">
                End Date *
              </label>
              <input
                id="endDate"
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                {...register('endDate', { required: true })}
              />
            </div>
            <div>
              <label htmlFor="startTime" className="block text-sm font-medium text-slate-700 mb-1">
                Start Time *
              </label>
              <input
                id="startTime"
                type="time"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                {...register('startTime', { required: true })}
              />
            </div>
            <div>
              <label htmlFor="endTime" className="block text-sm font-medium text-slate-700 mb-1">
                End Time *
              </label>
              <input
                id="endTime"
                type="time"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                {...register('endTime', { required: true })}
              />
            </div>
          </div>

          {eventMode !== 'Offline' && (
            <div>
              <label htmlFor="onlineMeetingUrl" className="block text-sm font-medium text-slate-700 mb-1">
                Online Meeting / Stream Link
              </label>
              <input
                id="onlineMeetingUrl"
                type="url"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                placeholder="https://meet.example.com/your-event"
                {...register('onlineMeetingUrl')}
              />
            </div>
          )}

          {eventMode !== 'Online' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="venue" className="block text-sm font-medium text-slate-700 mb-1">
                  Venue Name *
                </label>
                <input
                  id="venue"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  placeholder="Grand Convention Center"
                  {...register('venue', {
                    validate: (v) => !!v.trim() || 'Venue is required for offline/hybrid events.',
                  })}
                />
                {errors.venue && <p className="mt-1 text-xs text-rose-600">{errors.venue.message}</p>}
              </div>
              <div>
                <label htmlFor="fullAddress" className="block text-sm font-medium text-slate-700 mb-1">
                  Full Street Address
                </label>
                <input
                  id="fullAddress"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  placeholder="100 Innovation Blvd"
                  {...register('fullAddress')}
                />
              </div>
              <div>
                <label htmlFor="city" className="block text-sm font-medium text-slate-700 mb-1">
                  City
                </label>
                <input id="city" className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm" {...register('city')} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="state" className="block text-sm font-medium text-slate-700 mb-1">
                    State
                  </label>
                  <input id="state" className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm" {...register('state')} />
                </div>
                <div>
                  <label htmlFor="country" className="block text-sm font-medium text-slate-700 mb-1">
                    Country
                  </label>
                  <input id="country" className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm" {...register('country')} />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Section 3: Organizer & Media */}
        <section className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
            3. Organizer Contact &amp; Media
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="organizerName" className="block text-sm font-medium text-slate-700 mb-1">
                Organizer Name *
              </label>
              <input
                id="organizerName"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                {...register('organizerName', { required: 'Organizer name is required.' })}
              />
            </div>
            <div>
              <label htmlFor="contactEmail" className="block text-sm font-medium text-slate-700 mb-1">
                Contact Email *
              </label>
              <input
                id="contactEmail"
                type="email"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                {...register('contactEmail', { required: 'Contact email is required.' })}
              />
            </div>
            <div>
              <label htmlFor="contactNumber" className="block text-sm font-medium text-slate-700 mb-1">
                Contact Number *
              </label>
              <input
                id="contactNumber"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                {...register('contactNumber', { required: 'Contact number is required.' })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Event Banner Image</p>
              {bannerUrl ? (
                <img
                  src={resolveAssetUrl(bannerUrl)}
                  alt="Event banner preview"
                  className="h-32 w-full rounded-lg object-cover border mb-2"
                />
              ) : (
                <div className="h-32 w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 text-xs mb-2">
                  <ImageIcon className="h-5 w-5 mr-1.5" /> No banner uploaded
                </div>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Upload className="h-4 w-4" />
                <span>Upload Banner</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && uploadImmediate('banner', e.target.files[0])}
                  className="sr-only"
                />
              </label>
            </div>

            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Event Logo</p>
              {logoUrl ? (
                <img
                  src={resolveAssetUrl(logoUrl)}
                  alt="Event logo preview"
                  className="h-32 w-32 rounded-lg object-cover border mb-2"
                />
              ) : (
                <div className="h-32 w-32 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 text-xs mb-2">
                  No logo
                </div>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Upload className="h-4 w-4" />
                <span>Upload Logo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && uploadImmediate('logo', e.target.files[0])}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="promoVideoUrl" className="block text-sm font-medium text-slate-700 mb-1">
                Promotional Video Link (Optional Bonus)
              </label>
              <input
                id="promoVideoUrl"
                type="url"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                placeholder="https://youtube.com/watch?v=..."
                {...register('promoVideoUrl')}
              />
            </div>

            {isEdit && (
              <div>
                <p className="text-sm font-medium text-slate-700 mb-1">Gallery Images (Bonus)</p>
                <div className="flex flex-wrap items-center gap-2">
                  {galleryUrls.map((g, i) => (
                    <img key={i} src={resolveAssetUrl(g)} alt={`Gallery ${i + 1}`} className="h-10 w-10 rounded object-cover border" />
                  ))}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    <Upload className="h-3.5 w-3.5" /> Add Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => e.target.files?.[0] && uploadImmediate('gallery', e.target.files[0])}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Link
            to="/events"
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : isEdit ? 'Update Event' : 'Save & Build Landing Page →'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
