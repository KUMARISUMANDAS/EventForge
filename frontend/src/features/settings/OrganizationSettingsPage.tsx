import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Save, Upload } from 'lucide-react';
import { organizationApi } from '../../api/endpoints';
import { getApiErrorMessage, resolveAssetUrl } from '../../api/client';
import { LoadingSpinner } from '../../components/CommonUI';
import { useAuth } from '../../context/AuthContext';
import type { OrganizationProfile } from '../../types';

interface OrgForm {
  name: string;
  email: string;
  phone: string;
  website: string;
  description: string;
}

export function OrganizationSettingsPage() {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState<OrganizationProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OrgForm>();

  useEffect(() => {
    organizationApi
      .getProfile()
      .then(({ data }) => {
        setProfile(data);
        reset({
          name: data.name,
          email: data.email,
          phone: data.phone,
          website: data.website ?? '',
          description: data.description ?? '',
        });
      })
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [reset]);

  const onSubmit = async (values: OrgForm) => {
    setSaving(true);
    try {
      const { data } = await organizationApi.updateProfile(values);
      setProfile(data);
      await refreshUser();
      toast.success('Organization profile updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { data } = await organizationApi.uploadLogo(file);
      setProfile(data);
      await refreshUser();
      toast.success('Organization logo updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading organization settings..." />;

  const logoSrc = resolveAssetUrl(profile?.logoUrl);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Organization Settings</h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage your organization identity, contact details, and branding logo.
        </p>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-200">
          {logoSrc ? (
            <img src={logoSrc} alt={profile?.name} className="h-20 w-20 rounded-xl object-cover border" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 font-bold text-xl">
              {profile?.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <h2 className="text-base font-semibold text-slate-900">{profile?.name}</h2>
            <p className="text-xs text-slate-500 mb-3">Organization Slug: {profile?.slug}</p>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Upload className="h-4 w-4" />
              <span>Change Logo</span>
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="sr-only" />
            </label>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="org-name" className="block text-sm font-medium text-slate-700 mb-1">
                Organization Name
              </label>
              <input
                id="org-name"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                {...register('name', { required: 'Organization name is required.' })}
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="org-email" className="block text-sm font-medium text-slate-700 mb-1">
                Contact Email
              </label>
              <input
                id="org-email"
                type="email"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                {...register('email', { required: 'Email is required.' })}
              />
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="org-phone" className="block text-sm font-medium text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                id="org-phone"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                {...register('phone', { required: 'Phone is required.' })}
              />
              {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
            </div>

            <div>
              <label htmlFor="org-website" className="block text-sm font-medium text-slate-700 mb-1">
                Website
              </label>
              <input
                id="org-website"
                type="url"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                {...register('website')}
              />
            </div>
          </div>

          <div>
            <label htmlFor="org-desc" className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              id="org-desc"
              rows={4}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              {...register('description')}
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
