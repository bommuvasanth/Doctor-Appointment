import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Calendar, FileText } from 'lucide-react';
import DoctorLayout from '../../layouts/DoctorLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import doctorService from '../../services/doctorService';

export default function AppointmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState(null);
  const [prescription, setPrescription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');

  useEffect(() => {
    fetchAppointmentDetails();
  }, [id]);

  const fetchAppointmentDetails = async () => {
    try {
      setLoading(true);
      // Fetch appointment directly by ID
      const response = await doctorService.getAppointmentById(id);
      if (response.data.success) {
        setAppointment(response.data.data);
        // Try to fetch prescription
        try {
          const presResponse = await doctorService.getPrescription(id);
          if (presResponse.data.success) {
            setPrescription(presResponse.data.data);
          }
        } catch (err) {
          // No prescription yet — expected
        }
      }
    } catch (err) {
      console.error('Failed to fetch appointment:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (status) => {
    setSavingStatus(true);
    setStatusError('');
    try {
      await doctorService.updateAppointmentStatus(id, status);
      await fetchAppointmentDetails();
    } catch (err) {
      setStatusError(err.response?.data?.message || 'Failed to update appointment status.');
    } finally {
      setSavingStatus(false);
    }
  };

  if (loading) return <Loading message="Loading appointment details..." />;
  if (!appointment) {
    return (
      <DoctorLayout>
        <Card>
          <p>Appointment not found</p>
        </Card>
      </DoctorLayout>
    );
  }

  return (
    <DoctorLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <button
          onClick={() => navigate('/doctor/appointments')}
          className="flex items-center space-x-2 text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Appointments</span>
        </button>

        <div>
          <h1 className="text-3xl font-bold text-slate-900">Appointment Details</h1>
        </div>

        {/* Patient Info */}
        <Card>
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Patient Information</h2>
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <User className="w-5 h-5 text-slate-400" />
              <div>
                <p className="text-sm text-slate-600">Name</p>
                <p className="font-medium text-slate-900">{appointment.patient.fullName}</p>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-600">Email</p>
              <p className="text-slate-900">{appointment.patient.email}</p>
            </div>
            <div>
              <p className="text-sm text-slate-600">Phone</p>
              <p className="text-slate-900">{appointment.patient.phone}</p>
            </div>
          </div>
        </Card>

        {/* Appointment Info */}
        <Card>
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Appointment Information</h2>
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-slate-400" />
              <div>
                <p className="text-sm text-slate-600">Date</p>
                <p className="font-medium text-slate-900">
                  {new Date(appointment.scheduledDate).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-600">Time</p>
              <p className="text-slate-900">{appointment.startTime} - {appointment.endTime}</p>
            </div>
            <div>
              <p className="text-sm text-slate-600">Status</p>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                appointment.status === 'completed' ? 'bg-green-100 text-green-800' :
                appointment.status === 'confirmed' ? 'bg-blue-100 text-blue-800' :
                'bg-yellow-100 text-yellow-800'
              }`}>
                {appointment.status}
              </span>
            </div>
            {appointment.patientNotes && (
              <div>
                <p className="text-sm text-slate-600">Patient Notes</p>
                <p className="text-slate-900">{appointment.patientNotes}</p>
              </div>
            )}
          </div>
        </Card>

        {statusError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{statusError}</p>}
        {appointment.status === 'pending' && (
          <div className="flex flex-wrap gap-3">
            <Button disabled={savingStatus} onClick={() => updateStatus('confirmed')}>Confirm appointment</Button>
            <Button variant="danger" disabled={savingStatus} onClick={() => updateStatus('rejected')}>Reject appointment</Button>
          </div>
        )}
        {appointment.status === 'confirmed' && (
          <div className="flex flex-wrap gap-3">
            <Button disabled={savingStatus} onClick={() => updateStatus('completed')}>Mark completed</Button>
            <Button variant="outline" disabled={savingStatus} onClick={() => updateStatus('no_show')}>Mark no-show</Button>
          </div>
        )}

        {/* Prescription */}
        {prescription ? (
          <Card>
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Prescription</h2>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-slate-600 mb-2">Medications</p>
                {prescription.medications.map((med, index) => (
                  <div key={index} className="p-3 bg-slate-50 rounded-lg mb-2">
                    <p className="font-medium text-slate-900">{med.name}</p>
                    <p className="text-sm text-slate-600">Dosage: {med.dosage}</p>
                    {med.frequency && <p className="text-sm text-slate-600">Frequency: {med.frequency}</p>}
                    {med.duration && <p className="text-sm text-slate-600">Duration: {med.duration}</p>}
                  </div>
                ))}
              </div>
              {prescription.instructions && (
                <div>
                  <p className="text-sm text-slate-600">Instructions</p>
                  <p className="text-slate-900">{prescription.instructions}</p>
                </div>
              )}
            </div>
          </Card>
        ) : ['confirmed', 'completed'].includes(appointment.status) && (
          <Card>
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600 mb-4">No prescription added yet</p>
              <Button onClick={() => navigate(`/doctor/appointments/${id}/prescription`)}>
                Add Prescription
              </Button>
            </div>
          </Card>
        )}
      </div>
    </DoctorLayout>
  );
}
