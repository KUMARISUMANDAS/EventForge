import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../api/endpoints';
import { getApiErrorMessage } from '../../api/client';

interface ResetForm {
  email: string;
  token: string;
  newPassword: string;
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetForm>({
    defaultValues: {
      email: params.get('email') ?? '',
      token: params.get('token') ?? '',
      newPassword: '',
    },
  });

  const onSubmit = async (values: ResetForm) => {
    setIsSubmitting(true);
    try {
      await authApi.resetPassword(values);
      toast.success('Password reset successfully. You can now sign in.');
      navigate('/login');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <h1 className="text-xl font-bold text-slate-900">Reset Password</h1>
        <p className="mt-1 text-sm text-slate-600">Enter your reset token and choose a new password.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              {...register('email', { required: 'Email is required.' })}
            />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="token" className="block text-sm font-medium text-slate-700 mb-1">
              Reset Token
            </label>
            <input
              id="token"
              type="text"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              {...register('token', { required: 'Reset token is required.' })}
            />
            {errors.token && <p className="mt-1 text-xs text-rose-600">{errors.token.message}</p>}
          </div>

          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-slate-700 mb-1">
              New Password
            </label>
            <input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              {...register('newPassword', {
                required: 'New password is required.',
                minLength: { value: 8, message: 'At least 8 characters required.' },
              })}
            />
            {errors.newPassword && <p className="mt-1 text-xs text-rose-600">{errors.newPassword.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
