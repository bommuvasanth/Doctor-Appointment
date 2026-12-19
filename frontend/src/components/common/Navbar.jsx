import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { HeartPulse, Menu, X, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from './Button';
import api from '../../services/api';
import adminService from '../../services/adminService';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [branding, setBranding] = useState({ brandName: 'HealthCare', logoUrl: null });
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    adminService.getPublicBranding()
      .then(({ data }) => {
        if (active && data.success) setBranding(data.data);
      })
      .catch((error) => console.error('Failed to load public branding:', error));
    return () => { active = false; };
  }, []);

  const logoUrl = branding.logoUrl ? new URL(branding.logoUrl, api.defaults.baseURL).toString() : '';

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMobileMenuOpen(false);
  };

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
    { name: 'Doctors', path: '/doctors' },
    { name: 'Services', path: '/services' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <nav className="sticky top-0 z-50 border-b border-blue-100 bg-white/95 shadow-xs backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between gap-6">
          {/* Logo */}
          <Link to="/" className="flex shrink-0 items-center gap-3">
            {logoUrl ? (
              <img src={logoUrl} alt="" className="h-10 max-w-44 object-contain" />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-teal-600 shadow-sm">
                <HeartPulse className="h-5 w-5 text-white" />
              </div>
            )}
            <span className="whitespace-nowrap text-left text-2xl font-extrabold leading-none tracking-tight text-slate-950 sm:text-3xl">
              {branding.brandName}
            </span>
          </Link>

          {/* Desktop Navigation — cleanly ordered single row */}
          <div
            aria-label="Primary navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === '/'}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}
          </div>

          {/* Desktop Auth Buttons */}
          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            {isAuthenticated ? (
              <>
                <span className="max-w-[10rem] truncate text-sm font-medium text-slate-700">
                  {user?.fullName}
                </span>
                {user?.role === 'admin' && (
                  <Link
                    to="/admin/dashboard"
                    className="whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                  >
                    Go to Admin Portal
                  </Link>
                )}
                {user?.role === 'patient' && (
                  <Link
                    to="/patient/dashboard"
                    className="whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                  >
                    Go to Portal
                  </Link>
                )}
                {user?.role === 'doctor' && (
                  <Link
                    to={
                      user?.doctorProfile?.approvalStatus === 'pending'
                        ? '/doctor/pending-approval'
                        : user?.doctorProfile?.approvalStatus === 'rejected'
                          ? '/doctor/rejected'
                          : '/doctor/dashboard'
                    }
                    className="whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                  >
                    Go to Doctor Portal
                  </Link>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 border-slate-300 text-slate-800 hover:bg-slate-50"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="outline" size="sm" className="border-slate-300 px-4 text-slate-900 hover:bg-blue-50 hover:text-blue-700">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm" className="bg-blue-600 px-4 text-white hover:bg-blue-700">
                    Register
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="rounded-lg p-2 transition-all duration-200 hover:bg-slate-100 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 lg:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6 text-slate-700" />
            ) : (
              <Menu className="w-6 h-6 text-slate-700" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="animate-fade-up border-t border-slate-200 py-4 lg:hidden">
            <div className="rounded-2xl border border-teal-100 bg-teal-50/80 p-2 shadow-md shadow-teal-900/5">
              <div className="flex flex-col gap-1">
                {navLinks.map((link) => (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    end={link.path === '/'}
                    className={({ isActive }) => `flex min-h-12 items-center rounded-xl px-4 py-3 text-base font-semibold transition-all duration-200 ease-out hover:translate-x-1 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                      isActive
                        ? 'bg-teal-700 text-white shadow-md shadow-teal-900/15 ring-1 ring-teal-700 hover:bg-teal-800'
                        : 'text-slate-700 hover:bg-white hover:text-teal-800 hover:shadow-sm'
                    }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {link.name}
                  </NavLink>
                ))}
              </div>
              <div className="mt-2 border-t border-slate-200 pt-3">
                {isAuthenticated ? (
                  <>
                    <p className="text-sm text-slate-600 px-2 mb-3">
                      Welcome, {user?.fullName}
                    </p>
                    {user?.role === 'admin' && (
                      <Link
                        to="/admin/dashboard"
                        onClick={() => setMobileMenuOpen(false)}
                        className="mb-2 flex w-full items-center justify-center rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                      >
                        Go to Admin Portal
                      </Link>
                    )}
                    {user?.role === 'patient' && (
                      <Link
                        to="/patient/dashboard"
                        onClick={() => setMobileMenuOpen(false)}
                        className="mb-2 flex w-full items-center justify-center rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                      >
                        Go to Portal
                      </Link>
                    )}
                    {user?.role === 'doctor' && (
                      <Link
                        to={
                          user?.doctorProfile?.approvalStatus === 'pending'
                            ? '/doctor/pending-approval'
                            : user?.doctorProfile?.approvalStatus === 'rejected'
                              ? '/doctor/rejected'
                              : '/doctor/dashboard'
                        }
                        onClick={() => setMobileMenuOpen(false)}
                        className="mb-2 flex w-full items-center justify-center rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                      >
                        Go to Doctor Portal
                      </Link>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      fullWidth
                      onClick={handleLogout}
                      className="flex items-center justify-center space-x-2"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </Button>
                  </>
                ) : (
                  <div className="flex flex-col space-y-2">
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="outline" size="sm" fullWidth>
                        Login
                      </Button>
                    </Link>
                    <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="primary" size="sm" fullWidth>
                        Register
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
