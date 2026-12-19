import React from 'react';
import { Link } from 'react-router-dom';
import { XCircle, Mail, Phone, HeartPulse } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';

export default function RejectedPage() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center px-4 py-8">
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
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-10 h-10 text-red-600" />
          </div>

          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            Application Not Approved
          </h1>

          <p className="text-lg text-slate-600 mb-6">
            Dr. {user?.fullName}
          </p>

          <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
            <p className="text-slate-700 leading-relaxed">
              We regret to inform you that your doctor account application has not been approved at this time. 
              This decision was made after careful review of your submitted credentials and certificates.
            </p>
            {user?.doctorProfile?.rejectionReason && (
              <p className="mt-4 border-t border-red-200 pt-4 text-left text-slate-800">
                <strong>Reason:</strong> {user.doctorProfile.rejectionReason}
              </p>
            )}
          </div>

          <div className="space-y-4 mb-8">
            <div className="text-left">
              <h3 className="font-semibold text-slate-900 mb-3">What can you do?</h3>
              <ul className="space-y-2 text-slate-600">
                <li className="flex items-start space-x-2">
                  <span className="text-teal-600 mt-1">•</span>
                  <span>Contact our support team to understand the specific reasons for rejection</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-teal-600 mt-1">•</span>
                  <span>Update your credentials and documentation as needed</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-teal-600 mt-1">•</span>
                  <span>Reapply once you have addressed the issues</span>
                </li>
              </ul>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <h3 className="font-semibold text-slate-900 mb-3">Contact Support</h3>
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
