import * as mockDB from '../mocks/mockData.js';
import { isAdminAppointmentTransitionAllowed } from '../utils/appointmentStatus.js';

const COMMISSION_SETTING = 'admin_commission_rate';
const BRANDING_SETTING = 'platform_name';
const DEFAULT_BRANDING = { brandName: 'HealthCare', logoUrl: null };
const MANAGED_ROLES = ['patient', 'doctor'];
const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'rejected', 'no_show'];

function getSetting(key) {
  return mockDB.findOne('appSettings', { key });
}

function setSetting(key, value, description) {
  const existing = getSetting(key);
  if (existing) return mockDB.update('appSettings', { id: existing.id }, { value, description });
  return mockDB.create('appSettings', { key, value, description });
}

function doctorApplication(profile) {
  const user = mockDB.findOne('users', { id: profile.userId });
  const certificates = mockDB.findAll('certificates', { doctorProfileId: profile.id })
    .map((certificate) => {
      const publicCertificate = { ...certificate };
      delete publicCertificate.documentUrl;
      return publicCertificate;
    });
  return {
    id: profile.id,
    fullName: profile.fullName || user?.fullName || '',
    email: user?.email || '',
    phone: profile.contactNumber || user?.phone || '',
    specialty: profile.specialty || profile.specialization || '',
    qualification: profile.qualification || '',
    experience: profile.experience || 0,
    biography: profile.biography || profile.about || '',
    consultationFee: profile.consultationFee || 0,
    approvalStatus: profile.approvalStatus,
    rejectionReason: profile.rejectionReason || null,
    certificates,
    createdAt: profile.createdAt,
  };
}

export async function getDoctorCertificateDocumentMock(doctorProfileId, certificateId) {
  const certificate = mockDB.findOne('certificates', {
    id: Number(certificateId),
    doctorProfileId: Number(doctorProfileId),
  });
  if (!certificate) throw new Error('Certificate not found');
  return { documentUrl: certificate.documentUrl };
}

export async function getAdminDashboardMock() {
  const users = mockDB.findAll('users');
  const doctors = mockDB.findAll('doctorProfiles');
  const appointments = mockDB.findAll('appointments');
  return {
    patients: users.filter((user) => user.role === 'patient').length,
    doctors: users.filter((user) => user.role === 'doctor').length,
    activeUsers: users.filter((user) => MANAGED_ROLES.includes(user.role) && user.isActive !== false).length,
    pendingDoctors: doctors.filter((doctor) => doctor.approvalStatus === 'pending').length,
    approvedDoctors: doctors.filter((doctor) => doctor.approvalStatus === 'approved').length,
    rejectedDoctors: doctors.filter((doctor) => doctor.approvalStatus === 'rejected').length,
    appointments: appointments.length,
    pendingAppointments: appointments.filter((appointment) => appointment.status === 'pending').length,
    completedAppointments: appointments.filter((appointment) => appointment.status === 'completed').length,
  };
}

