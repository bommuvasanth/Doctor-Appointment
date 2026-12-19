import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, HeartPulse, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Textarea from '../../components/common/Textarea';

export default function RegisterPage() {
  const [userType, setUserType] = useState('patient'); // 'patient' or 'doctor'
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    // Doctor-specific fields
    specialization: '',
    qualification: '',
    experience: '',
    consultationFee: '',
    bio: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [profileImagePreview, setProfileImagePreview] = useState('');
  const [profileImageError, setProfileImageError] = useState('');
  const [certificateFile, setCertificateFile] = useState(null);
  const [certificateFileError, setCertificateFileError] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const { registerPatient, registerDoctor } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!profileImage) {
      setProfileImagePreview('');
      return undefined;
    }

    const previewUrl = URL.createObjectURL(profileImage);
    setProfileImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [profileImage]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (apiError) setApiError('');
  };

  const handleProfileImageChange = (event) => {
    const file = event.target.files?.[0] || null;
    setProfileImageError('');
    if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setProfileImage(null);
      setProfileImageError('Choose a JPEG, PNG, or WebP image.');
      event.target.value = '';
      return;
    }
    if (file && file.size > 2 * 1024 * 1024) {
      setProfileImage(null);
      setProfileImageError('Profile photos must be 2 MB or smaller.');
      event.target.value = '';
      return;
    }
    setProfileImage(file);
  };

  const handleCertificateFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setCertificateFileError('');
    if (file && !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      setCertificateFile(null);
      setCertificateFileError('Choose a PDF, JPEG, or PNG certificate.');
      event.target.value = '';
      return;
    }
    if (file && file.size > 5 * 1024 * 1024) {
      setCertificateFile(null);
      setCertificateFileError('Certificates must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }
    setCertificateFile(file);
  };

  const validateForm = () => {
    const newErrors = {};
    if (userType === 'doctor' && profileImageError) newErrors.profileImage = profileImageError;
    if (userType === 'doctor' && certificateFileError) newErrors.certificate = certificateFileError;

    // Common validations
    if (!formData.name.trim() || formData.name.length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.phone.trim() || formData.phone.length < 10) {
      newErrors.phone = 'Phone number must be at least 10 characters';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(formData.password)) {
      newErrors.password = 'Password must contain uppercase, lowercase, number, and special character';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // Doctor-specific validations
    if (userType === 'doctor') {
      if (!formData.specialization.trim() || formData.specialization.length < 2) {
        newErrors.specialization = 'Specialization is required';
      }

      if (!formData.qualification.trim()) {
        newErrors.qualification = 'Qualification is required';
      }

      if (!formData.experience) {
        newErrors.experience = 'Experience is required';
      } else if (isNaN(formData.experience) || formData.experience < 0 || formData.experience > 100) {
        newErrors.experience = 'Experience must be between 0 and 100 years';
      }

      if (!formData.consultationFee) {
        newErrors.consultationFee = 'Consultation fee is required';
      } else if (isNaN(formData.consultationFee) || formData.consultationFee < 0) {
        newErrors.consultationFee = 'Consultation fee must be a positive number';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    setSuccessMessage('');

    if (!validateForm()) return;

    setLoading(true);

    try {
      if (userType === 'patient') {
        await registerPatient({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
        });
        setSuccessMessage('Registration successful! Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        const doctorData = new FormData();
        doctorData.append('name', formData.name);
        doctorData.append('email', formData.email);
        doctorData.append('phone', formData.phone);
        doctorData.append('password', formData.password);
        doctorData.append('specialization', formData.specialization);
        doctorData.append('qualification', formData.qualification);
        doctorData.append('experience', String(Number(formData.experience)));
        doctorData.append('consultationFee', String(Number(formData.consultationFee)));
        if (formData.bio) doctorData.append('bio', formData.bio);
        if (profileImage) doctorData.append('profileImage', profileImage);
        if (certificateFile) {
          doctorData.append('certificate', certificateFile);
          doctorData.append('certificateName', certificateFile.name);
        }
        await registerDoctor(doctorData);
        setSuccessMessage(`Registration successful! ${certificateFile ? 'Your account and certificate are' : 'Your account is'} pending approval. Redirecting to login...`);
        setTimeout(() => navigate('/login'), 3000);
      }
    } catch (error) {
      console.error('Registration error:', error);
      setApiError(
        error.response?.data?.message || 
        error.message || 
        'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="doctor-portal-font min-h-screen bg-[#ebf3fc] py-12 px-4 sm:px-6">
      <div className="mx-auto max-w-2xl">
        {/* Logo */}
        <div className="mb-8 text-center">
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 shadow-md shadow-blue-200">
              <HeartPulse className="h-7 w-7 text-white" />
            </div>
            <span className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">HealthCare</span>
          </Link>
        </div>

        {/* Registration Card */}
        <div className="rounded-3xl border border-blue-200/80 bg-white p-8 shadow-xl shadow-blue-900/5 sm:p-10">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
            Get Started
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Create Account</h1>
          <p className="mt-2 mb-7 text-base text-slate-600">Join our healthcare platform as a patient or verified doctor.</p>

          {/* User Type Selection */}
          <div className="mb-7 grid grid-cols-1 gap-3 rounded-2xl bg-blue-50/80 p-1.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setUserType('patient')}
              className={`rounded-xl px-4 py-3 text-base font-bold transition-all ${
                userType === 'patient'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                  : 'text-slate-700 hover:bg-white hover:text-blue-700'
              }`}
            >
              Register as Patient
            </button>
            <button
              type="button"
              onClick={() => setUserType('doctor')}
              className={`rounded-xl px-4 py-3 text-base font-bold transition-all ${
                userType === 'doctor'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                  : 'text-slate-700 hover:bg-white hover:text-blue-700'
              }`}
            >
              Register as Doctor
            </button>
          </div>

          {/* Success Message */}
          {successMessage && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start space-x-3">
              <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-green-800">{successMessage}</p>
            </div>
          )}

          {/* API Error */}
          {apiError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-800">{apiError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Common Fields */}
            <Input
              label="Full Name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              error={errors.name}
              placeholder="Enter your full name"
            />

            <Input
              label="Email Address"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              error={errors.email}
              placeholder="Enter your email"
            />

            <Input
              label="Phone Number"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              error={errors.phone}
              placeholder="Enter your phone number"
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`w-full px-4 py-2 pr-12 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                    errors.password ? 'border-red-500 focus:ring-red-500' : ''
                  }`}
                  placeholder="Create a password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={`w-full px-4 py-2 pr-12 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent ${
                    errors.confirmPassword ? 'border-red-500 focus:ring-red-500' : ''
                  }`}
                  placeholder="Confirm your password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>
              )}
            </div>

            {/* Doctor-Specific Fields */}
            {userType === 'doctor' && (
              <>
                <div className="border-t border-slate-200 pt-5 mt-5">
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">
                    Professional Information
                  </h3>
                </div>

                <Input
                  label="Specialization"
                  type="text"
                  name="specialization"
                  value={formData.specialization}
                  onChange={handleChange}
                  error={errors.specialization}
                  placeholder="e.g., Cardiologist, Pediatrician"
                />

                <Input
                  label="Qualification"
                  type="text"
                  name="qualification"
                  value={formData.qualification}
                  onChange={handleChange}
                  error={errors.qualification}
                  placeholder="e.g., MBBS, MD"
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Input
                    label="Experience (years)"
                    type="number"
                    name="experience"
                    value={formData.experience}
                    onChange={handleChange}
                    error={errors.experience}
                    placeholder="0"
                    min="0"
                    max="100"
                  />

                  <Input
                    label="Consultation Fee (₹)"
                    type="number"
                    name="consultationFee"
                    value={formData.consultationFee}
                    onChange={handleChange}
                    error={errors.consultationFee}
                    placeholder="0"
                    min="0"
                  />
                </div>

                <Textarea
                  label="Bio (Optional)"
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  error={errors.bio}
                  placeholder="Tell us about yourself and your experience..."
                  rows={4}
                />

                <div>
                  <label htmlFor="doctor-profile-image" className="mb-2 block text-sm font-medium text-slate-700">
                    Profile photo (optional)
                  </label>
                  <input
                    id="doctor-profile-image"
                    name="profileImage"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleProfileImageChange}
                    className="block w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-700 file:mr-4 file:rounded-md file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:font-semibold file:text-teal-800"
                    aria-describedby="doctor-profile-image-help"
                  />
                  <p id="doctor-profile-image-help" className="mt-1 text-sm text-slate-500">
                    JPEG, PNG, or WebP; maximum 2 MB.
                  </p>
                  {profileImageError && (
                    <p role="alert" className="mt-1 text-sm text-red-600">{profileImageError}</p>
                  )}
                  {profileImagePreview && (
                    <img
                      src={profileImagePreview}
                      alt="Selected doctor profile preview"
                      className="mt-3 h-24 w-24 rounded-xl object-cover"
                    />
                  )}
                </div>

                <div>
                  <label htmlFor="doctor-certificate" className="mb-2 block text-sm font-medium text-slate-700">
                    Professional certificate (optional)
                  </label>
                  <input
                    id="doctor-certificate"
                    name="certificate"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleCertificateFileChange}
                    className="block w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-700 file:mr-4 file:rounded-md file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:font-semibold file:text-teal-800"
                    aria-describedby="doctor-certificate-help"
                  />
                  <p id="doctor-certificate-help" className="mt-1 text-sm text-slate-500">
                    PDF, JPEG, or PNG; maximum 5 MB. You can also add certificates after registration.
                  </p>
                  {certificateFileError && (
                    <p role="alert" className="mt-1 text-sm text-red-600">{certificateFileError}</p>
                  )}
                  {certificateFile && (
                    <p className="mt-1 text-sm text-slate-600">Selected: {certificateFile.name}</p>
                  )}
                </div>
              </>
            )}

            <Button
              type="submit"
              fullWidth
              size="lg"
              disabled={loading}
              className="mt-6 bg-blue-600 text-base font-bold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center">
            <p className="text-base text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-800 hover:underline">
                Sign in here
              </Link>
            </p>
          </div>
        </div>

        {/* Back to Home */}
        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center rounded-xl bg-white px-5 py-2.5 text-base font-semibold text-blue-700 shadow-xs ring-1 ring-blue-200/80 transition hover:bg-blue-50"
          >
            ← Return to home page
          </Link>
        </div>
      </div>
    </div>
  );
}
