import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle, Bell, Calendar, CheckCircle2, FileText,
  HeartPulse, LayoutDashboard, LogOut, RefreshCw, Search, ShieldCheck, UserRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Loading from '../../components/common/Loading';
import StatusBadge from '../../components/common/StatusBadge';
import patientService from '../../services/patientService';
import { formatCurrency } from '../../utils/currency';
import { formatDoctorName } from '../../utils/formatDoctorName';

const TABS = [
  { id: 'dashboard',     label: 'Dashboard',     icon: LayoutDashboard },
  { id: 'appointments',  label: 'Appointments',  icon: Calendar        },
  { id: 'prescriptions', label: 'Prescriptions', icon: FileText        },
  { id: 'notifications', label: 'Notifications', icon: Bell            },
  { id: 'profile',       label: 'My Profile',    icon: UserRound       },
];

export default function PatientDashboard() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [profile, setProfile] = useState({ fullName: '', email: '', phone: '' });
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [rescheduleSuggestion, setRescheduleSuggestion] = useState(null);
  const [rescheduleLoadingId, setRescheduleLoadingId] = useState(null);
  const [rescheduleSaving, setRescheduleSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const [profileResponse, appointmentResponse, prescriptionResponse, notificationResponse] = await Promise.all([
        patientService.getProfile(),
        patientService.getAppointments(),
        patientService.getPrescriptions(),
        patientService.getNotifications(),
      ]);
      setProfile(profileResponse.data.data);
      setAppointments(appointmentResponse.data.data);
      setPrescriptions(prescriptionResponse.data.data);
      setNotifications(notificationResponse.data.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load your patient information.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const updateProfileField = (event) => {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setError('');
    setNotice('');
    try {
      const response = await patientService.updateProfile({
        fullName: profile.fullName,
        phone: profile.phone,
      });
      setProfile((current) => ({ ...current, ...response.data.data }));
      updateUser(response.data.data);
      setNotice('Your profile has been updated.');
    } catch (requestError) {
      setError(requestError.response?.data?.errors?.join(', ') || requestError.response?.data?.message || 'Failed to update your profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancel = async (appointmentId) => {
    setError('');
    setNotice('');
    try {
      await patientService.cancelAppointment(appointmentId);
      setRescheduleSuggestion(null);
      setNotice('Appointment cancelled.');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to cancel this appointment.');
    }
  };

  const handleSuggestReschedule = async (appointmentId, skipPolicy = false) => {
    setError('');
    setNotice('');
    if (!skipPolicy) {
      setRescheduleSuggestion({ appointmentId, slot: null, showPolicy: true });
      return;
    }
    setRescheduleLoadingId(appointmentId);
    try {
      const response = await patientService.getRescheduleSuggestion(appointmentId);
      setRescheduleSuggestion({ appointmentId, slot: response.data.data, showPolicy: false });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to find another appointment time.');
    } finally {
      setRescheduleLoadingId(null);
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleSuggestion?.slot) return;
    setError('');
    setNotice('');
    setRescheduleSaving(true);
    try {
      await patientService.rescheduleAppointment(rescheduleSuggestion.appointmentId, {
        availabilitySlotId: rescheduleSuggestion.slot.id,
        confirmed: true,
      });
      setRescheduleSuggestion(null);
      setNotice('Appointment rescheduled.');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to reschedule this appointment.');
    } finally {
      setRescheduleSaving(false);
    }
  };

  const markNotificationRead = async (id) => {
    try {
      const response = await patientService.markNotificationRead(id);
      setNotifications((current) => current.map((item) => item.id === id ? response.data.data : item));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update this notification.');
    }
  };

  const markAllRead = async () => {
    try {
      await patientService.markAllNotificationsRead();
      setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update notifications.');
    }
  };

  if (loading) return <Loading message="Loading patient dashboard..." />;
  const unreadCount = notifications.filter((notification) => !notification.readAt).length;
  const activeAppointmentsCount = appointments.filter((a) => ['pending', 'confirmed'].includes(a.status)).length;

  return (
    <div className="doctor-portal-font min-h-screen bg-[#ebf3fc] text-slate-950 lg:flex">
      {/* ── Left Sidebar Panel ─────────────────────────────────────────── */}
      <aside className="sticky top-0 z-30 flex flex-col border-b border-blue-200/80 bg-white shadow-sm lg:h-screen lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-r">
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5 lg:border-b lg:border-blue-100">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 shadow-md shadow-blue-200">
              <HeartPulse className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="block text-xl font-extrabold leading-none tracking-tight text-slate-950">HealthCare</span>
              <span className="mt-1 block text-xs font-medium text-blue-700">Patient Portal</span>
            </div>
          </Link>

          <button
            onClick={loadDashboard}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-200 bg-white text-slate-800 lg:hidden"
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links — Single Blue Color on Active & Hover */}
        <nav className="flex gap-1.5 overflow-x-auto px-3 py-3 lg:flex-1 lg:flex-col lg:gap-2 lg:overflow-y-auto lg:px-4 lg:py-5" aria-label="Patient sections">
          <p className="mb-1 hidden px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 lg:block">
            Navigation
          </p>
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                aria-pressed={active}
                className={`group flex shrink-0 items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200 focus-visible:outline-none lg:w-full ${
                  active
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-200/70'
                    : 'text-slate-900 hover:bg-blue-50 hover:text-blue-700'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                      active ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-600 group-hover:bg-blue-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="whitespace-nowrap">{label}</span>
                </span>
                {id === 'notifications' && unreadCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active ? 'bg-white text-blue-700' : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Actions (Desktop) */}
        <div className="hidden space-y-2 border-t border-blue-100 p-4 lg:block">
          <Link
            to="/doctors"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Search className="h-4 w-4" /> Find a Doctor
          </Link>
          <button
            onClick={loadDashboard}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/60 px-3.5 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-blue-100 hover:text-blue-800"
          >
            <RefreshCw className="h-4 w-4" /> Refresh Data
          </button>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-600 hover:text-white"
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </aside>

      {/* ── Main Content ───────────────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (matching Doctor Portal) */}
        <header className="sticky top-0 z-20 hidden border-b border-blue-200/80 bg-white/95 shadow-xs backdrop-blur-md lg:block">
          <div className="flex items-center justify-between px-8 py-4">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">Patient Portal</h1>
            <div className="rounded-full bg-blue-50 px-3.5 py-1.5 text-sm font-semibold text-blue-800">
              {profile.fullName || user?.fullName}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {/* ── Dashboard Tab (KPI Cards Only) ─────────────────────────── */}
          {activeTab === 'dashboard' && (
            <section className="space-y-6">
              <div className="rounded-2xl border border-blue-200/80 bg-white p-6 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Patient Overview</p>
                <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                  Welcome, {profile.fullName || user?.fullName}
                </h2>
                <p className="mt-1.5 text-base text-slate-600">Here&apos;s a quick summary of your healthcare activity.</p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="h-1 w-full bg-blue-600" />
              <div className="flex items-start justify-between p-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Bookings</p>
                  <p className="mt-2 text-3xl font-extrabold text-slate-950">{appointments.length}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Calendar className="h-5 w-5" />
                </div>
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="h-1 w-full bg-amber-500" />
              <div className="flex items-start justify-between p-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Upcoming / Pending</p>
                  <p className="mt-2 text-3xl font-extrabold text-blue-700">{activeAppointmentsCount}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Search className="h-5 w-5" />
                </div>
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="h-1 w-full bg-emerald-600" />
              <div className="flex items-start justify-between p-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Prescriptions</p>
                  <p className="mt-2 text-3xl font-extrabold text-slate-950">{prescriptions.length}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <FileText className="h-5 w-5" />
                </div>
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="h-1 w-full bg-indigo-600" />
              <div className="flex items-start justify-between p-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Unread Alerts</p>
                  <p className="mt-2 text-3xl font-extrabold text-slate-950">{unreadCount}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Bell className="h-5 w-5" />
                </div>
              </div>
            </div>
          </div>
            </section>
          )}

          {error && (
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}
          {notice && (
            <div role="status" className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <p className="text-sm font-medium">{notice}</p>
            </div>
          )}

          {/* ── Appointments Tab ───────────────────────────────────────── */}
          {activeTab === 'appointments' && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2.5 text-2xl font-bold text-slate-950">
                  <Calendar className="h-6 w-6 text-blue-600" /> Appointment History
                </h2>
                <Link to="/doctors" className="lg:hidden">
                  <Button size="sm" className="bg-blue-600 text-white hover:bg-blue-700">Find a Doctor</Button>
                </Link>
              </div>
              {appointments.length === 0 ? (
                <Card className="border border-blue-200/70 bg-white">
                  <p className="py-8 text-center text-slate-700">
                    You have no appointments yet.{' '}
                    <Link className="font-semibold text-blue-700 underline underline-offset-2" to="/doctors">
                      Browse doctors
                    </Link>.
                  </p>
                </Card>
              ) : (
                <div className="space-y-4">
                  {appointments.map((appointment) => (
                    <Card key={appointment.id} className="border border-blue-200/70 bg-white shadow-xs">
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div>
                          <h3 className="text-lg font-bold text-slate-950">{formatDoctorName(appointment.doctor.fullName)}</h3>
                          <p className="text-sm font-semibold text-blue-700">{appointment.doctor.specialty}</p>
                          <p className="mt-2 text-sm text-slate-700">
                            {new Date(`${appointment.scheduledDate}T00:00:00`).toLocaleDateString()} · {appointment.startTime.slice(0, 5)} - {appointment.endTime.slice(0, 5)}
                          </p>
                          {appointment.patientNotes && (
                            <p className="mt-2 text-sm text-slate-600">Notes: {appointment.patientNotes}</p>
                          )}
                          <div className="mt-3 rounded-xl bg-blue-50/70 p-3 text-sm">
                            <p className="text-slate-700">
                              Consultation fee: <strong className="text-slate-950">{formatCurrency(appointment.consultationFee)}</strong>
                            </p>
                            <p className="text-xs text-slate-600">
                              Commission ({Number(appointment.adminCommissionRate || 0)}%): {formatCurrency(appointment.commissionAmount)}
                            </p>
                            <p className="mt-1 font-bold text-slate-950">
                              Total payable: {formatCurrency(appointment.totalFee)}
                            </p>
                          </div>
                          {appointment.prescription && (
                            <button
                              type="button"
                              onClick={() => setActiveTab('prescriptions')}
                              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"
                            >
                              <FileText className="h-4 w-4" /> View prescription
                            </button>
                          )}
                        </div>
                        <div className="flex flex-col items-start gap-3 md:items-end">
                          <StatusBadge status={appointment.status} />
                          {appointment.status === 'pending' && (
                            <p className="text-xs text-slate-600">Awaiting doctor confirmation.</p>
                          )}
                          {appointment.canBeChanged && (
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={rescheduleLoadingId === appointment.id}
                                onClick={() => handleSuggestReschedule(appointment.id)}
                              >
                                {rescheduleLoadingId === appointment.id ? 'Checking...' : 'Reschedule'}
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => handleCancel(appointment.id)}>
                                Cancel
                              </Button>
                            </div>
                          )}
                          {appointment.canAutoReschedule && !appointment.canBeChanged && (
                            <div className="flex flex-col items-end gap-1.5">
                              <p className="max-w-60 rounded-lg bg-amber-50 px-3 py-1.5 text-right text-xs font-medium text-amber-900" role="note">
                                Missed slot? Confirm to auto-move to the next available time.
                              </p>
                              <Button
                                size="sm"
                                className="bg-blue-600 text-white hover:bg-blue-700"
                                disabled={rescheduleLoadingId === appointment.id}
                                onClick={() => handleSuggestReschedule(appointment.id, true)}
                              >
                                {rescheduleLoadingId === appointment.id ? 'Checking...' : 'Move to next available slot'}
                              </Button>
                            </div>
                          )}
                          {['pending', 'confirmed'].includes(appointment.status) &&
                            !appointment.canBeChanged &&
                            !appointment.canAutoReschedule &&
                            new Date(`${appointment.scheduledDate}T${appointment.endTime}`) > new Date() && (
                              <p className="max-w-60 rounded-lg bg-amber-50 px-3 py-2 text-right text-xs font-medium text-amber-900" role="note">
                                Changes are not available within 24 hours of booking.
                              </p>
                            )}
                          {rescheduleSuggestion?.appointmentId === appointment.id && (
                            rescheduleSuggestion.showPolicy ? (
                              <div className="w-full rounded-xl border border-amber-200 bg-amber-50 p-3 text-left md:max-w-72">
                                <p className="text-sm font-semibold text-amber-950">Rescheduling policy</p>
                                <p className="mt-1 text-xs text-amber-900">
                                  Rescheduling and cancellation are available only after 24 hours from booking and must be done at least 24 hours before the appointment time.
                                </p>
                                <div className="mt-3 flex gap-2">
                                  <Button
                                    size="sm"
                                    className="bg-blue-600 text-white hover:bg-blue-700"
                                    disabled={rescheduleLoadingId === appointment.id}
                                    onClick={() => {
                                      setRescheduleSuggestion((s) => ({ ...s, showPolicy: false }));
                                      handleSuggestReschedule(appointment.id, true);
                                    }}
                                  >
                                    {rescheduleLoadingId === appointment.id ? 'Checking...' : 'Find next slot'}
                                  </Button>
                                  <Button variant="outline" size="sm" onClick={() => setRescheduleSuggestion(null)}>
                                    Go back
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="w-full rounded-xl border border-blue-200 bg-blue-50 p-3 text-left md:max-w-72">
                                {rescheduleSuggestion.slot ? (
                                  <>
                                    <p className="text-sm font-semibold text-slate-950">Suggested available time</p>
                                    <p className="mt-1 text-sm text-slate-700">
                                      {new Date(`${rescheduleSuggestion.slot.slotDate}T00:00:00`).toLocaleDateString()}
                                      {' '}· {rescheduleSuggestion.slot.startTime.slice(0, 5)} - {rescheduleSuggestion.slot.endTime.slice(0, 5)}
                                    </p>
                                    <div className="mt-3 flex gap-2">
                                      <Button
                                        size="sm"
                                        className="bg-blue-600 text-white hover:bg-blue-700"
                                        disabled={rescheduleSaving}
                                        onClick={handleConfirmReschedule}
                                      >
                                        {rescheduleSaving ? 'Moving...' : 'Confirm new time'}
                                      </Button>
                                      <Button variant="outline" size="sm" onClick={() => setRescheduleSuggestion(null)}>
                                        Keep current
                                      </Button>
                                    </div>
                                  </>
                                ) : (
                                  <p className="text-sm text-slate-700">No other future slots are available.</p>
                                )}
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ── Prescriptions Tab ──────────────────────────────────────── */}
          {activeTab === 'prescriptions' && (
            <section id="prescriptions" className="space-y-4">
              <h2 className="flex items-center gap-2.5 text-2xl font-bold text-slate-950">
                <FileText className="h-6 w-6 text-blue-600" /> Prescriptions
              </h2>
              {prescriptions.length === 0 ? (
                <Card className="border border-blue-200/70 bg-white">
                  <p className="py-8 text-center text-slate-700">No prescriptions are available yet.</p>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {prescriptions.map((prescription) => (
                    <Card key={prescription.id} className="border border-blue-200/70 bg-white shadow-xs">
                      <h3 className="text-lg font-bold text-slate-950">{formatDoctorName(prescription.appointment.doctor)}</h3>
                      <p className="text-sm text-slate-600">
                        {prescription.appointment.specialty} · {new Date(`${prescription.appointment.scheduledDate}T00:00:00`).toLocaleDateString()}
                      </p>
                      <ul className="mt-4 space-y-2">
                        {prescription.medications.map((medication, index) => (
                          <li key={`${medication.name}-${index}`} className="rounded-xl bg-blue-50/70 p-3 text-sm text-slate-900">
                            <strong>{medication.name}</strong> — {medication.dosage}
                            {medication.frequency && <span> · {medication.frequency}</span>}
                            {medication.duration && <span> · {medication.duration}</span>}
                          </li>
                        ))}
                      </ul>
                      {prescription.instructions && (
                        <p className="mt-3 text-sm text-slate-700">{prescription.instructions}</p>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ── Notifications Tab ──────────────────────────────────────── */}
          {activeTab === 'notifications' && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2.5 text-2xl font-bold text-slate-950">
                  <Bell className="h-6 w-6 text-blue-600" /> Notifications
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                      {unreadCount} unread
                    </span>
                  )}
                </h2>
                {unreadCount > 0 && (
                  <Button variant="outline" size="sm" onClick={markAllRead}>Mark all read</Button>
                )}
              </div>
              {notifications.length === 0 ? (
                <Card className="border border-blue-200/70 bg-white">
                  <p className="py-8 text-center text-slate-700">No notifications yet.</p>
                </Card>
              ) : (
                <div className="space-y-3">
                  {notifications.map((notification) => (
                    <Card
                      key={notification.id}
                      className={`border ${!notification.readAt ? 'border-blue-300 bg-blue-50/60' : 'border-blue-200/70 bg-white'}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="font-bold text-slate-950">{notification.title}</h3>
                          <p className="mt-1 text-sm text-slate-700">{notification.message}</p>
                          <p className="mt-2 text-xs text-slate-500">{new Date(notification.createdAt).toLocaleString()}</p>
                        </div>
                        {!notification.readAt && (
                          <Button variant="outline" size="sm" onClick={() => markNotificationRead(notification.id)}>
                            Mark read
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ── My Profile Tab ─────────────────────────────────────────── */}
          {activeTab === 'profile' && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2.5 text-2xl font-bold text-slate-950">
                  <UserRound className="h-6 w-6 text-blue-600" /> My Profile
                </h2>
              </div>

              {/* Profile Header Card */}
              <div className="flex flex-col gap-5 rounded-2xl border border-blue-200/70 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-extrabold text-white shadow-md shadow-blue-200">
                    {(profile.fullName || user?.fullName || 'P')[0].toUpperCase()}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-extrabold text-slate-950">
                        {profile.fullName || user?.fullName || 'Patient'}
                      </h3>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                        Patient Account
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        Active
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{profile.email}</p>
                    {profile.phone && (
                      <p className="text-xs text-slate-500">Contact: {profile.phone}</p>
                    )}
                  </div>
                </div>
                <Link
                  to="/doctors"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
                >
                  <Search className="h-4 w-4" /> Book New Appointment
                </Link>
              </div>

              <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                {/* Personal Details Form */}
                <Card className="border border-blue-200/70 bg-white p-6 shadow-xs">
                  <h3 className="text-lg font-bold text-slate-950">Personal Information</h3>
                  <p className="mt-1 mb-5 text-sm text-slate-600">
                    Keep your contact details up to date so doctors can reach you regarding appointments and prescriptions.
                  </p>
                  <form onSubmit={handleProfileSave} className="space-y-4">
                    <Input
                      label="Full Name"
                      name="fullName"
                      value={profile.fullName}
                      onChange={updateProfileField}
                      placeholder="Enter your full name"
                      required
                    />
                    <div>
                      <Input
                        label="Email Address"
                        type="email"
                        value={profile.email}
                        disabled
                      />
                      <p className="mt-1 text-xs text-slate-500">
                        Your email is used for login and appointment notifications and cannot be changed here.
                      </p>
                    </div>
                    <Input
                      label="Phone Number"
                      name="phone"
                      type="tel"
                      value={profile.phone || ''}
                      onChange={updateProfileField}
                      placeholder="Enter your contact number"
                      required
                    />
                    <div className="pt-2">
                      <Button
                        type="submit"
                        disabled={savingProfile}
                        className="bg-blue-600 px-6 font-semibold text-white shadow-sm hover:bg-blue-700"
                      >
                        {savingProfile ? 'Saving changes...' : 'Save Changes'}
                      </Button>
                    </div>
                  </form>
                </Card>

                {/* Reminders & Policy Info */}
                <div className="space-y-5">
                  <Card className="border border-blue-200/70 bg-white p-6 shadow-xs">
                    <h3 className="text-base font-bold text-slate-950">Reminders &amp; Booking Policy</h3>
                    <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
                      <li className="flex items-start gap-2">
                        <Bell className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                        <span>Automatic reminders are sent <strong>1 day</strong>, <strong>1 hour</strong>, and <strong>15 minutes</strong> before confirmed visits.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                        <span>Changes are not available within 24 hours of booking.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                        <span>Your account and medical prescriptions are secured with role-based access control.</span>
                      </li>
                    </ul>
                  </Card>
                </div>
              </div>
            </section>
          )}
        </main>

        {/* Footer */}
        <footer className="mt-8 border-t border-blue-200/80 bg-white/70 py-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
          >
            ← Return to home page
          </Link>
        </footer>
      </div>
    </div>
  );
}