export async function getDoctorApplicationsMock(status = 'pending') {
  return mockDB.findAll('doctorProfiles')
    .filter((profile) => status === 'all' || profile.approvalStatus === status)
    .map(doctorApplication)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function reviewDoctorApplicationMock(doctorProfileId, status, rejectionReason) {
  const profile = mockDB.findOne('doctorProfiles', { id: Number(doctorProfileId) });
  if (!profile) throw new Error('Doctor application not found');
  mockDB.update('doctorProfiles', { id: profile.id }, {
    approvalStatus: status,
    rejectionReason: status === 'rejected' ? rejectionReason.trim() : null,
  });
  mockDB.create('notifications', {
    userId: profile.userId,
    type: `doctor_application_${status}`,
    title: status === 'approved' ? 'Doctor application approved' : 'Doctor application rejected',
    message: status === 'approved'
      ? 'Your doctor application has been approved.'
      : `Your doctor application was rejected: ${rejectionReason.trim()}`,
    data: { doctorProfileId: profile.id, status },
    readAt: null,
  });
  return {
    id: profile.id,
    approvalStatus: status,
    rejectionReason: status === 'rejected' ? rejectionReason.trim() : null,
  };
}

export async function getManagedUsersMock() {
  return mockDB.findAll('users')
    .filter((user) => MANAGED_ROLES.includes(user.role))
    .map((user) => {
      const profile = user.role === 'doctor'
        ? mockDB.findOne('doctorProfiles', { userId: user.id })
        : null;
      return {
        id: user.id,
        fullName: user.fullName || profile?.fullName || user.email,
        email: user.email,
        phone: user.phone || profile?.contactNumber || '',
        role: user.role,
        isActive: user.isActive !== false,
        createdAt: user.createdAt,
        doctorProfile: profile ? {
          specialty: profile.specialty || profile.specialization || '',
          approvalStatus: profile.approvalStatus,
        } : null,
      };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function updateManagedUserStatusMock(userId, isActive) {
  const user = mockDB.findOne('users', { id: Number(userId) });
  if (!user || !MANAGED_ROLES.includes(user.role)) throw new Error('User not found');
  mockDB.update('users', { id: user.id }, { isActive });
  return {
    id: user.id,
    fullName: user.fullName || user.email,
    email: user.email,
    role: user.role,
    isActive,
  };
}

export async function getManagedAppointmentsMock(status) {
  return mockDB.findAll('appointments')
    .filter((appointment) => !status || status === 'all' || appointment.status === status)
    .map((appointment) => {
      const patient = mockDB.findOne('users', { id: appointment.patientId });
      const doctorProfile = mockDB.findOne('doctorProfiles', { id: appointment.doctorProfileId });
      const doctor = mockDB.findOne('users', { id: doctorProfile?.userId });
      return {
        id: appointment.id,
        scheduledDate: appointment.scheduledDate,
        startTime: appointment.startTime,
        endTime: appointment.endTime,
        status: appointment.status,
        patientNotes: appointment.patientNotes,
        consultationFee: appointment.consultationFeeSnapshot ?? doctorProfile?.consultationFee ?? 0,
        adminCommissionRate: appointment.adminCommissionRateSnapshot ?? doctorProfile?.adminCommissionRate ?? 0,
        patient: { id: patient?.id, fullName: patient?.fullName || patient?.email || 'Unknown', email: patient?.email || '' },
        doctor: {
          id: doctorProfile?.id,
          fullName: doctorProfile?.fullName || doctor?.fullName || doctor?.email || 'Unknown',
          specialty: doctorProfile?.specialty || doctorProfile?.specialization || '',
        },
      };
    })
    .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));
}

export async function updateManagedAppointmentStatusMock(appointmentId, status) {
  if (!APPOINTMENT_STATUSES.includes(status)) throw new Error('Invalid appointment status');
  const appointment = mockDB.findOne('appointments', { id: Number(appointmentId) });
  if (!appointment) throw new Error('Appointment not found');
  if (!isAdminAppointmentTransitionAllowed(appointment.status, status)) {
    throw new Error('Invalid appointment status transition');
  }
  mockDB.update('appointments', { id: appointment.id }, { status });
  const doctorProfile = mockDB.findOne('doctorProfiles', { id: appointment.doctorProfileId });
  const isConfirmed = status === 'confirmed';
  const isCompleted = status === 'completed';
  [appointment.patientId, doctorProfile?.userId].filter(Boolean).forEach((userId) => {
    mockDB.create('notifications', {
      userId,
      type: isConfirmed ? 'appointment_confirmed' : isCompleted ? 'appointment_completed' : 'appointment_status_updated',
      title: isConfirmed ? 'Appointment confirmed' : isCompleted ? 'Appointment completed' : 'Appointment status updated',
      message: isConfirmed
        ? `Your appointment for ${appointment.scheduledDate} at ${appointment.startTime} has been confirmed.`
        : isCompleted
          ? 'Your appointment has been marked as completed.'
          : `Your appointment status is now ${status.replace('_', ' ')}.`,
      data: { appointmentId: appointment.id, status },
      readAt: null,
    });
  });
  return { id: appointment.id, status };
}

export async function getAdminSettingsMock() {
  const commission = getSetting(COMMISSION_SETTING);
  const branding = getSetting(BRANDING_SETTING);
  return {
    commissionRate: commission ? Number(commission.value?.rate) : null,
    branding: {
      brandName: branding?.value?.label || DEFAULT_BRANDING.brandName,
      logoUrl: branding?.value?.logoUrl || null,
    },
  };
}

export async function getPublicBrandingMock() {
  return (await getAdminSettingsMock()).branding;
}

export async function updateCommissionRateMock(rate) {
  setSetting(
    COMMISSION_SETTING,
    { rate },
    'Platform commission percentage applied to future appointment bookings.',
  );
  return { commissionRate: rate };
}

export async function updateBrandingMock(brandName, logoUrl) {
  const current = getSetting(BRANDING_SETTING);
  const previousLogoUrl = current?.value?.logoUrl || null;
  const branding = {
    label: brandName?.trim() || current?.value?.label || DEFAULT_BRANDING.brandName,
    logoUrl: logoUrl || previousLogoUrl,
  };
  setSetting(BRANDING_SETTING, branding, 'Public application name and logo.');
  return {
    branding: { brandName: branding.label, logoUrl: branding.logoUrl },
    previousLogoUrl,
  };
}
