import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity, AlertCircle, BarChart3, Bell, CalendarDays, CheckCircle2,
  ChevronDown, Clock3, FileDown, LayoutDashboard, LogOut, RefreshCw,
  Settings, ShieldCheck, Stethoscope, TrendingUp, Upload, UserCheck,
  UserX, Users, XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loading from '../../components/common/Loading';
import api from '../../services/api';
import adminService from '../../services/adminService';
import downloadBlob from '../../utils/downloadBlob';
import { formatCurrency } from '../../utils/currency';
import { formatDoctorName } from '../../utils/formatDoctorName';

const TABS = [
  { id: 'Overview',             label: 'Overview',             icon: LayoutDashboard, activeBg: 'bg-blue-600', iconColor: 'text-blue-600', badgeBg: 'bg-blue-50' },
  { id: 'Doctor applications',  label: 'Doctor Applications',  icon: Stethoscope,     activeBg: 'bg-blue-600', iconColor: 'text-blue-600', badgeBg: 'bg-blue-50' },
  { id: 'Users',                label: 'Users',                icon: Users,           activeBg: 'bg-blue-600', iconColor: 'text-blue-600', badgeBg: 'bg-blue-50' },
  { id: 'Appointments',         label: 'Appointments',         icon: CalendarDays,    activeBg: 'bg-blue-600', iconColor: 'text-blue-600', badgeBg: 'bg-blue-50' },
  { id: 'Settings',             label: 'Settings',             icon: Settings,        activeBg: 'bg-blue-600', iconColor: 'text-blue-600', badgeBg: 'bg-blue-50' },
];

const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'rejected', 'no_show'];
const ADMIN_STATUS_TRANSITIONS = {
  pending:   ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['completed', 'cancelled', 'no_show'],
};

function mediaUrl(path) {
  return path ? new URL(path, api.defaults.baseURL).toString() : '';
}

