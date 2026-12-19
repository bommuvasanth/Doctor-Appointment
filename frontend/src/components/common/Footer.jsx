import React from 'react';
import { HeartPulse, Phone, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-10 h-10 bg-teal-600 rounded-lg flex items-center justify-center">
                <HeartPulse className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-white">HealthCare</span>
            </div>
            <p className="text-sm text-slate-400">
              Find approved doctors, manage appointments, and keep care details in one place.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-sm hover:text-teal-400 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-sm hover:text-teal-400 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/doctors" className="text-sm hover:text-teal-400 transition-colors">
                  Our Doctors
                </Link>
              </li>
              <li>
                <Link to="/services" className="text-sm hover:text-teal-400 transition-colors">
                  Services
                </Link>
              </li>
            </ul>
          </div>

          {/* Services */}
          <div>
            <h3 className="text-white font-semibold mb-4">Services</h3>
            <ul className="space-y-2 text-sm">
              <li>Doctor directory</li>
              <li>Appointment booking</li>
              <li>Appointment management</li>
              <li>Appointment updates</li>
              <li>Prescription access</li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-4">Contact Us</h3>
            <ul className="space-y-3">
              <li className="flex items-start space-x-3">
                <MapPin className="w-5 h-5 text-teal-400 mt-0.5" />
                <a
                  className="text-sm hover:text-teal-400"
                  href="https://www.google.com/maps/search/?api=1&query=42%2C%20Anna%20Nagar%2C%20Madurai%2C%20Tamil%20Nadu%20625786%2C%20India"
                  target="_blank"
                  rel="noreferrer"
                >
                  42, Anna Nagar, Madurai, Tamil Nadu 625786, India
                </a>
              </li>
              <li className="flex items-center space-x-3">
                <Phone className="w-5 h-5 text-teal-400" />
                <a className="text-sm hover:text-teal-400" href="tel:+919856253647">+91 98562 53647</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-8 pt-8 text-center">
          <p className="text-sm text-slate-400">
            &copy; {new Date().getFullYear()} HealthCare. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
