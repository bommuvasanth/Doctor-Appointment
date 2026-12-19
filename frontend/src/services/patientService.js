import api from './api';

export const patientService = {
  getDoctors: (params) => api.get('/doctors', { params }),
  getDoctor: (id) => api.get(`/doctors/${id}`),
  getAvailableSlots: (id, params) => api.get(`/doctors/${id}/availability`, { params }),
  getProfile: () => api.get('/patient/profile'),
  updateProfile: (data) => api.put('/patient/profile', data),
  getAppointments: () => api.get('/patient/appointments'),
  bookAppointment: (data) => api.post('/patient/appointments', data),
  cancelAppointment: (id) => api.post(`/patient/appointments/${id}/cancel`),
  getRescheduleSuggestion: (id) => api.get(`/patient/appointments/${id}/reschedule-suggestion`),
  rescheduleAppointment: (id, data) => api.post(`/patient/appointments/${id}/reschedule`, data),
  getPrescriptions: () => api.get('/patient/prescriptions'),
  getNotifications: () => api.get('/patient/notifications'),
  markNotificationRead: (id) => api.patch(`/patient/notifications/${id}/read`),
  markAllNotificationsRead: () => api.patch('/patient/notifications/read-all'),
};

export default patientService;
