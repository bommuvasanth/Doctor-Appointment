import api from './api';

export const adminService = {
  getDashboard: () => api.get('/admin/dashboard'),
  getDoctorApplications: (params) => api.get('/admin/doctors', { params }),
  getDoctorCertificateFile: (doctorProfileId, certificateId) => api.get(
    `/admin/doctors/${doctorProfileId}/certificates/${certificateId}/file`,
    { responseType: 'blob' },
  ),
  reviewDoctor: (id, data) => api.patch(`/admin/doctors/${id}/review`, data),
  getUsers: () => api.get('/admin/users'),
  updateUserStatus: (id, isActive) => api.patch(`/admin/users/${id}/status`, { isActive }),
  getAppointments: (params) => api.get('/admin/appointments', { params }),
  updateAppointmentStatus: (id, status) => api.patch(`/admin/appointments/${id}/status`, { status }),
  getSettings: () => api.get('/admin/settings'),
  updateCommissionRate: (rate) => api.put('/admin/settings/commission', { rate }),
  updateBranding: (formData) => api.put('/admin/settings/branding', formData),
  getPublicBranding: () => api.get('/branding'),
};

export default adminService;
