import api from './api';

export const doctorService = {
  // Dashboard
  getDashboard: () => api.get('/doctor/dashboard'),
  
  // Profile
  getProfile: () => api.get('/doctor/profile'),
  updateProfile: (data) => api.put('/doctor/profile', data),
  
  // Certificates
  getCertificates: () => api.get('/doctor/certificates'),
  getCertificateFile: (id) => api.get(`/doctor/certificates/${id}/file`, { responseType: 'blob' }),
  uploadCertificate: (formData) => api.post('/doctor/certificates', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteCertificate: (id) => api.delete(`/doctor/certificates/${id}`),
  
  // Availability
  getSlots: (params) => api.get('/doctor/availability', { params }),
  createSlot: (data) => api.post('/doctor/availability', data),
  updateSlot: (id, data) => api.put(`/doctor/availability/${id}`, data),
  deleteSlot: (id) => api.delete(`/doctor/availability/${id}`),
  
  // Appointments
  getAppointments: (params) => api.get('/doctor/appointments', { params }),
  getAppointmentById: (id) => api.get(`/doctor/appointments/${id}`),
  updateAppointmentStatus: (id, status) => api.patch(`/doctor/appointments/${id}/status`, { status }),
  
  // Prescriptions
  createPrescription: (appointmentId, data) => api.post(`/doctor/appointments/${appointmentId}/prescription`, data),
  getPrescription: (appointmentId) => api.get(`/doctor/appointments/${appointmentId}/prescription`),
};

export default doctorService;
