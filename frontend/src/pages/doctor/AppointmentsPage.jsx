import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, User, FileText } from 'lucide-react';
import DoctorLayout from '../../layouts/DoctorLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import doctorService from '../../services/doctorService';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [savingStatusId, setSavingStatusId] = useState(null);
  const [statusError, setStatusError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchAppointments();
  }, [filter]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const params = filter !== 'all' ? { status: filter } : {};
      const response = await doctorService.getAppointments(params);
      if (response.data.success) {
        setAppointments(response.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (appointmentId, status) => {
    setSavingStatusId(appointmentId);
    setStatusError('');
    setStatusNotice('');
    try {
      await doctorService.updateAppointmentStatus(appointmentId, status);
      setStatusNotice(
        status === 'confirmed'
          ? 'Appointment confirmed. The patient has been notified.'
          : 'Appointment rejected. The patient has been notified.'
      );
      await fetchAppointments();
    } catch (err) {
      setStatusError(err.response?.data?.message || 'Failed to update appointment status.');
    } finally {
      setSavingStatusId(null);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return badges[status] || 'bg-slate-100 text-slate-800';
  };

  if (loading) return <Loading message="Loading appointments..." />;

  return (
    <DoctorLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Appointments</h1>
          <p className="text-slate-600 mt-1">View and manage your appointments</p>
        </div>

        {statusNotice && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{statusNotice}</p>}
        {statusError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{statusError}</p>}

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {['all', 'pending', 'confirmed', 'completed'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === status
                  ? 'bg-teal-600 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {/* Appointments List */}
        {appointments.length === 0 ? (
          <Card>
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-900 mb-2">
                No appointments found
              </h3>
              <p className="text-slate-600">
                {filter === 'all'
                  ? 'You have no appointments yet'
                  : `No ${filter} appointments`}
              </p>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {appointments.map((apt) => (
              <Card key={apt.id} hover>
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center space-x-2 mb-1">
                          <User className="w-4 h-4 text-slate-400" />
                          <p className="font-semibold text-slate-900">
                            {apt.patient.fullName}
                          </p>
                        </div>
                        <p className="text-sm text-slate-600">{apt.patient.phone}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(apt.status)}`}>
                        {apt.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-4 h-4" />
                        <span>
                          {new Date(apt.scheduledDate).toLocaleDateString('en-US', {
                            weekday: 'short',
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      <div>
                        {apt.startTime} - {apt.endTime}
                      </div>
                    </div>

                    {apt.patientNotes && (
                      <div className="text-sm">
                        <p className="text-slate-600 font-medium">Notes:</p>
                        <p className="text-slate-700">{apt.patientNotes}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    {apt.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          disabled={savingStatusId === apt.id}
                          onClick={() => updateStatus(apt.id, 'confirmed')}
                        >
                          {savingStatusId === apt.id ? 'Confirming...' : 'Confirm'}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={savingStatusId === apt.id}
                          onClick={() => updateStatus(apt.id, 'rejected')}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/doctor/appointments/${apt.id}`)}
                    >
                      View Details
                    </Button>
                    {['confirmed', 'completed'].includes(apt.status) && (
                      <Button
                        size="sm"
                        onClick={() => navigate(`/doctor/appointments/${apt.id}/prescription`)}
                        className="flex items-center space-x-1"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Prescription</span>
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DoctorLayout>
  );
}
