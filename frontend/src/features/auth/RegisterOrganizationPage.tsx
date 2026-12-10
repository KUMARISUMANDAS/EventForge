import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Building2, Eye, EyeOff, Sparkles, Upload } from 'lucide-react';
import { authApi } from '../../api/endpoints';
import { getApiErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

interface RegisterForm {
  organizationName: string;
  fullName: string;
  email: string;
  phone: string;
  password: string;
  website?: string;
  description?: string;
}

export function RegisterOrganizationPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>();

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const onSubmit = async (values: RegisterForm) => {
    setIsSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('organizationName', values.organizationName);
      fd.append('fullName', values.fullName);
      fd.append('email', values.email);
      fd.append('phone', values.phone);
      fd.append('password', values.password);
      if (values.website) fd.append('website', values.website);
      if (values.description) fd.append('description', values.description);
      if (logoFile) fd.append('logo', logoFile);

      const { data } = await authApi.register(fd);
      setSession(data);
      toast.success('Organization registered! Welcome to EventForge.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-8 shadow-2xl">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold text-slate-900">EventForge</span>
        </div>

        <h1 className="text-2xl font-bold text-slate-900">Register your organization</h1>
        <p className="mt-1 text-sm text-slate-600">
          Set up your dedicated workspace to publish events, build landing pages, and manage attendees.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="organizationName" className="block text-sm font-medium text-slate-700 mb-1">
                Organization Name <span aria-hidden="true" className="text-rose-500">*</span>
              </label>
              <input
                id="organizationName"
                type="text"
                autoComplete="organization"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                placeholder="Addon Tech Community"
                {...register('organizationName', { required: 'Organization name is required.' })}
              />
              {errors.organizationName && (
                <p className="mt-1 text-xs text-rose-600">{errors.organizationName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-slate-700 mb-1">
                Admin Full Name <span aria-hidden="true" className="text-rose-500">*</span>
              </label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                placeholder="Aarav Sharma"
                {...register('fullName', { required: 'Full name is required.' })}
              />
              {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>}
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
                Work Email <span aria-hidden="true" className="text-rose-500">*</span>
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                placeholder="events@company.com"
                {...register('email', {
                  required: 'Email is required.',
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email.' },
                })}
              />
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-slate-700 mb-1">
                Phone Number <span aria-hidden="true" className="text-rose-500">*</span>
              </label>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                placeholder="+91 9876543210"
                {...register('phone', { required: 'Phone number is required.' })}
              />
              {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
              Password <span aria-hidden="true" className="text-rose-500">*</span>
            </label>
            <p id="pw-rules" className="text-xs text-slate-500 mb-1.5">
              Minimum 8 characters with uppercase, lowercase, number, and special character.
            </p>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                aria-describedby="pw-rules"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm"
                placeholder="Create a strong password"
                {...register('password', {
                  required: 'Password is required.',
                  minLength: { value: 8, message: 'At least 8 characters required.' },
                  pattern: {
                    value: /(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{8,}/,
                    message: 'Include uppercase, lowercase, number, and symbol.',
                  },
                })}
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="website" className="block text-sm font-medium text-slate-700 mb-1">
                Website (Optional)
              </label>
              <input
                id="website"
                type="url"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                placeholder="https://yourorg.com"
                {...register('website')}
              />
            </div>

            <div>
              <label htmlFor="logo" className="block text-sm font-medium text-slate-700 mb-1">
                Organization Logo (Optional)
              </label>
              <div className="flex items-center gap-3">
                {logoPreview && (
                  <img src={logoPreview} alt="Logo preview" className="h-10 w-10 rounded-lg object-cover border" />
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
                  <Upload className="h-4 w-4" />
                  <span>{logoFile ? logoFile.name : 'Upload Logo'}</span>
                  <input id="logo" type="file" accept="image/*" onChange={onFileChange} className="sr-only" />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-slate-700 mb-1">
              Organization Description
            </label>
            <textarea
              id="description"
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              placeholder="Tell attendees about your organization and events..."
              {...register('description')}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Building2 className="h-4 w-4" />
            <span>{isSubmitting ? 'Creating Organization...' : 'Create Organization Account'}</span>
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
