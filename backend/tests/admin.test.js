import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.USE_MOCK_DATA = 'true';
process.env.JWT_SECRET = 'admin-module-test-secret-32-characters-minimum';

const { default: app } = await import('../app.js');
const testDirectory = path.dirname(fileURLToPath(import.meta.url));

test('admin workflows enforce roles and update settings without PostgreSQL', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  let uploadedLogoPath = null;
  let uploadedDoctorImagePath = null;
  t.after(async () => {
    if (uploadedLogoPath) await fs.rm(uploadedLogoPath, { force: true });
    if (uploadedDoctorImagePath) await fs.rm(uploadedDoctorImagePath, { force: true });
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  });

  const origin = `http://127.0.0.1:${server.address().port}`;
  const baseUrl = `${origin}/api`;
  const auth = (token) => ({ Authorization: `Bearer ${token}` });
  const request = async (endpoint, options = {}) => {
    const response = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const body = response.headers.get('content-type')?.includes('application/json')
      ? await response.json()
      : null;
    return { response, body };
  };
  const login = async (email, password) => {
    const result = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return { status: result.response.status, token: result.body?.data?.token, user: result.body?.data?.user };
  };
  const registerDoctor = async (label) => {
    const email = `admin-audit-${label}-${Date.now()}@example.test`;
    const result = await request('/auth/register/doctor', {
      method: 'POST',
      body: JSON.stringify({
        name: `Dr ${label}`,
        email,
        phone: '1234567890',
        password: 'StrongPass123!',
        specialization: 'Cardiology',
        qualification: 'MBBS, MD',
        experience: 8,
        consultationFee: 200,
      }),
    });
    assert.equal(result.response.status, 201);
    return { ...result.body.data, email };
  };

  const noAdminRegistration = await request('/auth/register/admin', {
    method: 'POST',
    body: JSON.stringify({ email: 'new-admin@example.test', password: 'StrongPass123!' }),
  });
  assert.equal(noAdminRegistration.response.status, 404);

  const adminLogin = await login('admin252@gmail.com', 'patient');
  assert.equal(adminLogin.status, 200);
  assert.equal((await login('admin@test.com', 'password123')).status, 401);
  const adminToken = adminLogin.token;
  const seededPatientToken = (await login('patient@test.com', 'password123')).token;
  assert.ok(adminToken);
  assert.ok(seededPatientToken);

  const denied = await request('/admin/dashboard', { headers: auth(seededPatientToken) });
  assert.equal(denied.response.status, 403);
  const dashboard = await request('/admin/dashboard', { headers: auth(adminToken) });
  assert.equal(dashboard.response.status, 200);
  assert.equal(dashboard.body.data.pendingDoctors, 0);

  const doctorRegistration = new FormData();
  doctorRegistration.append('name', 'Dr Photo Upload');
  doctorRegistration.append('email', `photo-upload-${Date.now()}@example.test`);
  doctorRegistration.append('phone', '1234567890');
  doctorRegistration.append('password', 'StrongPass123!');
  doctorRegistration.append('specialization', 'Dermatology');
  doctorRegistration.append('qualification', 'MBBS, MD');
  doctorRegistration.append('experience', '5');
  doctorRegistration.append('consultationFee', '180');
  doctorRegistration.append(
    'profileImage',
    new Blob([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' }),
    'doctor.png',
  );
  const doctorRegistrationResponse = await fetch(`${baseUrl}/auth/register/doctor`, {
    method: 'POST',
    body: doctorRegistration,
  });
  const registeredDoctor = await doctorRegistrationResponse.json();
  assert.equal(doctorRegistrationResponse.status, 201);
  assert.match(registeredDoctor.data.doctorProfile.profileImageUrl, /^\/uploads\/doctors\//);
  uploadedDoctorImagePath = path.join(
    testDirectory,
    '..',
    'uploads',
    'doctors',
    path.basename(registeredDoctor.data.doctorProfile.profileImageUrl),
  );

  const approvePhotoDoctor = await request(`/admin/doctors/${registeredDoctor.data.doctorProfile.id}/review`, {
    method: 'PATCH',
    headers: auth(adminToken),
    body: JSON.stringify({ status: 'approved' }),
  });
  assert.equal(approvePhotoDoctor.response.status, 200);
  const publicDoctors = await request('/doctors');
  const publicPhotoDoctor = publicDoctors.body.data.find((doctor) => doctor.id === registeredDoctor.data.doctorProfile.id);
  assert.equal(publicPhotoDoctor.profileImageUrl, registeredDoctor.data.doctorProfile.profileImageUrl);
  const publicDoctorImage = await fetch(`${origin}${publicPhotoDoctor.profileImageUrl}`);
  assert.equal(publicDoctorImage.status, 200);

  const patientWithAdminRole = await request('/auth/register/patient', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Role Test Patient',
      email: `role-test-${Date.now()}@example.test`,
      phone: '1234567890',
      password: 'StrongPass123!',
      role: 'admin',
    }),
  });
  assert.equal(patientWithAdminRole.response.status, 201);
  assert.equal(patientWithAdminRole.body.data.user.role, 'patient');
  const managedPatient = patientWithAdminRole.body.data.user;
  const managedPatientToken = (await login(managedPatient.email, 'StrongPass123!')).token;

  const rejectedDoctor = await registerDoctor('Rejected');
  const rejectionValidation = await request(`/admin/doctors/${rejectedDoctor.doctorProfile.id}/review`, {
    method: 'PATCH',
    headers: auth(adminToken),
    body: JSON.stringify({ status: 'rejected' }),
  });
  assert.equal(rejectionValidation.response.status, 400);

  const rejection = await request(`/admin/doctors/${rejectedDoctor.doctorProfile.id}/review`, {
    method: 'PATCH',
    headers: auth(adminToken),
    body: JSON.stringify({ status: 'rejected', rejectionReason: 'Please provide a current license.' }),
  });
  assert.equal(rejection.response.status, 200);
  assert.equal(rejection.body.data.rejectionReason, 'Please provide a current license.');

  const rejectedDoctorToken = (await login(rejectedDoctor.user.email, 'StrongPass123!')).token;
  const rejectedDoctorProfile = await request('/auth/me', { headers: auth(rejectedDoctorToken) });
  assert.equal(rejectedDoctorProfile.body.data.user.doctorProfile.rejectionReason, 'Please provide a current license.');

  const approvedDoctor = await registerDoctor('Approved');
  const approval = await request(`/admin/doctors/${approvedDoctor.doctorProfile.id}/review`, {
    method: 'PATCH',
    headers: auth(adminToken),
    body: JSON.stringify({ status: 'approved' }),
  });
  assert.equal(approval.response.status, 200);
  assert.equal(approval.body.data.rejectionReason, null);

  const commissionValidation = await request('/admin/settings/commission', {
    method: 'PUT',
    headers: auth(adminToken),
    body: JSON.stringify({ rate: 101 }),
  });
  assert.equal(commissionValidation.response.status, 400);
  const commission = await request('/admin/settings/commission', {
    method: 'PUT',
    headers: auth(adminToken),
    body: JSON.stringify({ rate: 12.5 }),
  });
  assert.equal(commission.response.status, 200);
  const doctorDirectory = await request('/doctors');
  assert.equal(Number(doctorDirectory.body.data[0].adminCommissionRate), 12.5);

  const completedAppointmentCancellation = await request('/admin/appointments/2/status', {
    method: 'PATCH',
    headers: auth(adminToken),
    body: JSON.stringify({ status: 'cancelled' }),
  });
  assert.equal(completedAppointmentCancellation.response.status, 409);

  const invalidAppointmentTransition = await request('/admin/appointments/3/status', {
    method: 'PATCH',
    headers: auth(adminToken),
    body: JSON.stringify({ status: 'completed' }),
  });
  assert.equal(invalidAppointmentTransition.response.status, 409);

  const appointmentStatus = await request('/admin/appointments/3/status', {
    method: 'PATCH',
    headers: auth(adminToken),
    body: JSON.stringify({ status: 'cancelled' }),
  });
  assert.equal(appointmentStatus.response.status, 200);
  const patientNotices = await request('/patient/notifications', { headers: auth(seededPatientToken) });
  assert.ok(patientNotices.body.data.some((notification) => notification.data.appointmentId === 3 && notification.data.status === 'cancelled'));

  const disablePatient = await request(`/admin/users/${managedPatient.id}/status`, {
    method: 'PATCH',
    headers: auth(adminToken),
    body: JSON.stringify({ isActive: false }),
  });
  assert.equal(disablePatient.response.status, 200);
  assert.equal(disablePatient.body.data.isActive, false);
  const inactiveLogin = await login(managedPatient.email, 'StrongPass123!');
  assert.equal(inactiveLogin.status, 403);
  const inactiveRequest = await request('/patient/profile', { headers: auth(managedPatientToken) });
  assert.equal(inactiveRequest.response.status, 403);
  assert.equal(inactiveRequest.body.message, 'Account is inactive');

  const formData = new FormData();
  formData.append('brandName', 'Care Portal');
  formData.append('logo', new Blob([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' }), 'brand.png');
  const brandingResponse = await fetch(`${baseUrl}/admin/settings/branding`, {
    method: 'PUT',
    headers: auth(adminToken),
    body: formData,
  });
  const brandingBody = await brandingResponse.json();
  assert.equal(brandingResponse.status, 200);
  assert.equal(brandingBody.data.brandName, 'Care Portal');
  assert.ok(brandingBody.data.logoUrl);
  uploadedLogoPath = path.join(testDirectory, '..', 'uploads', 'branding', path.basename(brandingBody.data.logoUrl));

  const publicBranding = await request('/branding');
  assert.equal(publicBranding.body.data.brandName, 'Care Portal');
  const logoAsset = await fetch(`${origin}${brandingBody.data.logoUrl}`);
  assert.equal(logoAsset.status, 200);
});
