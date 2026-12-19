import test from 'node:test';
import assert from 'node:assert/strict';
import { getTodayInAppointmentTimeZone } from '../utils/appointmentTime.js';

process.env.USE_MOCK_DATA = 'true';
process.env.JWT_SECRET = 'patient-module-test-secret-32-characters-min';

const { default: app } = await import('../app.js');
const mockDB = await import('../mocks/mockData.js');

test('patient workflows integrate with the mock API without a database connection', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  const request = async (path, options = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    return { response, body: await response.json() };
  };
  const login = async (email, password) => {
    const result = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    assert.equal(result.response.status, 200);
    return result.body.data.token;
  };

  const publicDoctors = await request('/doctors');
  assert.equal(publicDoctors.response.status, 200);
  assert.equal(publicDoctors.body.data[0].consultationFee, 150);
  assert.equal(publicDoctors.body.data[0].adminCommissionRate, 10);
  assert.equal(publicDoctors.body.data[0].commissionAmount, 15);
  assert.equal(publicDoctors.body.data[0].totalFee, 165);
  const doctorProfile = await request('/doctors/1');
  assert.equal(doctorProfile.body.data.fullName, 'Dr. John Smith');
  assert.equal(doctorProfile.body.data.specialty, 'Cardiology');
  assert.equal(doctorProfile.body.data.totalFee, 165);

  const unauthorized = await request('/patient/profile');
  assert.equal(unauthorized.response.status, 401);

  const patientToken = await login('patient@test.com', 'password123');
  const doctorToken = await login('doctor@test.com', 'password123');
  const auth = (token) => ({ Authorization: `Bearer ${token}` });
  const doctorCannotBook = await request('/patient/appointments', {
    method: 'POST',
    headers: auth(doctorToken),
    body: JSON.stringify({ availabilitySlotId: 1 }),
  });
  assert.equal(doctorCannotBook.response.status, 403);

  const pendingDoctorRegistration = await request('/auth/register/doctor', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Dr Pending Review',
      email: `pending-booking-${Date.now()}@example.test`,
      phone: '1234567890',
      password: 'StrongPass123!',
      specialization: 'Cardiology',
      qualification: 'MBBS, MD',
      experience: 5,
      consultationFee: 200,
    }),
  });
  assert.equal(pendingDoctorRegistration.response.status, 201);
  const pendingDoctorSlot = mockDB.create('availabilitySlots', {
    doctorProfileId: pendingDoctorRegistration.body.data.doctorProfile.id,
    slotDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    startTime: '09:00',
    endTime: '09:30',
    status: 'available',
  });
  const pendingDoctorBooking = await request('/patient/appointments', {
    method: 'POST',
    headers: auth(patientToken),
    body: JSON.stringify({ availabilitySlotId: pendingDoctorSlot.id }),
  });
  assert.equal(pendingDoctorBooking.response.status, 404);

  const patientForbidden = await request('/doctor/dashboard', { headers: auth(patientToken) });
  assert.equal(patientForbidden.response.status, 403);
  const doctorForbidden = await request('/patient/profile', { headers: auth(doctorToken) });
  assert.equal(doctorForbidden.response.status, 403);

  const profileUpdate = await request('/patient/profile', {
    method: 'PUT',
    headers: auth(patientToken),
    body: JSON.stringify({ fullName: 'Jane Patient', phone: '9876543210' }),
  });
  assert.equal(profileUpdate.response.status, 200);
  assert.equal(profileUpdate.body.data.fullName, 'Jane Patient');

  const slots = await request('/doctors/1/availability');
  assert.equal(slots.response.status, 200);
  assert.ok(slots.body.data.length > 0);

  const booking = await request('/patient/appointments', {
    method: 'POST',
    headers: auth(patientToken),
    body: JSON.stringify({
      availabilitySlotId: slots.body.data[0].id,
      patientNotes: 'Routine consultation',
    }),
  });
  assert.equal(booking.response.status, 201);
  assert.equal(booking.body.data.consultationFeeSnapshot, 150);
  assert.equal(booking.body.data.adminCommissionRateSnapshot, 10);
  assert.equal(booking.body.data.commissionAmount, 15);
  assert.equal(booking.body.data.totalFee, 165);

  const adminToken = await login('admin252@gmail.com', 'patient');
  const commissionUpdate = await request('/admin/settings/commission', {
    method: 'PUT',
    headers: auth(adminToken),
    body: JSON.stringify({ rate: 12 }),
  });
  assert.equal(commissionUpdate.response.status, 200);
  const appointmentsAfterCommissionChange = await request('/patient/appointments', {
    headers: auth(patientToken),
  });
  const snapshotAppointment = appointmentsAfterCommissionChange.body.data
    .find((item) => item.id === booking.body.data.id);
  assert.equal(snapshotAppointment.adminCommissionRate, 10);
  assert.equal(snapshotAppointment.commissionAmount, 15);
  assert.equal(snapshotAppointment.totalFee, 165);

  const duplicateBooking = await request('/patient/appointments', {
    method: 'POST',
    headers: auth(patientToken),
    body: JSON.stringify({ availabilitySlotId: slots.body.data[0].id }),
  });
  assert.equal(duplicateBooking.response.status, 409);

  const concurrentSlot = mockDB.create('availabilitySlots', {
    doctorProfileId: 1,
    slotDate: getTodayInAppointmentTimeZone(Date.now() + 4 * 24 * 60 * 60 * 1000),
    startTime: '10:00',
    endTime: '10:30',
    status: 'available',
  });
  const concurrentBookings = await Promise.all([
    request('/patient/appointments', {
      method: 'POST',
      headers: auth(patientToken),
      body: JSON.stringify({ availabilitySlotId: concurrentSlot.id }),
    }),
    request('/patient/appointments', {
      method: 'POST',
      headers: auth(patientToken),
      body: JSON.stringify({ availabilitySlotId: concurrentSlot.id }),
    }),
  ]);
  assert.deepEqual(
    concurrentBookings.map((result) => result.response.status).sort(),
    [201, 409],
  );

  const bookedSlots = await request('/doctors/1/availability');
  assert.equal(bookedSlots.body.data.some((slot) => slot.id === slots.body.data[0].id), false);
  assert.equal(bookedSlots.body.data.some((slot) => slot.id === concurrentSlot.id), false);

  const doctorDashboard = await request('/doctor/dashboard', { headers: auth(doctorToken) });
  assert.equal(doctorDashboard.body.data.availableSlots, 1);

  const doctorStatus = await request(`/doctor/appointments/${booking.body.data.id}/status`, {
    method: 'PATCH',
    headers: auth(doctorToken),
    body: JSON.stringify({ status: 'confirmed' }),
  });
  assert.equal(doctorStatus.response.status, 200);
  const invalidDoctorTransition = await request(`/doctor/appointments/${booking.body.data.id}/status`, {
    method: 'PATCH',
    headers: auth(doctorToken),
    body: JSON.stringify({ status: 'rejected' }),
  });
  assert.equal(invalidDoctorTransition.response.status, 409);

  const patientAppointments = await request('/patient/appointments', { headers: auth(patientToken) });
  const appointment = patientAppointments.body.data.find((item) => item.id === booking.body.data.id);
  assert.equal(appointment.status, 'confirmed');
  assert.equal(appointment.doctor.fullName, 'Dr. John Smith');
  assert.equal(appointment.consultationFee, 150);
  assert.equal(appointment.totalFee, 165);

  const suggestion = await request(`/patient/appointments/${appointment.id}/reschedule-suggestion`, {
    headers: auth(patientToken),
  });
  assert.equal(suggestion.response.status, 200);
  assert.equal(suggestion.body.data.id, 2);
  const unconfirmedReschedule = await request(`/patient/appointments/${appointment.id}/reschedule`, {
    method: 'POST',
    headers: auth(patientToken),
    body: JSON.stringify({ availabilitySlotId: suggestion.body.data.id }),
  });
  assert.equal(unconfirmedReschedule.response.status, 400);
  const rescheduled = await request(`/patient/appointments/${appointment.id}/reschedule`, {
    method: 'POST',
    headers: auth(patientToken),
    body: JSON.stringify({ availabilitySlotId: suggestion.body.data.id, confirmed: true }),
  });
  assert.equal(rescheduled.response.status, 200);
  assert.equal(rescheduled.body.data.startTime, '11:00');
  assert.equal(rescheduled.body.data.consultationFee, 150);
  assert.equal(rescheduled.body.data.adminCommissionRate, 10);
  assert.equal(rescheduled.body.data.totalFee, 165);
  const rescheduledSlots = await request('/doctors/1/availability');
  assert.ok(rescheduledSlots.body.data.some((slot) => slot.id === 1));
  assert.ok(!rescheduledSlots.body.data.some((slot) => slot.id === 2));
  const completedReschedule = await request('/patient/appointments/2/reschedule-suggestion', {
    headers: auth(patientToken),
  });
  assert.equal(completedReschedule.response.status, 409);
  const completedCancel = await request('/patient/appointments/2/cancel', {
    method: 'POST',
    headers: auth(patientToken),
  });
  assert.equal(completedCancel.response.status, 409);

  const prescription = await request(`/doctor/appointments/${appointment.id}/prescription`, {
    method: 'POST',
    headers: auth(doctorToken),
    body: JSON.stringify({
      medications: [{ name: 'Test medicine', dosage: '1 tablet', frequency: 'Once daily' }],
      instructions: 'Take after a meal',
    }),
  });
  assert.equal(prescription.response.status, 201);

  const patientPrescriptions = await request('/patient/prescriptions', { headers: auth(patientToken) });
  assert.equal(patientPrescriptions.body.data.length, 1);
  assert.equal(patientPrescriptions.body.data[0].medications[0].name, 'Test medicine');

  const notifications = await request('/patient/notifications', { headers: auth(patientToken) });
  assert.ok(notifications.body.data.some((item) => item.data.appointmentId === appointment.id && item.data.status === 'confirmed'));
  const statusNotification = notifications.body.data.find((item) => item.data.appointmentId === appointment.id && item.data.status === 'confirmed');
  const readNotification = await request(`/patient/notifications/${statusNotification.id}/read`, {
    method: 'PATCH',
    headers: auth(patientToken),
  });
  assert.equal(readNotification.response.status, 200);
  assert.ok(readNotification.body.data.readAt);

  const cancel = await request(`/patient/appointments/${appointment.id}/cancel`, {
    method: 'POST',
    headers: auth(patientToken),
  });
  assert.equal(cancel.response.status, 200);
  assert.equal(cancel.body.data.status, 'cancelled');

  const soon = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
  const soonDate = soon.slice(0, 10);
  const soonTime = soon.slice(11, 16);
  const soonStart = new Date(`${soonDate}T${soonTime}:00Z`);
  const soonEnd = new Date(soonStart.getTime() + 30 * 60 * 1000).toISOString().slice(11, 16);
  const nearTermSlot = mockDB.create('availabilitySlots', {
    doctorProfileId: 1,
    slotDate: soonDate,
    startTime: soonTime,
    endTime: soonEnd,
    status: 'available',
  });
  const nearTermBooking = await request('/patient/appointments', {
    method: 'POST',
    headers: auth(patientToken),
    body: JSON.stringify({ availabilitySlotId: nearTermSlot.id }),
  });
  assert.equal(nearTermBooking.response.status, 201);
  const lateCancel = await request(`/patient/appointments/${nearTermBooking.body.data.id}/cancel`, {
    method: 'POST',
    headers: auth(patientToken),
  });
  assert.equal(lateCancel.response.status, 409);
  const lateReschedule = await request(`/patient/appointments/${nearTermBooking.body.data.id}/reschedule-suggestion`, {
    headers: auth(patientToken),
  });
  assert.equal(lateReschedule.response.status, 409);

  const newRegistration = await request('/auth/register/patient', {
    method: 'POST',
    body: JSON.stringify({
      name: 'New Patient',
      email: `patient-${Date.now()}@example.test`,
      phone: '1234567890',
      password: 'StrongPass123!',
    }),
  });
  assert.equal(newRegistration.response.status, 201);
  assert.equal(newRegistration.body.data.user.role, 'patient');
  const newPatientToken = await login(newRegistration.body.data.user.email, 'StrongPass123!');
  const newPatientAppointments = await request('/patient/appointments', { headers: auth(newPatientToken) });
  assert.equal(newPatientAppointments.body.data.length, 0);
  const cannotCancelOtherPatientAppointment = await request(`/patient/appointments/${appointment.id}/cancel`, {
    method: 'POST',
    headers: auth(newPatientToken),
  });
  assert.equal(cannotCancelOtherPatientAppointment.response.status, 404);
});
