import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import DoctorSidebar from '../components/doctor/DoctorSidebar';
import { useAuth } from '../context/AuthContext';

export default function DoctorLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();

  return (
    <div className="doctor-portal-font min-h-screen bg-[#ebf3fc] text-slate-950">
      <DoctorSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      <div className="lg:pl-72">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-blue-200/80 bg-white/95 shadow-xs backdrop-blur-md">
          <div className="flex items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open doctor navigation"
              className="rounded-xl p-2 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 lg:hidden"
            >
              <Menu className="w-6 h-6 text-slate-900" />
            </button>
            <div className="flex-1 lg:flex-none">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Doctor Portal</h1>
            </div>
            <div className="hidden rounded-full bg-blue-50 px-3.5 py-1.5 text-sm font-semibold text-blue-800 sm:block">
              Dr. {user?.fullName}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
