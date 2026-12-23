import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import ChatWidget from './components/common/ChatWidget';

// Public Pages
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import DoctorsPage from './pages/DoctorsPage';
import DoctorDetailsPage from './pages/DoctorDetailsPage';
import ServicesPage from './pages/ServicesPage';
import ContactPage from './pages/ContactPage';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Patient Pages
import PatientDashboard from './pages/patient/PatientDashboard';

// Doctor Pages
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import PendingApprovalPage from './pages/doctor/PendingApprovalPage';
import RejectedPage from './pages/doctor/RejectedPage';
import ProfilePage from './pages/doctor/ProfilePage';
import CertificatesPage from './pages/doctor/CertificatesPage';
import AvailabilityPage from './pages/doctor/AvailabilityPage';
import AppointmentsPage from './pages/doctor/AppointmentsPage';
import AppointmentDetailPage from './pages/doctor/AppointmentDetailPage';
import AddPrescriptionPage from './pages/doctor/AddPrescriptionPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';

// Fallback page displayed when a user navigates to an unknown URL.
function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 text-slate-700">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-slate-900 mb-2">404</h1>
        <p>Page not found.</p>
      </div>
    </div>
  );
}

// Root application component: wraps all routes in AuthProvider and mounts the global ChatWidget.
export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/doctors" element={<DoctorsPage />} />
        <Route path="/doctors/:id" element={<DoctorDetailsPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/contact" element={<ContactPage />} />
        
        {/* Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        
        {/* Patient Routes */}
        <Route
          path="/patient/dashboard"
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <PatientDashboard />
            </ProtectedRoute>
          }
        />
        
        {/* Doctor Routes */}
        <Route
          path="/doctor/dashboard"
          element={
            <ProtectedRoute allowedRoles={['doctor']}>
              <DoctorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/profile"
          element={
            <ProtectedRoute allowedRoles={['doctor']}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/certificates"
          element={
            <ProtectedRoute allowedRoles={['doctor']}>
              <CertificatesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/availability"
          element={
            <ProtectedRoute allowedRoles={['doctor']}>
              <AvailabilityPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/appointments"
          element={
            <ProtectedRoute allowedRoles={['doctor']}>
              <AppointmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/appointments/:id"
          element={
            <ProtectedRoute allowedRoles={['doctor']}>
              <AppointmentDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/appointments/:id/prescription"
          element={
            <ProtectedRoute allowedRoles={['doctor']}>
              <AddPrescriptionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/pending-approval"
          element={
            <ProtectedRoute allowedRoles={['doctor']}>
              <PendingApprovalPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/rejected"
          element={
            <ProtectedRoute allowedRoles={['doctor']}>
              <RejectedPage />
            </ProtectedRoute>
          }
        />
        
        {/* Admin Routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        
        {/* 404 Route */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <ChatWidget />
    </AuthProvider>
  );
}
