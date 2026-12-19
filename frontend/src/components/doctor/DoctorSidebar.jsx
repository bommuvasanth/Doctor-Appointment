import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  User, 
  FileText, 
  Calendar, 
  Stethoscope,
  LogOut,
  HeartPulse,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function DoctorSidebar({ isOpen, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/doctor/dashboard' },
    { icon: User, label: 'My Profile', path: '/doctor/profile' },
    { icon: FileText, label: 'Certificates', path: '/doctor/certificates' },
    { icon: Calendar, label: 'Availability', path: '/doctor/availability' },
    { icon: Stethoscope, label: 'Appointments', path: '/doctor/appointments' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`
          fixed top-0 left-0 z-50 h-full w-72 bg-white border-r border-blue-200/80 shadow-sm
          transform transition-transform duration-300 ease-in-out lg:translate-x-0
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-5 border-b border-blue-100">
            <Link to="/" className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 shadow-md shadow-blue-200">
                <HeartPulse className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="block text-xl font-extrabold leading-none tracking-tight text-slate-950">HealthCare</span>
                <span className="mt-1 block text-xs font-medium text-blue-700">Doctor Portal</span>
              </div>
            </Link>
            <button 
              onClick={onClose}
              className="lg:hidden p-2 rounded-lg hover:bg-blue-50"
              aria-label="Close doctor navigation"
            >
              <X className="w-5 h-5 text-slate-700" />
            </button>
          </div>

          {/* Navigation — Single Blue Color */}
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            <p className="mb-1 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Navigation
            </p>
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={`
                  group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600
                  ${isActive(item.path)
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-200/70'
                    : 'text-slate-900 hover:bg-blue-50 hover:text-blue-700'
                  }
                `}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                    isActive(item.path)
                      ? 'bg-white/20 text-white'
                      : 'bg-blue-50 text-blue-600 group-hover:bg-blue-100'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                </span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          {/* Bottom Actions */}
          <div className="space-y-2 p-4 border-t border-blue-100">
            <Link
              to="/"
              onClick={onClose}
              className="flex w-full items-center justify-center rounded-xl bg-blue-50 px-3.5 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              ← Return to home page
            </Link>
            <button
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <LogOut className="w-4 h-4" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
