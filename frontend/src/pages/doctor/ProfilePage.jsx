import React, { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import DoctorLayout from '../../layouts/DoctorLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Textarea from '../../components/common/Textarea';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import doctorService from '../../services/doctorService';

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({
    specialty: '',
    qualification: '',
    experience: '',
    consultationFee: '',
    biography: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await doctorService.getProfile();
      if (response.data.success) {
        const profileData = response.data.data.profile;
        setProfile(response.data.data);
        setFormData({
          specialty: profileData.specialty || '',
          qualification: profileData.qualification || '',
          experience: profileData.experience || '',
          consultationFee: profileData.consultationFee || '',
          biography: profileData.biography || '',
        });
      }
    } catch (err) {
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const response = await doctorService.updateProfile(formData);
      if (response.data.success) {
        setSuccess('Profile updated successfully');
        fetchProfile();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading message="Loading profile..." />;

  return (
    <DoctorLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">My Profile</h1>
          <p className="text-slate-600 mt-1">Manage your professional information</p>
        </div>

        {/* Basic Info Card */}
        <Card>
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Basic Information</h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-slate-600">Full Name</p>
              <p className="text-slate-900 font-medium">{profile?.fullName}</p>
            </div>
            <div>
              <p className="text-sm text-slate-600">Email</p>
              <p className="text-slate-900 font-medium">{profile?.email}</p>
            </div>
            <div>
              <p className="text-sm text-slate-600">Phone</p>
              <p className="text-slate-900 font-medium">{profile?.phone}</p>
            </div>
            <div>
              <p className="text-sm text-slate-600">Approval Status</p>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                profile?.profile?.approvalStatus === 'approved' 
                  ? 'bg-green-100 text-green-800'
                  : profile?.profile?.approvalStatus === 'rejected'
                  ? 'bg-red-100 text-red-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {profile?.profile?.approvalStatus}
              </span>
            </div>
          </div>
        </Card>

        {/* Professional Info Card */}
        <Card>
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Professional Information</h2>
          
          {success && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-800">
              {success}
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Specialization"
              name="specialty"
              value={formData.specialty}
              onChange={handleChange}
              required
              placeholder="e.g., Cardiologist"
            />

            <Input
              label="Qualification"
              name="qualification"
              value={formData.qualification}
              onChange={handleChange}
              placeholder="e.g., MBBS, MD"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="Experience (years)"
                type="number"
                name="experience"
                value={formData.experience}
                onChange={handleChange}
                min="0"
                max="100"
              />

              <Input
                label="Consultation Fee (₹)"
                type="number"
                name="consultationFee"
                value={formData.consultationFee}
                onChange={handleChange}
                min="0"
                required
              />
            </div>

            <Textarea
              label="Biography"
              name="biography"
              value={formData.biography}
              onChange={handleChange}
              rows={5}
              placeholder="Tell patients about your experience and expertise..."
            />

            <Button
              type="submit"
              disabled={saving}
              fullWidth
              className="flex items-center justify-center space-x-2"
            >
              <Save className="w-5 h-5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </Button>
          </form>
        </Card>
      </div>
    </DoctorLayout>
  );
}
