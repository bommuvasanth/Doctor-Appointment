import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, HeartPulse, AlertCircle, CalendarCheck, Bell, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';

export default function LoginPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (apiError) setApiError('');
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');

    if (!validateForm()) return;

    setLoading(true);

    try {
      const user = await login(formData.email, formData.password);

      // Redirect based on actual role from backend
      if (user.role === 'patient') {
        const returnPath = location.state?.from;
        navigate(returnPath?.startsWith('/doctors/') ? returnPath : '/patient/dashboard');
      } else if (user.role === 'doctor') {
        // Check approval status
        const approvalStatus = user.doctorProfile?.approvalStatus;
        if (approvalStatus === 'approved') {
          navigate('/doctor/dashboard');
        } else if (approvalStatus === 'pending') {
          navigate('/doctor/pending-approval');
        } else if (approvalStatus === 'rejected') {
          navigate('/doctor/rejected');
        } else {
          navigate('/doctor/dashboard');
        }
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/');
      }
    } catch (error) {
      console.error('Login error:', error);
      setApiError(
        error.response?.data?.message ||
        error.message ||
        'Login failed. Please check your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="doctor-portal-font min-h-screen bg-[#ebf3fc] lg:grid lg:grid-cols-2">
      {/* ── Left Brand Welcome Panel (All Screens) ──────────────────────── */}
      <div className="relative flex flex-col justify-between gap-8 overflow-hidden bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 p-6 text-white sm:p-10 lg:p-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-blue-300/20 blur-3xl" />
        <Link to="/" className="relative inline-flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
            <HeartPulse className="h-6 w-6 text-white" />
          </div>
          <span className="text-3xl font-extrabold tracking-tight text-white">HealthCare</span>
        </Link>

        <div className="relative max-w-md space-y-6">
          <p className="inline-block rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-100 ring-1 ring-white/20">
            Doctor Appointment System
          </p>
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight text-white">
            Welcome to HealthCare
          </h2>
          <p className="text-base leading-relaxed text-blue-100">
            A unified platform connecting patients, verified doctors, and administrators for seamless online scheduling, prescriptions, and real-time notifications.
          </p>

          <div className="space-y-3 pt-2">
            {[
              { icon: ShieldCheck, title: 'Role-Based Access', desc: 'Dedicated portals for Patients, Doctors & Admins.' },
              { icon: CalendarCheck, title: 'Real-Time Slot Booking', desc: 'Conflict-free scheduling with transparent fees.' },
              { icon: Bell, title: 'Automated Reminders', desc: 'Alerts 1 day, 1 hour & 15 min before visits.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-sky-200">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{title}</p>
                  <p className="mt-0.5 text-xs text-blue-100/85">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs font-medium text-blue-200/80">
          © {new Date().getFullYear()} HealthCare Appointment System
        </p>
      </div>

      {/* ── Right Sign-In Panel ────────────────────────────────────────── */}
      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:min-h-screen lg:py-12">
        <div className="w-full max-w-[440px]">

          {/* Clean White Sign-In Card */}
          <div className="overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-xl shadow-blue-950/5">
            <div className="h-1.5 w-full bg-blue-600" />
            <div className="p-8 sm:p-9">
              <div className="mb-7">
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
                  Sign in to your account
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  Access your Patient, Doctor, or Admin portal.
                </p>
              </div>

              {/* API Error */}
              {apiError && (
                <div className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <p className="text-sm font-medium text-rose-800">{apiError}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                    Email address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className={`h-11 w-full rounded-xl border bg-white px-4 text-sm text-slate-950 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${errors.email
                      ? 'border-rose-500 focus:ring-rose-500/20'
                      : 'border-blue-200 focus:border-blue-600 focus:ring-blue-600/15'
                      }`}
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.email}</p>
                  )}
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="block text-sm font-semibold text-slate-800">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(formData.email || '');
                        setForgotSent(false);
                        setShowForgotModal(true);
                      }}
                      className="text-xs font-semibold text-blue-700 transition hover:text-blue-800 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className={`h-11 w-full rounded-xl border bg-white px-4 pr-11 text-sm text-slate-950 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${errors.password
                        ? 'border-rose-500 focus:ring-rose-500/20'
                        : 'border-blue-200 focus:border-blue-600 focus:ring-blue-600/15'
                        }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-blue-700"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4.5 w-4.5" />
                      ) : (
                        <Eye className="h-4.5 w-4.5" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.password}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 flex h-11 w-full items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white shadow-sm shadow-blue-200 transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-60"
                >
                  {loading ? 'Signing in...' : 'Sign in'}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-600">
                New to HealthCare?{' '}
                <Link to="/register" className="font-semibold text-blue-700 hover:text-blue-800 hover:underline">
                  Create an account
                </Link>
              </p>
            </div>
          </div>

          {/* Highlighted Back Link */}
          <div className="mt-6 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-base font-bold text-white shadow-md shadow-blue-200 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg"
            >
              ← Return to home page
            </Link>
          </div>
        </div>
      </div>

      {/* ── Forgot Password Modal ──────────────────────────────────────── */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-blue-200 bg-white p-6 shadow-2xl">
            <h2 className="text-xl font-extrabold text-slate-950">Reset your password</h2>
            <p className="mt-1 text-sm text-slate-600">
              {forgotSent
                ? 'If an account matches that email, please contact your system administrator to complete the password reset.'
                : 'Enter your registered email address to request a password reset.'}
            </p>
            {!forgotSent ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!forgotEmail.trim()) return;
                  setForgotSent(true);
                }}
                className="mt-5 space-y-4"
              >
                <Input
                  label="Registered Email"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
                <div className="flex items-center justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setShowForgotModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" className="bg-blue-600 text-white hover:bg-blue-700">
                    Request Reset
                  </Button>
                </div>
              </form>
            ) : (
              <div className="mt-5 flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setShowForgotModal(false)}
                  className="bg-blue-600 text-white hover:bg-blue-700"
                >
                  Back to Login
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
