import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

// React Context that manages the logged-in user, JWT token, and auth actions across the app.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));

  // Sync the Authorization header and fetch the current user whenever the token changes.
  useEffect(() => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchCurrentUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  // Fetches the logged-in user profile from /api/auth/me; logs out if the token is invalid.
  const fetchCurrentUser = async () => {
    try {
      const response = await api.get('/auth/me');
      if (response.data.success) {
        setUser(response.data.data.user);
      }
    } catch (error) {
      console.error('Failed to fetch user:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  // Authenticates the user, saves the JWT to localStorage, and sets the default auth header.
  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    if (response.data.success) {
      const { token, user } = response.data.data;
      localStorage.setItem('token', token);
      setToken(token);
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(user);
      return user;
    }
    throw new Error(response.data.message || 'Login failed');
  };

  // Registers a new patient account.
  const registerPatient = async (data) => {
    const response = await api.post('/auth/register/patient', data);
    if (response.data.success) {
      return response.data;
    }
    throw new Error(response.data.message || 'Registration failed');
  };

  // Registers a new doctor account with multipart FormData (photo and certificate uploads).
  const registerDoctor = async (data) => {
    const response = await api.post('/auth/register/doctor', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    if (response.data.success) {
      return response.data;
    }
    throw new Error(response.data.message || 'Registration failed');
  };

  // Clears stored token, user state, and default Authorization header.
  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    delete api.defaults.headers.common['Authorization'];
  };

  const updateUser = (updates) => {
    setUser((currentUser) => currentUser ? { ...currentUser, ...updates } : currentUser);
  };

  const value = {
    user,
    loading,
    login,
    logout,
    updateUser,
    registerPatient,
    registerDoctor,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
