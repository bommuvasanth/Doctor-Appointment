import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, CheckCircle, Users, AlertCircle } from 'lucide-react';
import DoctorLayout from '../../layouts/DoctorLayout';
import Card from '../../components/common/Card';
import Loading from '../../components/common/Loading';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import doctorService from '../../services/doctorService';

export default function DoctorDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const response = await doctorService.getDashboard();
      if (response.data.success) {
        setDashboard(response.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loading message="Loading dashboard..." />;

  const stats = [
    {
      icon: Calendar,
      label: 'Total Appointments',
      value: dashboard?.totalAppointments || 0,
      bar: 'bg-blue-600',
      iconBg: 'bg-blue-50 text-blue-600',
    },
    {
      icon: Clock,
      label: 'Upcoming',
      value: dashboard?.upcomingAppointments || 0,
      bar: 'bg-amber-500',
      iconBg: 'bg-amber-50 text-amber-600',
    },
    {
      icon: CheckCircle,
      label: 'Completed',
      value: dashboard?.completedAppointments || 0,
      bar: 'bg-emerald-600',
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      icon: Users,
      label: 'Available Slots',
      value: dashboard?.availableSlots || 0,
      bar: 'bg-indigo-600',
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
  ];

  const approvalStatus = dashboard?.approvalStatus || 'pending';
  return (
    <DoctorLayout>
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Welcome Header */}
        <div className="rounded-2xl border border-blue-200/80 bg-white p-6 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Practice Overview</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Welcome, Dr. {user?.fullName}
          </h1>
          <p className="mt-1.5 text-base text-slate-600">Here&apos;s a real-time summary of your schedule and appointments.</p>
        </div>

        {/* Approval Status Alert */}
        {dashboard?.approvalStatus && dashboard.approvalStatus !== 'approved' && (
          <div className={`rounded-xl border p-4 ${
            dashboard.approvalStatus === 'pending' 
              ? 'bg-amber-50 border-amber-200' 
              : 'bg-red-50 border-red-200'
          }`}>
            <div className="flex items-start space-x-3">
              <AlertCircle className={`w-5 h-5 mt-0.5 ${
                dashboard.approvalStatus === 'pending' ? 'text-yellow-600' : 'text-red-600'
              }`} />
              <div>
                <p className="font-medium text-slate-900">
                  {dashboard.approvalStatus === 'pending' 
                    ? 'Your account is pending approval' 
                    : 'Your account approval was rejected'}
                </p>
                <p className="text-sm text-slate-600 mt-1">
                  {dashboard.approvalStatus === 'pending'
                    ? 'You can view your profile and upload certificates, but cannot manage appointments until approved.'
                    : 'Please contact support for more information.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Approval Status Card */}
        <Card className="border border-blue-200/70 bg-white shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Account Status</p>
              <StatusBadge
                status={approvalStatus}
                label={approvalStatus === 'pending' ? 'Pending approval' : undefined}
              />
            </div>
          </div>
        </Card>

        {/* Statistics Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className={`h-1 w-full ${stat.bar}`} />
              <div className="flex items-start justify-between p-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{stat.label}</p>
                  <p className="mt-2 text-3xl font-extrabold text-slate-950">{stat.value}</p>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.iconBg}`}>
                  <stat.icon className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="mb-3 text-2xl font-bold text-slate-950">Quick Actions</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link to="/doctor/profile" className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
              <Card hover className="h-full border border-blue-200/70 bg-white hover:border-blue-300">
                <div className="flex items-center space-x-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-950">Update Profile</p>
                    <p className="text-sm text-slate-600">Edit your information</p>
                  </div>
                </div>
              </Card>
            </Link>

            <Link to="/doctor/certificates" className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
              <Card hover className="h-full border border-blue-200/70 bg-white hover:border-blue-300">
                <div className="flex items-center space-x-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50">
                    <CheckCircle className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">Manage Certificates</p>
                    <p className="text-sm text-slate-600">Upload documents</p>
                  </div>
                </div>
              </Card>
            </Link>

            {dashboard?.approvalStatus === 'approved' && (
              <Link to="/doctor/availability" className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087F73] focus-visible:ring-offset-2">
                <Card hover className="h-full">
                  <div className="flex items-center space-x-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E8F5F2]">
                      <Calendar className="h-5 w-5 text-[#087F73]" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">Set Availability</p>
                      <p className="text-sm text-slate-600">Manage your schedule</p>
                    </div>
                  </div>
                </Card>
              </Link>
            )}
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}
      </div>
    </DoctorLayout>
  );
}
