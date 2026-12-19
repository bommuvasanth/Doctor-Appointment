import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import DoctorPortrait from '../components/doctor/DoctorPortrait';
import { useAuth } from '../context/AuthContext';
import patientService from '../services/patientService';
import { formatCurrency } from '../utils/currency';
import { formatDoctorName } from '../utils/formatDoctorName';

export default function DoctorDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [doctor, setDoctor] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([patientService.getDoctor(id), patientService.getAvailableSlots(id)])
      .then(([doctorResponse, slotsResponse]) => {
        if (!active) return;
        setDoctor(doctorResponse.data.data);
        setSlots(slotsResponse.data.data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load this doctor profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  const handleBooking = async () => {
    setError('');
    setMessage('');
    if (!selectedSlot) {
      setError('Select an available appointment time first.');
      return;
    }
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/doctors/${id}` } });
      return;
    }
    if (user?.role !== 'patient') {
      setError('Only patient accounts can book appointments.');
      return;
    }

    setBooking(true);
    try {
      await patientService.bookAppointment({ availabilitySlotId: selectedSlot, patientNotes: notes });
      setMessage('Appointment request sent. The doctor must confirm this booking. Once confirmed, rescheduling or cancellation is only possible until 24 hours before the appointment time.');
      setSelectedSlot('');
      setNotes('');
      try {
        const response = await patientService.getAvailableSlots(id);
        setSlots(response.data.data);
      } catch {
        setError('Your request was sent, but available times could not refresh. Reload to see the latest slots.');
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Failed to book this appointment.');
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Link to="/doctors" className="inline-flex items-center gap-2 text-slate-600 hover:text-teal-700">
          <ArrowLeft className="h-4 w-4" /> All doctors
        </Link>
        {loading && <p className="py-12 text-center text-slate-600">Loading doctor profile...</p>}
        {!loading && error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">{error}</p>}
        {!loading && doctor && (
          <>
            <Card>
              <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="mb-3 flex items-center gap-4">
                    <DoctorPortrait
                      name={doctor.fullName}
                      imageUrl={doctor.profileImageUrl}
                      className="h-20 w-20 shrink-0 rounded-2xl"
                    />
                    <h1 className="text-3xl font-bold text-slate-900">{formatDoctorName(doctor.fullName)}</h1>
                  </div>
                  <p className="text-lg font-medium text-teal-700">{doctor.specialty}</p>
                  {doctor.qualification && <p className="mt-2 text-slate-600">{doctor.qualification}</p>}
                  {doctor.experience > 0 && <p className="mt-1 text-slate-600">{doctor.experience} years of experience</p>}
                  {doctor.biography && <p className="mt-4 max-w-2xl text-slate-700">{doctor.biography}</p>}
                </div>
                <div className="min-w-52 rounded-lg bg-teal-50 p-4">
                  <p className="text-sm text-slate-600">Consultation fee</p>
                  <p className="text-2xl font-bold text-teal-800">{formatCurrency(doctor.consultationFee)}</p>
                  <p className="mt-3 text-xs text-slate-600">
                    Platform commission: {Number(doctor.adminCommissionRate || 0)}%
                    {' '}({formatCurrency(doctor.commissionAmount)} per consultation)
                  </p>
                  <p className="mt-2 border-t border-teal-100 pt-2 text-sm font-semibold text-slate-800">
                    Total patient fee: {formatCurrency(doctor.totalFee)}
                  </p>
                </div>
              </div>
            </Card>

            <Card>
              <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold text-slate-900">
                <Calendar className="h-5 w-5 text-teal-700" /> Available appointments
              </h2>
              {slots.length === 0 ? (
                <p className="text-slate-600">No upcoming appointment slots are currently available.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {slots.map((slot) => (
                    <label
                      key={slot.id}
                      className={`cursor-pointer rounded-lg border p-4 ${
                        selectedSlot === slot.id ? 'border-teal-600 bg-teal-50' : 'border-slate-200 hover:border-teal-400'
                      }`}
                    >
                      <input
                        type="radio"
                        name="appointment-slot"
                        value={slot.id}
                        checked={selectedSlot === slot.id}
                        onChange={() => setSelectedSlot(slot.id)}
                        className="sr-only"
                      />
                      <span className="flex items-center gap-2 font-medium text-slate-900">
                        <Calendar className="h-4 w-4 text-teal-700" />
                        {new Date(`${slot.slotDate}T00:00:00`).toLocaleDateString()}
                      </span>
                      <span className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                        <Clock className="h-4 w-4" /> {slot.startTime.slice(0, 5)} - {slot.endTime.slice(0, 5)}
                      </span>
                    </label>
                  ))}
                </div>
              )}
              {slots.length > 0 && (
                <div className="mt-6 space-y-4">
                  <label className="block text-sm font-medium text-slate-700" htmlFor="patient-notes">
                    Notes for the doctor (optional)
                  </label>
                  <textarea
                    id="patient-notes"
                    rows={3}
                    maxLength={2000}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-3 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                  {message && <p role="status" className="text-sm text-green-700">{message}</p>}
                  {!isAuthenticated && (
                    <p className="text-sm text-slate-600">You’ll be asked to sign in before booking.</p>
                  )}
                  <Button onClick={handleBooking} disabled={booking}>
                    {booking ? 'Sending request...' : 'Request appointment'}
                  </Button>
                </div>
              )}
            </Card>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