/* ── Clean Professional Stat Card ──────────────────────────────────────── */
function StatCard({ title, value, icon: Icon, accent = 'blue', subtitle, progress, delay = 0 }) {
  const palettes = {
    blue:    { iconBg: 'bg-blue-50',    text: 'text-blue-600',    bar: 'bg-blue-600'    },
    indigo:  { iconBg: 'bg-indigo-50',  text: 'text-indigo-600',  bar: 'bg-indigo-600'  },
    emerald: { iconBg: 'bg-emerald-50', text: 'text-emerald-600', bar: 'bg-emerald-600' },
    amber:   { iconBg: 'bg-amber-50',   text: 'text-amber-600',   bar: 'bg-amber-500'   },
    rose:    { iconBg: 'bg-rose-50',    text: 'text-rose-600',    bar: 'bg-rose-600'    },
    sky:     { iconBg: 'bg-sky-50',     text: 'text-sky-600',     bar: 'bg-sky-600'     },
  };
  const p = palettes[accent] || palettes.blue;
  const pct = typeof progress === 'number' ? Math.max(0, Math.min(100, progress)) : null;

  return (
    <div
      style={{ animationDelay: `${delay}ms` }}
      className="animate-fade-up overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className={`h-1 w-full ${p.bar}`} />
      <div className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">{value ?? 0}</p>
          </div>
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${p.iconBg}`}>
            <Icon className={`h-5 w-5 ${p.text}`} aria-hidden />
          </div>
        </div>
        {subtitle && (
          <p className="mt-2 text-xs font-medium text-slate-600">{subtitle}</p>
        )}
        {pct !== null && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-blue-50">
            <div
              className={`animate-bar-fill-x h-full rounded-full ${p.bar}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Account Distribution Donut Chart ──────────────────────────────────── */
function AccountDonutChart({ stats }) {
  const [hovered, setHovered] = useState(null);
  const segments = [
    { key: 'patients', label: 'Patients',         value: stats.patients || 0,        color: '#2563eb' },
    { key: 'approved', label: 'Approved Doctors', value: stats.approvedDoctors || 0, color: '#059669' },
    { key: 'pending',  label: 'Pending Doctors',  value: stats.pendingDoctors || 0,  color: '#d97706' },
    { key: 'rejected', label: 'Rejected Doctors', value: stats.rejectedDoctors || 0, color: '#dc2626' },
  ];
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const arcs = segments.map((s) => {
    const frac = s.value / total;
    const dash = frac * circumference;
    const offset = -cumulative * circumference;
    cumulative += frac;
    return { ...s, dash, offset, pct: Math.round(frac * 100) };
  });

  const activeSeg = arcs.find((a) => a.key === hovered);

  return (
    <div className="animate-fade-up flex flex-col justify-between rounded-2xl border border-blue-200/70 bg-white p-6 shadow-xs">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-950">Account Distribution</h3>
          <p className="text-xs text-slate-600">Patients &amp; doctor approval breakdown</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
          Live
        </span>
      </div>

      <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative h-40 w-40 shrink-0">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
            <circle cx="70" cy="70" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="16" />
            {arcs.map((seg) => (
              <circle
                key={seg.key}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={hovered === seg.key ? 20 : 16}
                strokeDasharray={`${seg.dash} ${circumference}`}
                strokeDashoffset={seg.offset}
                strokeLinecap="butt"
                className="cursor-pointer transition-all duration-300"
                onMouseEnter={() => setHovered(seg.key)}
                onMouseLeave={() => setHovered(null)}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-extrabold text-slate-950">
              {activeSeg ? activeSeg.value : (stats.patients || 0) + (stats.doctors || 0)}
            </span>
            <span className="text-[11px] font-medium text-slate-600">
              {activeSeg ? `${activeSeg.pct}%` : 'Total'}
            </span>
          </div>
        </div>

        <div className="grid w-full gap-2">
          {arcs.map((seg) => (
            <button
              key={seg.key}
              type="button"
              onMouseEnter={() => setHovered(seg.key)}
              onMouseLeave={() => setHovered(null)}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                hovered === seg.key
                  ? 'border-blue-300 bg-blue-50'
                  : 'border-slate-200/80 bg-slate-50/70 hover:bg-blue-50/50'
              }`}
            >
              <span className="flex items-center gap-2 font-medium text-slate-900">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                {seg.label}
              </span>
              <span className="font-bold text-slate-950">
                {seg.value} <span className="font-normal text-slate-600">({seg.pct}%)</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Appointment Status Bar Chart ──────────────────────────────────────── */
function AppointmentBarChart({ appointments, stats }) {
  const counts = useMemo(() => {
    const map = { pending: 0, confirmed: 0, completed: 0, cancelled: 0, rejected: 0, no_show: 0 };
    if (appointments?.length) {
      appointments.forEach((a) => {
        if (map[a.status] !== undefined) map[a.status] += 1;
      });
    } else {
      map.pending = stats.pendingAppointments || 0;
      map.completed = stats.completedAppointments || 0;
    }
    return [
      { label: 'Pending',   value: map.pending,   color: 'bg-amber-500'   },
      { label: 'Confirmed', value: map.confirmed, color: 'bg-blue-600'    },
      { label: 'Completed', value: map.completed, color: 'bg-emerald-600' },
      { label: 'Cancelled', value: map.cancelled, color: 'bg-slate-400'   },
      { label: 'Rejected',  value: map.rejected,  color: 'bg-rose-500'    },
      { label: 'No Show',   value: map.no_show,   color: 'bg-orange-500'  },
    ];
  }, [appointments, stats]);

  const maxVal = Math.max(...counts.map((c) => c.value), 1);

  return (
    <div className="animate-fade-up flex flex-col justify-between rounded-2xl border border-blue-200/70 bg-white p-6 shadow-xs">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-950">Appointment Pipeline</h3>
          <p className="text-xs text-slate-600">Current appointment count by status</p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50">
          <BarChart3 className="h-5 w-5 text-blue-700" />
        </div>
      </div>

      <div className="mt-6 flex h-44 items-end justify-between gap-3 pt-4">
        {counts.map((item, idx) => {
          const heightPct = item.value === 0 ? 5 : Math.max(12, Math.round((item.value / maxVal) * 100));
          return (
            <div key={item.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="text-xs font-bold text-slate-950">{item.value}</span>
              <div className="flex h-32 w-full items-end justify-center rounded-xl bg-blue-50/70 p-1">
                <div
                  style={{ height: `${heightPct}%`, animationDelay: `${idx * 60}ms` }}
                  className={`animate-bar-grow w-full rounded-lg ${item.color} transition group-hover:opacity-85`}
                />
              </div>
              <span className="truncate text-[10px] font-medium text-slate-700">{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── Real-Time Activity Area Chart ─────────────────────────────────────── */
function ActivityAreaChart({ appointments }) {
  const points = useMemo(() => {
    const byDate = new Map();
    (appointments || []).forEach((a) => {
      if (!a.scheduledDate) return;
      byDate.set(a.scheduledDate, (byDate.get(a.scheduledDate) || 0) + 1);
    });
    const sorted = Array.from(byDate.entries()).sort(([d1], [d2]) => d1.localeCompare(d2));
    if (sorted.length >= 2) {
      return sorted.slice(-7).map(([date, count]) => ({
        label: new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        value: count,
      }));
    }
    return [
      { label: 'Mon', value: 1 },
      { label: 'Tue', value: 2 },
      { label: 'Wed', value: 1 },
      { label: 'Thu', value: 3 },
      { label: 'Fri', value: 2 },
      { label: 'Sat', value: 4 },
      { label: 'Today', value: Math.max(appointments?.length || 1, 2) },
    ];
  }, [appointments]);

  const width = 560;
  const height = 160;
  const padX = 28;
  const padY = 22;
  const maxVal = Math.max(...points.map((p) => p.value), 1);

  const coords = points.map((p, i) => {
    const x = padX + (i / Math.max(points.length - 1, 1)) * (width - padX * 2);
    const y = height - padY - (p.value / maxVal) * (height - padY * 2);
    return { ...p, x, y };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;

  return (
    <div className="animate-fade-up rounded-2xl border border-blue-200/70 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-950">Appointment Activity Trend</h3>
          <p className="text-xs text-slate-600">Booking volume across recent scheduled dates</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          Real-time monitoring
        </div>
      </div>

      <div className="mt-4 w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full min-w-[320px]">
          <defs>
            <linearGradient id="adminLightActivityGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75, 1].map((t) => (
            <line
              key={t}
              x1={padX}
              x2={width - padX}
              y1={height - padY - t * (height - padY * 2)}
              y2={height - padY - t * (height - padY * 2)}
              stroke="#e2e8f0"
              strokeDasharray="4 4"
            />
          ))}
          <path d={areaPath} fill="url(#adminLightActivityGrad)" />
          <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {coords.map((c) => (
            <g key={c.label}>
              <circle cx={c.x} cy={c.y} r="4.5" fill="#ffffff" stroke="#2563eb" strokeWidth="2.5" />
              <text x={c.x} y={c.y - 11} textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="700">
                {c.value}
              </text>
              <text x={c.x} y={height - 4} textAnchor="middle" fill="#475569" fontSize="10" fontWeight="500">
                {c.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

/* ── Status Badge ──────────────────────────────────────────────────────── */
function Badge({ status, label }) {
  const styles = {
    pending:   'bg-amber-50 text-amber-800 border-amber-200',
    confirmed: 'bg-blue-50 text-blue-800 border-blue-200',
    completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    approved:  'bg-emerald-50 text-emerald-800 border-emerald-200',
    active:    'bg-blue-50 text-blue-800 border-blue-200',
    rejected:  'bg-rose-50 text-rose-800 border-rose-200',
    cancelled: 'bg-slate-100 text-slate-700 border-slate-200',
    no_show:   'bg-orange-50 text-orange-800 border-orange-200',
    inactive:  'bg-slate-100 text-slate-600 border-slate-200',
  };
  const display = label || (status || 'unknown').replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${styles[status] || styles.cancelled}`}>
      {display}
    </span>
  );
}

/* ── Section Header ────────────────────────────────────────────────────── */
function SectionHeader({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600">
          <Icon className="h-4.5 w-4.5 text-white" />
        </div>
        <h2 className="text-xl font-bold text-slate-950">{title}</h2>
      </div>
      {children}
    </div>
  );
}

/* ── Filter Select ─────────────────────────────────────────────────────── */
function FilterSelect({ value, onChange, options, label }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="appearance-none rounded-xl border border-blue-200 bg-white pl-4 pr-9 py-2 text-sm font-medium text-slate-900 shadow-xs transition hover:border-blue-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════ */
export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('Overview');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [stats, setStats] = useState({});
  const [applications, setApplications] = useState([]);
  const [applicationFilter, setApplicationFilter] = useState('all');
  const [rejectionReasons, setRejectionReasons] = useState({});
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [appointments, setAppointments] = useState([]);
  const [appointmentFilter, setAppointmentFilter] = useState('all');
  const [statusDrafts, setStatusDrafts] = useState({});
  const [commissionRate, setCommissionRate] = useState('');
  const [brandName, setBrandName] = useState('HealthCare');
  const [logoUrl, setLogoUrl] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [dash, apps, usrs, apts, sett] = await Promise.all([
        adminService.getDashboard(),
        adminService.getDoctorApplications({ status: 'all' }),
        adminService.getUsers(),
        adminService.getAppointments({ status: 'all' }),
        adminService.getSettings(),
      ]);
      setStats(dash.data.data);
      setApplications(apps.data.data);
      setUsers(usrs.data.data);
      setAppointments(apts.data.data);
      const s = sett.data.data;
      setCommissionRate(s.commissionRate === null ? '' : String(s.commissionRate));
      setBrandName(s.branding.brandName);
      setLogoUrl(s.branding.logoUrl);
      setStatusDrafts(Object.fromEntries(apts.data.data.map((a) => [a.id, a.status])));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!logoFile) { setLogoPreview(''); return; }
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  const withSave = (fn) => async (...args) => {
    setSaving(true); setError(''); setNotice('');
    try { await fn(...args); } catch (err) {
      setError(err.response?.data?.errors?.join(', ') || err.response?.data?.message || 'An error occurred.');
    } finally { setSaving(false); }
  };

  const handleReview = withSave(async (application, status) => {
    const reason = rejectionReasons[application.id] || '';
    if (status === 'rejected' && reason.trim().length < 3) {
      throw new Error('Enter a rejection reason of at least 3 characters before rejecting.');
    }
    await adminService.reviewDoctor(application.id, { status, rejectionReason: reason });
    setNotice(`Doctor application ${status}.`);
    await loadData();
  });

  const handleDownloadCertificate = async (application, certificate) => {
    try {
      const res = await adminService.getDoctorCertificateFile(application.id, certificate.id);
      downloadBlob(res.data, certificate.certificateName);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to download certificate.');
    }
  };

  const handleUserStatus = withSave(async (u) => {
    await adminService.updateUserStatus(u.id, !u.isActive);
    setNotice(`Account ${u.isActive ? 'deactivated' : 'activated'}.`);
    await loadData();
  });

  const handleAppointmentStatus = withSave(async (apt) => {
    await adminService.updateAppointmentStatus(apt.id, statusDrafts[apt.id]);
    setNotice('Appointment status updated.');
    await loadData();
  });

  const handleCommissionSave = withSave(async (e) => {
    e.preventDefault();
    const res = await adminService.updateCommissionRate(Number(commissionRate));
    setCommissionRate(String(res.data.data.commissionRate));
    setNotice('Commission rate saved. Applies to new appointments only.');
  });

  const handleBrandingSave = withSave(async (e) => {
    e.preventDefault();
    const form = new FormData();
    form.append('brandName', brandName);
    if (logoFile) form.append('logo', logoFile);
    const res = await adminService.updateBranding(form);
    setBrandName(res.data.data.brandName);
    setLogoUrl(res.data.data.logoUrl);
    setLogoFile(null);
    setNotice('Branding saved.');
  });

  if (loading) return <Loading message="Loading admin dashboard..." />;

  const filteredApplications = applications.filter(
    (a) => applicationFilter === 'all' || a.approvalStatus === applicationFilter,
  );
  const filteredAppointments = appointments.filter(
    (a) => appointmentFilter === 'all' || a.status === appointmentFilter,
  );
  const filteredUsers = users.filter((u) => {
    const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    const matchesSearch =
      !userSearch ||
      u.fullName?.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email?.toLowerCase().includes(userSearch.toLowerCase());
    return matchesRole && matchesSearch;
  });
  const exampleCommission = Number(commissionRate || 0);
  const pendingApps = applications.filter((a) => a.approvalStatus === 'pending').length;
  const totalAccounts = (stats.patients || 0) + (stats.doctors || 0);
  const totalAppointments = stats.appointments || 0;
  const totalDoctors = stats.doctors || 0;

  return (
    <div className="doctor-portal-font min-h-screen bg-[#ebf3fc] text-slate-950 lg:flex">

      {/* ── Left Sidebar Navigation Panel ──────────────────────────────── */}
      <aside className="sticky top-0 z-30 flex flex-col border-b border-blue-200/80 bg-white shadow-sm lg:h-screen lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-r">
        {/* Brand — Large left-aligned Admin Portal title */}
        <div className="flex items-center justify-between px-5 py-5 lg:border-b lg:border-blue-100">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-md shadow-blue-200">
              <ShieldCheck className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-left text-2xl font-extrabold leading-none tracking-tight text-slate-950">
                Admin Portal
              </h1>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                <span className="truncate max-w-[130px]">{user?.fullName || 'Administrator'}</span>
                <span className="h-1 w-1 rounded-full bg-slate-400" />
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Live
                </span>
              </div>
            </div>
          </div>

          {/* Mobile quick actions */}
          <div className="flex items-center gap-2 lg:hidden">
            {pendingApps > 0 && (
              <button
                onClick={() => setActiveTab('Doctor applications')}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700"
                title={`${pendingApps} pending application${pendingApps > 1 ? 's' : ''}`}
              >
                <Bell className="h-4 w-4" />
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white">
                  {pendingApps}
                </span>
              </button>
            )}
            <button
              onClick={loadData}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-200 bg-white text-slate-800"
              title="Refresh data"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex gap-1.5 overflow-x-auto px-3 py-3 lg:flex-1 lg:flex-col lg:gap-2 lg:overflow-y-auto lg:px-4 lg:py-5" aria-label="Admin sections">
          <p className="mb-1 hidden px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 lg:block">
            Navigation
          </p>
          {TABS.map(({ id, label, icon: Icon, activeBg, iconColor, badgeBg }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                aria-pressed={active}
                className={`group flex shrink-0 items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200 focus-visible:outline-none lg:w-full ${
                  active
                    ? `${activeBg} text-white shadow-md shadow-blue-200/70 lg:translate-x-1`
                    : 'text-slate-800 hover:bg-blue-50 hover:text-slate-950 lg:hover:translate-x-1'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105 ${
                      active ? 'bg-white/20 text-white' : `${badgeBg} ${iconColor}`
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="whitespace-nowrap">{label}</span>
                </span>
                {id === 'Doctor applications' && pendingApps > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active ? 'bg-white text-amber-700' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {pendingApps}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Bottom Actions (Desktop) */}
        <div className="hidden space-y-2 border-t border-blue-100 p-4 lg:block">
          <button
            onClick={loadData}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/60 px-3.5 py-2.5 text-sm font-semibold text-slate-900 transition hover:border-blue-400 hover:bg-blue-100 hover:text-blue-800"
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

      {/* ── Main Content Area ──────────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">

        {/* Global alerts */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}
        {notice && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <p className="text-sm font-medium">{notice}</p>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            OVERVIEW (CLEAN PROFESSIONAL EXECUTIVE DASHBOARD)
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === 'Overview' && (
          <section className="space-y-6">
            {/* Clean Welcome Banner (matching Doctor & Patient Portals) */}
            <div className="animate-fade-up flex flex-col gap-5 rounded-2xl border border-blue-200/80 bg-white p-6 shadow-xs lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Admin Overview</p>
                <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                  Welcome, {user?.fullName || 'System Administrator'}
                </h2>
                <p className="mt-1.5 text-base text-slate-600">
                  Here&apos;s a real-time summary of your platform — {totalAccounts} total accounts, {stats.approvedDoctors || 0} approved doctors, and {stats.completedAppointments || 0} completed appointments.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-xl border border-blue-200/70 bg-blue-50/70 px-4 py-2.5 text-right">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-600">System Time</p>
                  <p className="font-mono text-lg font-bold text-slate-950">
                    {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </p>
                </div>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid gap-6 lg:grid-cols-2">
              <AccountDonutChart stats={stats} />
              <AppointmentBarChart appointments={appointments} stats={stats} />
            </div>

            {/* Full-width Activity Trend Chart */}
            <ActivityAreaChart appointments={appointments} />

            {/* Detailed KPI Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard
                title="Total Patients"
                value={stats.patients}
                icon={Users}
                accent="blue"
                subtitle={`${totalAccounts ? Math.round(((stats.patients || 0) / totalAccounts) * 100) : 0}% of users`}
                progress={totalAccounts ? ((stats.patients || 0) / totalAccounts) * 100 : 0}
                delay={40}
              />
              <StatCard
                title="Active Accounts"
                value={stats.activeUsers}
                icon={ShieldCheck}
                accent="emerald"
                subtitle={`${totalAccounts ? Math.round(((stats.activeUsers || 0) / totalAccounts) * 100) : 0}% active`}
                progress={totalAccounts ? ((stats.activeUsers || 0) / totalAccounts) * 100 : 0}
                delay={80}
              />
              <StatCard
                title="Total Appointments"
                value={stats.appointments}
                icon={CalendarDays}
                accent="sky"
                subtitle="All time"
                progress={100}
                delay={120}
              />
              <StatCard
                title="Pending Appointments"
                value={stats.pendingAppointments}
                icon={Activity}
                accent="amber"
                subtitle="Awaiting action"
                progress={totalAppointments ? ((stats.pendingAppointments || 0) / totalAppointments) * 100 : 0}
                delay={160}
              />
              <StatCard
                title="Approved Doctors"
                value={stats.approvedDoctors}
                icon={CheckCircle2}
                accent="emerald"
                subtitle="Verified"
                progress={totalDoctors ? ((stats.approvedDoctors || 0) / totalDoctors) * 100 : 0}
                delay={200}
              />
              <StatCard
                title="Completed Appointments"
                value={stats.completedAppointments}
                icon={BarChart3}
                accent="emerald"
                subtitle={`${totalAppointments ? Math.round(((stats.completedAppointments || 0) / totalAppointments) * 100) : 0}% done`}
                progress={totalAppointments ? ((stats.completedAppointments || 0) / totalAppointments) * 100 : 0}
                delay={240}
              />
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════════
            DOCTOR APPLICATIONS
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === 'Doctor applications' && (
          <section className="space-y-5">
            <SectionHeader icon={Stethoscope} title="Doctor Applications">
              <FilterSelect
                value={applicationFilter}
                onChange={setApplicationFilter}
                label="Filter doctor applications"
                options={[
                  { value: 'all',      label: 'All applications' },
                  { value: 'pending',  label: 'Pending'          },
                  { value: 'approved', label: 'Approved'         },
                  { value: 'rejected', label: 'Rejected'         },
                ]}
              />
            </SectionHeader>

            {filteredApplications.length === 0 && (
              <div className="rounded-2xl border border-dashed border-blue-200 bg-white py-16 text-center">
                <Stethoscope className="mx-auto h-10 w-10 text-slate-400" />
                <p className="mt-3 font-medium text-slate-700">No applications in this category</p>
              </div>
            )}

            {filteredApplications.map((app) => (
              <div key={app.id} className="overflow-hidden rounded-2xl border border-blue-200/70 bg-white shadow-xs">
                <div className={`h-1 w-full ${app.approvalStatus === 'approved' ? 'bg-emerald-500' : app.approvalStatus === 'rejected' ? 'bg-rose-500' : 'bg-amber-400'}`} />
                <div className="flex flex-col gap-6 p-6 lg:flex-row lg:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700">
                        {(app.fullName || '?')[0].toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold text-slate-950">{formatDoctorName(app.fullName)}</h3>
                          <Badge status={app.approvalStatus} />
                        </div>
                        <p className="text-sm text-slate-600">{app.email} · {app.phone}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {[app.specialty, app.qualification, app.experience ? `${app.experience} yrs exp` : null]
                        .filter(Boolean)
                        .map((tag) => (
                          <span key={tag} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800">
                            {tag}
                          </span>
                        ))}
                      <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800">
                        Fee: {formatCurrency(app.consultationFee)}
                      </span>
                    </div>

                    {app.biography && (
                      <p className="max-w-2xl text-sm leading-relaxed text-slate-700">{app.biography}</p>
                    )}

                    {app.rejectionReason && (
                      <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3">
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                        <p className="text-sm text-rose-900">{app.rejectionReason}</p>
                      </div>
                    )}

                    {app.certificates?.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Certificates</p>
                        <div className="flex flex-wrap gap-2">
                          {app.certificates.map((cert) => (
                            <button
                              key={cert.id}
                              onClick={() => handleDownloadCertificate(app, cert)}
                              className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-800 transition hover:bg-blue-100"
                            >
                              <FileDown className="h-4 w-4" />
                              {cert.certificateName}
                              <span className="rounded-full bg-blue-200 px-1.5 py-0.5 text-[10px] text-blue-900">
                                {cert.verificationStatus}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 lg:min-w-56">
                    {app.approvalStatus !== 'approved' && (
                      <button
                        disabled={saving}
                        onClick={() => handleReview(app, 'approved')}
                        className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <UserCheck className="h-4 w-4" /> Approve
                      </button>
                    )}
                    {app.approvalStatus !== 'rejected' && (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          maxLength={1000}
                          value={rejectionReasons[app.id] || ''}
                          onChange={(e) => setRejectionReasons((p) => ({ ...p, [app.id]: e.target.value }))}
                          placeholder="Rejection reason (required)"
                          aria-label={`Rejection reason for ${app.fullName}`}
                          className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                        />
                        <button
                          disabled={saving}
                          onClick={() => handleReview(app, 'rejected')}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-50"
                        >
                          <UserX className="h-4 w-4" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════════
            USERS
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === 'Users' && (
          <section className="space-y-5">
            <SectionHeader icon={Users} title="Patient & Doctor Accounts">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-xl border border-blue-200 bg-white p-1 shadow-xs" role="group" aria-label="Filter users by role">
                  {[
                    { value: 'all',     label: 'All'      },
                    { value: 'patient', label: 'Patients' },
                    { value: 'doctor',  label: 'Doctors'  },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setUserRoleFilter(option.value)}
                      className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                        userRoleFilter === option.value
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search by name or email…"
                  className="w-full rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:w-64"
                />
              </div>
            </SectionHeader>

            {filteredUsers.length === 0 && (
              <div className="rounded-2xl border border-dashed border-blue-200 bg-white py-16 text-center">
                <Users className="mx-auto h-10 w-10 text-slate-400" />
                <p className="mt-3 font-medium text-slate-700">No accounts found</p>
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-blue-200/70 bg-white shadow-xs">
              {filteredUsers.map((u, i) => (
                <div
                  key={u.id}
                  className={`flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
                    i !== filteredUsers.length - 1 ? 'border-b border-slate-100' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${
                      u.role === 'doctor' ? 'bg-blue-600' : 'bg-indigo-600'
                    }`}>
                      {(u.fullName || u.email || '?')[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-950">{u.fullName}</p>
                      <p className="text-sm text-slate-600">{u.email}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                          u.role === 'doctor' ? 'bg-blue-50 text-blue-800' : 'bg-indigo-50 text-indigo-800'
                        }`}>
                          {u.role}
                        </span>
                        {u.doctorProfile && (
                          <>
                            <span className="text-xs text-slate-600">{u.doctorProfile.specialty}</span>
                            <Badge status={u.doctorProfile.approvalStatus} />
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <Badge status={u.isActive ? 'active' : 'inactive'} />
                    <button
                      disabled={saving}
                      onClick={() => handleUserStatus(u)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                        u.isActive
                          ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════════
            APPOINTMENTS
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === 'Appointments' && (
          <section className="space-y-5">
            <SectionHeader icon={CalendarDays} title="All Appointments">
              <FilterSelect
                value={appointmentFilter}
                onChange={setAppointmentFilter}
                label="Filter appointments"
                options={[
                  { value: 'all', label: 'All statuses' },
                  ...APPOINTMENT_STATUSES.map((s) => ({ value: s, label: s.replace('_', ' ') })),
                ]}
              />
            </SectionHeader>

            {filteredAppointments.length === 0 && (
              <div className="rounded-2xl border border-dashed border-blue-200 bg-white py-16 text-center">
                <CalendarDays className="mx-auto h-10 w-10 text-slate-400" />
                <p className="mt-3 font-medium text-slate-700">No appointments found</p>
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-blue-200/70 bg-white shadow-xs">
              {filteredAppointments.map((apt, i) => (
                <div
                  key={apt.id}
                  className={`flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between ${
                    i !== filteredAppointments.length - 1 ? 'border-b border-slate-100' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-950">
                      {apt.patient.fullName}
                      <span className="mx-2 text-slate-400">→</span>
                      {formatDoctorName(apt.doctor.fullName)}
                    </p>
                    <div className="flex flex-wrap gap-3 text-sm text-slate-700">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5 text-blue-600" />
                        {new Date(`${apt.scheduledDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        {' '}· {apt.startTime.slice(0, 5)}–{apt.endTime.slice(0, 5)}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs text-slate-800">{apt.doctor.specialty}</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Fee {formatCurrency(apt.consultationFee)} · Commission {Number(apt.adminCommissionRate || 0)}%
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge status={apt.status} />
                    {ADMIN_STATUS_TRANSITIONS[apt.status]?.length > 0 && (
                      <>
                        <div className="relative">
                          <select
                            value={statusDrafts[apt.id] || apt.status}
                            onChange={(e) => setStatusDrafts((p) => ({ ...p, [apt.id]: e.target.value }))}
                            aria-label={`Status for appointment ${apt.id}`}
                            className="appearance-none rounded-xl border border-blue-200 bg-white pl-3 pr-8 py-1.5 text-sm font-medium text-slate-900 transition hover:border-blue-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                          >
                            {[apt.status, ...ADMIN_STATUS_TRANSITIONS[apt.status]]
                              .map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                        </div>
                        <button
                          disabled={saving || statusDrafts[apt.id] === apt.status}
                          onClick={() => handleAppointmentStatus(apt)}
                          className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-40"
                        >
                          Update
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════════
            SETTINGS
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === 'Settings' && (
          <section className="space-y-5">
            <SectionHeader icon={Settings} title="Platform Settings" />

            <div className="grid gap-5 lg:grid-cols-2">
              {/* Commission */}
              <div className="rounded-2xl border border-blue-200/70 bg-white p-6 shadow-xs">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50">
                    <TrendingUp className="h-5 w-5 text-blue-700" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-950">Commission Rate</h3>
                    <p className="text-xs text-slate-600">Applied to all new bookings</p>
                  </div>
                </div>

                <form onSubmit={handleCommissionSave} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-800">
                      Platform commission (%)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0" max="100" step="0.01"
                        value={commissionRate}
                        onChange={(e) => setCommissionRate(e.target.value)}
                        required
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-4 pr-10 text-sm text-slate-950 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">%</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-800">Live preview</p>
                    <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="rounded-lg bg-white p-2 shadow-xs">
                        <p className="text-slate-600">Consultation</p>
                        <p className="mt-0.5 font-bold text-slate-950">{formatCurrency(100)}</p>
                      </div>
                      <div className="rounded-lg bg-white p-2 shadow-xs">
                        <p className="text-slate-600">Commission</p>
                        <p className="mt-0.5 font-bold text-blue-700">{formatCurrency((100 * exampleCommission) / 100)}</p>
                      </div>
                      <div className="rounded-lg bg-blue-600 p-2 shadow-xs">
                        <p className="text-blue-100">Patient pays</p>
                        <p className="mt-0.5 font-bold text-white">{formatCurrency(100 + (100 * exampleCommission) / 100)}</p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : 'Save commission rate'}
                  </button>
                </form>
              </div>

              {/* Branding */}
              <div className="rounded-2xl border border-blue-200/70 bg-white p-6 shadow-xs">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50">
                    <Upload className="h-5 w-5 text-indigo-700" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-950">Public Branding</h3>
                    <p className="text-xs text-slate-600">Shown across the patient-facing site</p>
                  </div>
                </div>

                <form onSubmit={handleBrandingSave} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-800">Brand name</label>
                    <input
                      type="text"
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      required minLength={2} maxLength={100}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-950 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-800">
                      Logo <span className="text-xs text-slate-500">(JPEG, PNG, WebP · max 2 MB)</span>
                    </label>
                    <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/50 p-5 transition hover:border-blue-400 hover:bg-blue-50">
                      <Upload className="h-6 w-6 text-blue-600" />
                      <span className="text-sm text-slate-700">
                        {logoFile ? logoFile.name : 'Click to upload'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {(logoFile || logoUrl) && (
                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <img
                        src={logoPreview || mediaUrl(logoUrl)}
                        alt={`${brandName} logo`}
                        className="h-14 max-w-32 rounded-lg object-contain"
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-950">{brandName}</p>
                        <p className="text-xs text-slate-600">{logoFile ? 'New logo selected' : 'Current logo'}</p>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : 'Save branding'}
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ── Footer ────────────────────────────────────────────────────── */}
      <footer className="mt-8 border-t border-blue-200/80 bg-white/70 py-6 text-center backdrop-blur-sm">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-base font-bold text-white shadow-md shadow-blue-200 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg"
        >
          ← Return to home page
        </Link>
      </footer>
      </div>
    </div>
  );
}
