import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loading from '../components/common/Loading';

// Determines the correct landing page for a doctor based on admin approval status.
function getDoctorHomePath(user) {
  const status = user?.doctorProfile?.approvalStatus;
  if (status === 'pending') return '/doctor/pending-approval';
  if (status === 'rejected') return '/doctor/rejected';
  return '/doctor/dashboard';
}

// Route guard that enforces login, role-based access (RBAC), and doctor approval status.
export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loading message="Checking authentication..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Check if user role is allowed
  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    // Redirect to appropriate dashboard based on actual role
    if (user?.role === 'patient') {
      return <Navigate to="/patient/dashboard" replace />;
    } else if (user?.role === 'doctor') {
      return <Navigate to={getDoctorHomePath(user)} replace />;
    } else if (user?.role === 'admin') {
      return <Navigate to="/admin/dashboard" replace />;
    }
    return <Navigate to="/" replace />;
  }

  // Prevent pending/rejected doctors from accessing the active doctor portal
  if (user?.role === 'doctor') {
    const status = user?.doctorProfile?.approvalStatus;
    const path = location.pathname;
    if (status === 'pending' && path !== '/doctor/pending-approval') {
      return <Navigate to="/doctor/pending-approval" replace />;
    }
    if (status === 'rejected' && path !== '/doctor/rejected') {
      return <Navigate to="/doctor/rejected" replace />;
    }
  }

  return children;
}
