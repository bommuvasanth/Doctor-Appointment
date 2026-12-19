import React, { useState, useEffect } from 'react';
import { Plus, Calendar, Edit2, Trash2 } from 'lucide-react';
import DoctorLayout from '../../layouts/DoctorLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import { useAuth } from '../../context/AuthContext';
import doctorService from '../../services/doctorService';

export default function AvailabilityPage() {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    slotDate: '',
    startTime: '',
    endTime: '',
  });

  const isApproved = user?.doctorProfile?.approvalStatus === 'approved';

  useEffect(() => {
    fetchSlots();
  }, []);

  const fetchSlots = async () => {
    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];
      const response = await doctorService.getSlots({ fromDate: today });
      if (response.data.success) {
        setSlots(response.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch slots:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isApproved) {
      setError('Only approved doctors can manage availability');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    if (formData.slotDate < today) {
      setError('Cannot create slots for past dates');
      return;
    }

    if (formData.startTime >= formData.endTime) {
      setError('End time must be after start time');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      if (editingSlot) {
        await doctorService.updateSlot(editingSlot.id, formData);
        setSuccess('Slot updated successfully');
      } else {
        await doctorService.createSlot(formData);
        setSuccess('Slot created successfully');
      }
      setFormData({ slotDate: '', startTime: '', endTime: '' });
      setShowForm(false);
      setEditingSlot(null);
      fetchSlots();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save slot');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (slot) => {
    if (!isApproved) return;
    if (slot.isBooked) {
      setError('Cannot edit booked slots');
      return;
    }
    setEditingSlot(slot);
    setFormData({
      slotDate: slot.slotDate,
      startTime: slot.startTime.slice(0, 5),
      endTime: slot.endTime.slice(0, 5),
    });
    setShowForm(true);
  };

  const handleDelete = async (slot) => {
    if (!isApproved) return;
    if (slot.isBooked) {
      setError('Cannot delete booked slots');
      return;
    }
    if (!window.confirm('Delete this slot?')) return;

    try {
      await doctorService.deleteSlot(slot.id);
      setSuccess('Slot deleted successfully');
      fetchSlots();
    } catch (err) {
      setError('Failed to delete slot');
    }
  };

  if (loading) return <Loading message="Loading availability..." />;

  if (!isApproved) {
    return (
      <DoctorLayout>
        <div className="max-w-4xl mx-auto">
          <Card>
            <div className="text-center py-8">
              <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-slate-900 mb-2">
                Approval Required
              </h2>
              <p className="text-slate-600">
                You need to be approved before managing your availability
              </p>
            </div>
          </Card>
        </div>
      </DoctorLayout>
    );
  }

  return (
    <DoctorLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Availability</h1>
            <p className="text-slate-600 mt-1">Manage your consultation slots</p>
          </div>
          {!showForm && (
            <Button onClick={() => setShowForm(true)}>
              <Plus className="w-5 h-5 mr-2" />
              Add Slot
            </Button>
          )}
        </div>

        {success && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-800">
            {success}
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800">
            {error}
          </div>
        )}

        {showForm && (
          <Card>
            <h2 className="text-xl font-semibold text-slate-900 mb-4">
              {editingSlot ? 'Edit Slot' : 'New Slot'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Date"
                type="date"
                name="slotDate"
                value={formData.slotDate}
                onChange={handleChange}
                min={new Date().toISOString().split('T')[0]}
                required
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Start Time"
                  type="time"
                  name="startTime"
                  value={formData.startTime}
                  onChange={handleChange}
                  required
                />
                <Input
                  label="End Time"
                  type="time"
                  name="endTime"
                  value={formData.endTime}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="flex space-x-3">
                <Button type="submit" disabled={saving} fullWidth>
                  {saving ? 'Saving...' : editingSlot ? 'Update' : 'Create'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  fullWidth
                  onClick={() => {
                    setShowForm(false);
                    setEditingSlot(null);
                    setFormData({ slotDate: '', startTime: '', endTime: '' });
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        )}

        <Card>
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Your Slots</h2>
          {slots.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600">No availability slots created yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {slots.map((slot) => (
                <div
                  key={slot.id}
                  className={`flex items-center justify-between p-4 rounded-lg border ${
                    slot.isBooked 
                      ? 'bg-slate-50 border-slate-300' 
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      {new Date(slot.slotDate).toLocaleDateString('en-US', { 
                        weekday: 'short', 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </p>
                    <p className="text-sm text-slate-600">
                      {slot.startTime.slice(0, 5)} - {slot.endTime.slice(0, 5)}
                    </p>
                    {slot.isBooked && (
                      <span className="text-xs text-slate-500">Booked</span>
                    )}
                  </div>
                  {!slot.isBooked && (
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(slot)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                      >
                        <Edit2 className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(slot)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DoctorLayout>
  );
}
