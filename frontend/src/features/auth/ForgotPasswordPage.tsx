import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { KeyRound } from 'lucide-react';
import { authApi } from '../../api/endpoints';
import { getApiErrorMessage } from '../../api/client';

export function ForgotPasswordPage() {
  const [devToken, setDevToken] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ email: string }>();

  const onSubmit = async ({ email }: { email: string }) => {
    setIsSubmitting(true);
    try {
      const { data } = await authApi.forgotPassword(email);
      setSubmittedEmail(email);
      setDevToken(data.devResetToken ?? null);
      toast.success(data.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 mb-4">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Forgot your password?</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your registered email to receive a password reset token.
        </p>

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

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Requesting Token...' : 'Send Reset Instructions'}
          </button>
        </form>

        {devToken && (
          <div className="mt-5 rounded-lg bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
            <p className="font-semibold mb-1">Development Reset Token (SMTP disabled):</p>
            <code className="block break-all bg-white p-2 rounded border border-amber-200 select-all">
              {devToken}
            </code>
            <Link
              to={`/reset-password?email=${encodeURIComponent(submittedEmail)}&token=${encodeURIComponent(devToken)}`}
              className="mt-2 inline-block font-semibold text-indigo-700 underline"
            >
              Proceed to Reset Password →
            </Link>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
