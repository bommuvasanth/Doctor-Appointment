import '../config/env.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import { Op } from 'sequelize';
import { getTodayInAppointmentTimeZone, getAppointmentStartTimestamp } from '../utils/appointmentTime.js';
import { deliverDueAppointmentReminders } from '../services/notificationService.js';
import { getCertificateFilePath } from '../config/multer.js';

const enabled = process.env.RUN_POSTGRES_TESTS === 'true' && process.env.USE_MOCK_DATA !== 'true';
const DAY = 24 * 60 * 60 * 1000;

test('PostgreSQL API workflows persist appointments and notifications', { skip: !enabled }, async (t) => {
  process.env.JWT_SECRET ||= 'postgres-api-integration-test-secret-32-characters';
  const { default: app } = await import('../app.js');
  const { models, sequelize } = app.locals;
  await sequelize.authenticate();

  const created = {
    users: [],
    doctorProfileId: null,
    appointmentIds: [],
    certificateIds: [],
    certificatePaths: [],
  };
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    if (created.appointmentIds.length) {
      await models.Appointment.destroy({ where: { id: { [Op.in]: created.appointmentIds } } });
    }
    if (created.certificateIds.length) {
      await models.DoctorCertificate.destroy({ where: { id: { [Op.in]: created.certificateIds } } });
    }
    for (const certificatePath of created.certificatePaths) {
      fs.rmSync(certificatePath, { force: true });
    }
    if (created.doctorProfileId) {
      await models.AvailabilitySlot.destroy({ where: { doctorProfileId: created.doctorProfileId } });
      await models.DoctorProfile.destroy({ where: { id: created.doctorProfileId } });
    }
    if (created.users.length) {
      await models.User.destroy({ where: { id: { [Op.in]: created.users.map((user) => user.id) } } });
    }
    await sequelize.close();
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  const rawRequest = (path, { token, ...options } = {}) => fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const request = async (path, { token, ...options } = {}) => {
    const response = await rawRequest(path, {
      token,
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
  const deliverRemindersForAppointment = async (appointmentId, now) => {
    const originalFindAll = models.AppointmentReminder.findAll;
    models.AppointmentReminder.findAll = function scopedFindAll(options) {
      return originalFindAll.call(this, {
        ...options,
        where: { ...options.where, appointmentId },
      });
    };
    try {
      return await deliverDueAppointmentReminders(models, sequelize, now);
    } finally {
      models.AppointmentReminder.findAll = originalFindAll;
    }
  };

  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const password = 'PostgresIntegrationPass123!';
  const patientRegistration = await request('/auth/register/patient', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Postgres Patient',
      email: `patient-${suffix}@example.test`,
      phone: '5550100101',
      password,
    }),
  });
  assert.equal(patientRegistration.response.status, 201);
  const patient = patientRegistration.body.data.user;
  created.users.push(patient);

  const secondPatientRegistration = await request('/auth/register/patient', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Concurrent Patient',
      email: `patient-concurrent-${suffix}@example.test`,
      phone: '5550100103',
      password,
    }),
  });
  assert.equal(secondPatientRegistration.response.status, 201);
  const secondPatient = secondPatientRegistration.body.data.user;
  created.users.push(secondPatient);

  const duplicateEmail = `patient-duplicate-${suffix}@example.test`;
  const duplicateRegistrations = await Promise.all([1, 2].map(() => request('/auth/register/patient', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Concurrent Registration',
      email: duplicateEmail,
      phone: '5550100104',
      password,
    }),
  })));
  assert.deepEqual(
    duplicateRegistrations.map(({ response }) => response.status).sort(),
    [201, 409],
  );
  created.users.push(duplicateRegistrations.find(({ response }) => response.status === 201).body.data.user);

  const malformedJson = await request('/auth/login', {
    method: 'POST',
    body: '{"email":',
  });
  assert.equal(malformedJson.response.status, 400);
  assert.deepEqual(malformedJson.body, {
    success: false,
    message: 'Invalid JSON request body',
  });
  const oversizedJson = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ payload: 'x'.repeat(1024 * 1024) }),
  });
  assert.equal(oversizedJson.response.status, 413);
  assert.deepEqual(oversizedJson.body, {
    success: false,
    message: 'Request body is too large',
  });
  const unknownEndpoint = await request('/route-that-does-not-exist');
  assert.equal(unknownEndpoint.response.status, 404);
  assert.deepEqual(unknownEndpoint.body, {
    success: false,
    message: 'API endpoint not found',
  });

  const doctorForm = new FormData();
  doctorForm.append('name', 'Postgres Doctor');
  doctorForm.append('email', `doctor-${suffix}@example.test`);
  doctorForm.append('phone', '5550100102');
  doctorForm.append('password', password);
  doctorForm.append('specialization', 'Family Medicine');
  doctorForm.append('qualification', 'MBBS');
  doctorForm.append('experience', '8');
  doctorForm.append('consultationFee', '250');
  doctorForm.append('certificateName', 'Registration certificate');
  doctorForm.append(
    'certificate',
    new Blob(['registration certificate'], { type: 'application/pdf' }),
    'registration-certificate.pdf',
  );
  const doctorRegistrationResponse = await rawRequest('/auth/register/doctor', {
    method: 'POST',
    body: doctorForm,
  });
  assert.equal(doctorRegistrationResponse.status, 201);
  const doctorRegistration = await doctorRegistrationResponse.json();
  const doctor = doctorRegistration.data.user;
  const doctorProfileId = doctorRegistration.data.doctorProfile.id;
  created.users.push(doctor);
  created.doctorProfileId = doctorProfileId;
  const registrationCertificate = await models.DoctorCertificate.findOne({ where: { doctorProfileId } });
  assert.equal(registrationCertificate.certificateName, 'Registration certificate');
  created.certificateIds.push(registrationCertificate.id);
  created.certificatePaths.push(getCertificateFilePath(registrationCertificate.documentUrl));

  const admin = await models.User.create({
    fullName: 'Postgres Test Administrator',
    email: `admin-${suffix}@example.test`,
    passwordHash: await bcrypt.hash(password, 10),
    role: 'admin',
    isActive: true,
  });
  created.users.push(admin);

  const patientToken = await login(patient.email, password);
  const secondPatientToken = await login(secondPatient.email, password);
  const doctorToken = await login(doctor.email, password);
  const adminToken = await login(admin.email, password);
  const publicAdminRegistration = await rawRequest('/auth/register/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Public Admin', email: `public-admin-${suffix}@example.test`, password }),
  });
  assert.equal(publicAdminRegistration.status, 404);
  const patientAdminDashboard = await request('/admin/dashboard', { token: patientToken });
  assert.equal(patientAdminDashboard.response.status, 403);
  const pendingAvailability = await request('/doctor/availability', {
    method: 'POST',
    token: doctorToken,
    body: JSON.stringify({
      slotDate: getTodayInAppointmentTimeZone(Date.now() + 7 * DAY),
      startTime: '15:00',
      endTime: '15:30',
    }),
  });
  assert.equal(pendingAvailability.response.status, 403);
  const reviewed = await request(`/admin/doctors/${doctorProfileId}/review`, {
    method: 'PATCH',
    token: adminToken,
    body: JSON.stringify({ status: 'approved' }),
  });
  assert.equal(reviewed.response.status, 200);

  const adminSettings = await request('/admin/settings', { token: adminToken });
  assert.equal(adminSettings.response.status, 200);
  assert.equal(typeof adminSettings.body.data.branding.brandName, 'string');
  if (adminSettings.body.data.commissionRate !== null) {
    const savedCommission = await request('/admin/settings/commission', {
      method: 'PUT',
      token: adminToken,
      body: JSON.stringify({ rate: Number(adminSettings.body.data.commissionRate) }),
    });
    assert.equal(savedCommission.response.status, 200);
    const persistedSettings = await models.AppSetting.findOne({ where: { key: 'admin_commission_rate' } });
    assert.equal(Number(persistedSettings.value.rate), Number(adminSettings.body.data.commissionRate));
  }
  const savedBranding = await request('/admin/settings/branding', {
    method: 'PUT',
    token: adminToken,
    body: JSON.stringify({ brandName: adminSettings.body.data.branding.brandName }),
  });
  assert.equal(savedBranding.response.status, 200);
  const publicBranding = await request('/branding');
  assert.equal(publicBranding.body.data.brandName, adminSettings.body.data.branding.brandName);

  const certificateContents = 'postgres integration certificate';
  const certificateForm = new FormData();
  certificateForm.append('certificateName', 'Integration certificate');
  certificateForm.append(
    'certificate',
    new Blob([certificateContents], { type: 'application/pdf' }),
    'integration-certificate.pdf',
  );
  const certificateUploadResponse = await rawRequest('/doctor/certificates', {
    method: 'POST',
    token: doctorToken,
    body: certificateForm,
  });
  assert.equal(certificateUploadResponse.status, 201);
  const certificateUpload = await certificateUploadResponse.json();
  const certificateId = certificateUpload.data.id;
  created.certificateIds.push(certificateId);
  const certificateRecord = await models.DoctorCertificate.findByPk(certificateId);
  created.certificatePaths.push(getCertificateFilePath(certificateRecord.documentUrl));
  assert.equal(certificateUpload.data.documentUrl, undefined);

  const listedCertificates = await request('/doctor/certificates', { token: doctorToken });
  assert.equal(listedCertificates.response.status, 200);
  assert.equal(listedCertificates.body.data[0].documentUrl, undefined);

  const doctorProfile = await request('/doctor/profile', { token: doctorToken });
  assert.equal(doctorProfile.response.status, 200);
  assert.equal(doctorProfile.body.data.profile.specialty, 'Family Medicine');
  assert.equal(doctorProfile.body.data.certificates[0].documentUrl, undefined);
  const updatedDoctorProfile = await request('/doctor/profile', {
    method: 'PUT',
    token: doctorToken,
    body: JSON.stringify({ biography: 'PostgreSQL profile update verified' }),
  });
  assert.equal(updatedDoctorProfile.response.status, 200);
  assert.equal(updatedDoctorProfile.body.data.biography, 'PostgreSQL profile update verified');

  const doctorCertificateFile = await rawRequest(`/doctor/certificates/${certificateId}/file`, {
    token: doctorToken,
  });
  assert.equal(doctorCertificateFile.status, 200);
  assert.equal(await doctorCertificateFile.text(), certificateContents);
  const patientCertificateFile = await request(`/doctor/certificates/${certificateId}/file`, {
    token: patientToken,
  });
  assert.equal(patientCertificateFile.response.status, 403);
  const adminCertificateFile = await rawRequest(
    `/admin/doctors/${doctorProfileId}/certificates/${certificateId}/file`,
    { token: adminToken },
  );
  assert.equal(adminCertificateFile.status, 200);
  assert.equal(await adminCertificateFile.text(), certificateContents);
  const doctorApplications = await request('/admin/doctors?status=all', { token: adminToken });
  const doctorApplication = doctorApplications.body.data.find((item) => item.id === doctorProfileId);
  assert.ok(doctorApplication);
  assert.equal(doctorApplication.certificates[0].documentUrl, undefined);
  const patientAdminCertificateFile = await request(
    `/admin/doctors/${doctorProfileId}/certificates/${certificateId}/file`,
    { token: patientToken },
  );
  assert.equal(patientAdminCertificateFile.response.status, 403);
  const publicCertificateFile = await fetch(
    `http://127.0.0.1:${server.address().port}${certificateRecord.documentUrl}`,
  );
  assert.equal(publicCertificateFile.status, 404);

  const slotDates = [3, 4, 5, 6].map((days) => getTodayInAppointmentTimeZone(Date.now() + days * DAY));
  const slots = [];
  for (const [index, slotDate] of slotDates.entries()) {
    const createdSlot = await request('/doctor/availability', {
      method: 'POST',
      token: doctorToken,
      body: JSON.stringify({
        slotDate,
        startTime: `${10 + index}:00`,
        endTime: `${10 + index}:30`,
      }),
    });
    assert.equal(createdSlot.response.status, 201);
    slots.push(createdSlot.body.data);
  }

  const overlappingSlot = await request('/doctor/availability', {
    method: 'POST',
    token: doctorToken,
    body: JSON.stringify({
      slotDate: slotDates[0],
      startTime: '10:15',
      endTime: '10:45',
    }),
  });
  assert.equal(overlappingSlot.response.status, 409);

  const updateWithIgnoredFields = await request(`/doctor/availability/${slots[1].id}`, {
    method: 'PUT',
    token: doctorToken,
    body: JSON.stringify({
      slotDate: slots[1].slotDate,
      startTime: '11:15',
      endTime: '11:45',
      doctorProfileId: 'another-doctor',
      status: 'cancelled',
    }),
  });
  assert.equal(updateWithIgnoredFields.response.status, 200);
  const persistedSlot = await models.AvailabilitySlot.findByPk(slots[1].id);
  assert.equal(persistedSlot.doctorProfileId, doctorProfileId);
  assert.equal(persistedSlot.status, 'available');
  assert.equal(persistedSlot.startTime.slice(0, 5), '11:15');

  const publicDoctors = await request('/doctors');
  assert.equal(publicDoctors.response.status, 200);
  assert.ok(publicDoctors.body.data.some((item) => item.id === doctorProfileId));
  const publicDoctor = publicDoctors.body.data.find((item) => item.id === doctorProfileId);
  assert.equal(
    Number(publicDoctor.totalFee),
    Number(publicDoctor.consultationFee) + Number(publicDoctor.commissionAmount),
  );
  const availableSlots = await request(`/doctors/${doctorProfileId}/availability`);
  assert.equal(availableSlots.response.status, 200);
  assert.equal(availableSlots.body.data.length, 4);

  const booking = await request('/patient/appointments', {
    method: 'POST',
    token: patientToken,
    body: JSON.stringify({ availabilitySlotId: slots[0].id }),
  });
  assert.equal(booking.response.status, 201);
  assert.equal(Number(booking.body.data.consultationFeeSnapshot), 250);
  assert.equal(Number(booking.body.data.totalFee), Number(booking.body.data.consultationFeeSnapshot) + Number(booking.body.data.commissionAmount));
  const appointmentId = booking.body.data.id;
  created.appointmentIds.push(appointmentId);

  const updateBookedSlot = await request(`/doctor/availability/${slots[0].id}`, {
    method: 'PUT',
    token: doctorToken,
    body: JSON.stringify({
      slotDate: slots[0].slotDate,
      startTime: '10:00',
      endTime: '10:30',
    }),
  });
  assert.equal(updateBookedSlot.response.status, 409);

  const concurrentResults = await Promise.all([
    request('/patient/appointments', {
      method: 'POST',
      token: patientToken,
      body: JSON.stringify({ availabilitySlotId: slots[3].id }),
    }),
    request('/patient/appointments', {
      method: 'POST',
      token: secondPatientToken,
      body: JSON.stringify({ availabilitySlotId: slots[3].id }),
    }),
  ]);
  assert.equal(concurrentResults.filter((result) => result.response.status === 201).length, 1);
  assert.equal(concurrentResults.filter((result) => result.response.status === 409).length, 1);
  const winningIndex = concurrentResults.findIndex((result) => result.response.status === 201);
  const concurrentAppointment = concurrentResults[winningIndex].body.data;
  created.appointmentIds.push(concurrentAppointment.id);
  const concurrentCancel = await request(`/patient/appointments/${concurrentAppointment.id}/cancel`, {
    method: 'POST',
    token: winningIndex === 0 ? patientToken : secondPatientToken,
  });
  assert.equal(concurrentCancel.response.status, 200);
  const secondPatientHistory = await request('/patient/appointments', { token: secondPatientToken });
  assert.equal(secondPatientHistory.body.data.some((item) => item.id === appointmentId), false);
  const managedAppointments = await request('/admin/appointments?status=all', { token: adminToken });
  assert.equal(managedAppointments.response.status, 200);
  assert.ok(managedAppointments.body.data.some((item) => item.id === appointmentId));
  const managedUsers = await request('/admin/users', { token: adminToken });
  assert.equal(managedUsers.response.status, 200);
  assert.ok(managedUsers.body.data.some((item) => item.id === patient.id));

  const currentLocalTime = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const appointmentIsTomorrow = currentLocalTime.getUTCHours() >= 23;
  const changeWindowDate = getTodayInAppointmentTimeZone(Date.now() + (appointmentIsTomorrow ? DAY : 0));
  const changeWindowStartTime = appointmentIsTomorrow ? '22:59' : '23:00';
  const changeWindowEndTime = appointmentIsTomorrow ? '23:29' : '23:30';
  const changeWindowSlot = await request('/doctor/availability', {
    method: 'POST',
    token: doctorToken,
    body: JSON.stringify({
      slotDate: changeWindowDate,
      startTime: changeWindowStartTime,
      endTime: changeWindowEndTime,
    }),
  });
  assert.equal(changeWindowSlot.response.status, 201);
  const insideChangeWindowBooking = await request('/patient/appointments', {
    method: 'POST',
    token: patientToken,
    body: JSON.stringify({ availabilitySlotId: changeWindowSlot.body.data.id }),
  });
  assert.equal(insideChangeWindowBooking.response.status, 201);
  created.appointmentIds.push(insideChangeWindowBooking.body.data.id);
  const tooLateCancellation = await request(
    `/patient/appointments/${insideChangeWindowBooking.body.data.id}/cancel`,
    { method: 'POST', token: patientToken },
  );
  assert.equal(tooLateCancellation.response.status, 409);
  const tooLateRescheduleSuggestion = await request(
    `/patient/appointments/${insideChangeWindowBooking.body.data.id}/reschedule-suggestion`,
    { token: patientToken },
  );
  assert.equal(tooLateRescheduleSuggestion.response.status, 409);

  const confirmation = await request(`/doctor/appointments/${appointmentId}/status`, {
    method: 'PATCH',
    token: doctorToken,
    body: JSON.stringify({ status: 'confirmed' }),
  });
  assert.equal(confirmation.response.status, 200);
  const doctorAppointmentDetails = await request(`/doctor/appointments/${appointmentId}`, {
    token: doctorToken,
  });
  assert.equal(doctorAppointmentDetails.response.status, 200);
  assert.equal(doctorAppointmentDetails.body.data.patient.fullName, patient.fullName);

  const appointmentStart = getAppointmentStartTimestamp(
    booking.body.data.scheduledDate,
    booking.body.data.startTime,
  );
  const suggestion = await request(`/patient/appointments/${appointmentId}/reschedule-suggestion`, {
    token: patientToken,
  });
  assert.equal(suggestion.response.status, 200);
  assert.equal(suggestion.body.data.id, slots[1].id);
  const unconfirmedReschedule = await request(`/patient/appointments/${appointmentId}/reschedule`, {
    method: 'POST',
    token: patientToken,
    body: JSON.stringify({ availabilitySlotId: slots[1].id, confirmed: false }),
  });
  assert.equal(unconfirmedReschedule.response.status, 400);
  const unchangedAppointment = await models.Appointment.findByPk(appointmentId);
  assert.equal(unchangedAppointment.availabilitySlotId, slots[0].id);

  const dueOneDay = new Date(appointmentStart - DAY);
  assert.equal(await deliverRemindersForAppointment(appointmentId, dueOneDay), 2);
  assert.equal(await deliverRemindersForAppointment(appointmentId, dueOneDay), 0);

  const rescheduled = await request(`/patient/appointments/${appointmentId}/reschedule`, {
    method: 'POST',
    token: patientToken,
    body: JSON.stringify({ availabilitySlotId: slots[1].id, confirmed: true }),
  });
  assert.equal(rescheduled.response.status, 200);
  const reminderRows = await models.AppointmentReminder.findAll({ where: { appointmentId } });
  assert.ok(reminderRows.some((reminder) => reminder.cancelledAt));
  assert.ok(reminderRows.some((reminder) => !reminder.cancelledAt && !reminder.deliveredAt));
  const rescheduledStart = getAppointmentStartTimestamp(
    rescheduled.body.data.scheduledDate,
    rescheduled.body.data.startTime,
  );
  const dueOneHour = new Date(rescheduledStart - 60 * 60 * 1000);
  assert.equal(await deliverRemindersForAppointment(appointmentId, dueOneHour), 2);
  assert.equal(await deliverRemindersForAppointment(appointmentId, dueOneHour), 0);
  const dueFifteenMinutes = new Date(rescheduledStart - 15 * 60 * 1000);
  assert.equal(await deliverRemindersForAppointment(appointmentId, dueFifteenMinutes), 2);
  assert.equal(await deliverRemindersForAppointment(appointmentId, dueFifteenMinutes), 0);

  const cancelled = await request(`/patient/appointments/${appointmentId}/cancel`, {
    method: 'POST',
    token: patientToken,
  });
  assert.equal(cancelled.response.status, 200);
  const remindersAfterCancel = await models.AppointmentReminder.count({
    where: { appointmentId, cancelledAt: null, deliveredAt: null },
  });
  assert.equal(remindersAfterCancel, 0);

  const completionBooking = await request('/patient/appointments', {
    method: 'POST',
    token: patientToken,
    body: JSON.stringify({ availabilitySlotId: slots[2].id }),
  });
  assert.equal(completionBooking.response.status, 201);
  created.appointmentIds.push(completionBooking.body.data.id);
  const completionId = completionBooking.body.data.id;
  const completionConfirmation = await request(`/doctor/appointments/${completionId}/status`, {
    method: 'PATCH',
    token: doctorToken,
    body: JSON.stringify({ status: 'confirmed' }),
  });
  assert.equal(completionConfirmation.response.status, 200);
  const completed = await request(`/doctor/appointments/${completionId}/status`, {
    method: 'PATCH',
    token: doctorToken,
    body: JSON.stringify({ status: 'completed' }),
  });
  assert.equal(completed.response.status, 200);
  const invalidCompletedTransition = await request(`/doctor/appointments/${completionId}/status`, {
    method: 'PATCH',
    token: doctorToken,
    body: JSON.stringify({ status: 'confirmed' }),
  });
  assert.equal(invalidCompletedTransition.response.status, 409);

  const prescriptionCreated = await request(`/doctor/appointments/${completionId}/prescription`, {
    method: 'POST',
    token: doctorToken,
    body: JSON.stringify({
      medications: [{ name: 'Test medication', dosage: '10 mg', frequency: 'Once daily', duration: '5 days' }],
      instructions: 'Integration test prescription',
    }),
  });
  assert.equal(prescriptionCreated.response.status, 201);
  const doctorPrescription = await request(`/doctor/appointments/${completionId}/prescription`, {
    token: doctorToken,
  });
  assert.equal(doctorPrescription.response.status, 200);
  const patientPrescriptions = await request('/patient/prescriptions', { token: patientToken });
  assert.ok(patientPrescriptions.body.data.some((item) => item.appointment.id === completionId));

  const historicalSlotDelete = await request(`/doctor/availability/${slots[2].id}`, {
    method: 'DELETE',
    token: doctorToken,
  });
  assert.equal(historicalSlotDelete.response.status, 200);
  const preservedHistoricalSlot = await models.AvailabilitySlot.findByPk(slots[2].id);
  assert.equal(preservedHistoricalSlot.status, 'cancelled');

  const notifications = await request('/patient/notifications', { token: patientToken });
  const completedNotice = notifications.body.data.find((item) => (
    item.data.appointmentId === completionId && item.type === 'appointment_completed'
  ));
  assert.ok(completedNotice);
  const readNotice = await request(`/patient/notifications/${completedNotice.id}/read`, {
    method: 'PATCH',
    token: patientToken,
  });
  assert.ok(readNotice.body.data.readAt);

  const rejectedApplication = await request(`/admin/doctors/${doctorProfileId}/review`, {
    method: 'PATCH',
    token: adminToken,
    body: JSON.stringify({ status: 'rejected', rejectionReason: 'Integration test rejection reason' }),
  });
  assert.equal(rejectedApplication.response.status, 200);
  assert.equal(rejectedApplication.body.data.rejectionReason, 'Integration test rejection reason');
});
