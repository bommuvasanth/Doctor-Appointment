import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Mail, Phone, HeartPulse } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';

export default function PendingApprovalPage() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-white to-orange-50 flex items-center justify-center px-4 py-8">
      <div className="max-w-2xl w-full">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center space-x-2">
            <div className="w-12 h-12 bg-teal-600 rounded-xl flex items-center justify-center">
              <HeartPulse className="w-7 h-7 text-white" />
            </div>
            <span className="text-2xl font-bold text-slate-900">HealthCare</span>
          </Link>
        </div>

        <Card className="text-center">
          <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Clock className="w-10 h-10 text-yellow-600" />
          </div>

          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            Account Pending Approval
          </h1>

          <p className="text-lg text-slate-600 mb-6">
            Thank you for registering, Dr. {user?.fullName}!
          </p>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-6">
            <p className="text-slate-700 leading-relaxed">
              Your doctor account is currently under review by our admin team. 
              This process typically takes 1-2 business days. We'll review your credentials 
              and certificates to ensure the highest quality of care for our patients.
            </p>
          </div>

          <div className="space-y-4 mb-8">
            <div className="text-left">
              <h3 className="font-semibold text-slate-900 mb-3">What happens next?</h3>
              <ul className="space-y-2 text-slate-600">
                <li className="flex items-start space-x-2">
                  <span className="text-teal-600 mt-1">•</span>
                  <span>Our admin team will verify your qualifications and certificates</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-teal-600 mt-1">•</span>
                  <span>You'll receive an email notification once your account is approved</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-teal-600 mt-1">•</span>
                  <span>After approval, you can start managing appointments and patients</span>
                </li>
              </ul>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <h3 className="font-semibold text-slate-900 mb-3">Need help?</h3>
              <div className="space-y-2 text-sm text-slate-600">
                <div className="flex items-center justify-center space-x-2">
                  <Mail className="w-4 h-4 text-teal-600" />
                  <span>Email: support@healthcare.com</span>
                </div>
                <div className="flex items-center justify-center space-x-2">
                  <Phone className="w-4 h-4 text-teal-600" />
                  <span>Phone: +91 98562 53647</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/">
              <Button variant="outline">
                Back to Home
              </Button>
            </Link>
            <Button variant="secondary" onClick={logout}>
              Logout
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
