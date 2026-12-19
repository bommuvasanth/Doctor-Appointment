import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';
import DoctorLayout from '../../layouts/DoctorLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Textarea from '../../components/common/Textarea';
import Button from '../../components/common/Button';
import doctorService from '../../services/doctorService';

export default function AddPrescriptionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [medications, setMedications] = useState([
    { name: '', dosage: '', frequency: '', duration: '' }
  ]);
  const [instructions, setInstructions] = useState('');

  const handleAddMedication = () => {
    setMedications([...medications, { name: '', dosage: '', frequency: '', duration: '' }]);
  };

  const handleRemoveMedication = (index) => {
    setMedications(medications.filter((_, i) => i !== index));
  };

  const handleMedicationChange = (index, field, value) => {
    const updated = medications.map((med, i) => 
      i === index ? { ...med, [field]: value } : med
    );
    setMedications(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate medications
    const validMedications = medications.filter(m => m.name && m.dosage);
    if (validMedications.length === 0) {
      setError('Please add at least one medication with name and dosage');
      return;
    }

    setSaving(true);

    try {
      const data = {
        medications: validMedications,
        instructions: instructions || null,
      };

      const response = await doctorService.createPrescription(id, data);
      if (response.data.success) {
        navigate(`/doctor/appointments/${id}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create prescription');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DoctorLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <button
          onClick={() => navigate(`/doctor/appointments/${id}`)}
          className="flex items-center space-x-2 text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Appointment</span>
        </button>

        <div>
          <h1 className="text-3xl font-bold text-slate-900">Add Prescription</h1>
          <p className="text-slate-600 mt-1">Create a prescription for this appointment</p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Medications */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-slate-900">Medications</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddMedication}
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Medicine
              </Button>
            </div>

            <div className="space-y-4">
              {medications.map((med, index) => (
                <div key={index} className="p-4 bg-slate-50 rounded-lg space-y-3">
                  <div className="flex items-start justify-between">
                    <p className="font-medium text-slate-900">Medicine {index + 1}</p>
                    {medications.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMedication(index)}
                        className="text-red-600 hover:bg-red-50 p-1 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <Input
                    label="Medicine Name"
                    value={med.name}
                    onChange={(e) => handleMedicationChange(index, 'name', e.target.value)}
                    placeholder="e.g., Paracetamol"
                    required
                  />

                  <Input
                    label="Dosage"
                    value={med.dosage}
                    onChange={(e) => handleMedicationChange(index, 'dosage', e.target.value)}
                    placeholder="e.g., 500mg"
                    required
                  />

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      label="Frequency (Optional)"
                      value={med.frequency}
                      onChange={(e) => handleMedicationChange(index, 'frequency', e.target.value)}
                      placeholder="e.g., Twice daily"
                    />

                    <Input
                      label="Duration (Optional)"
                      value={med.duration}
                      onChange={(e) => handleMedicationChange(index, 'duration', e.target.value)}
                      placeholder="e.g., 7 days"
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Instructions */}
          <Card>
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Additional Instructions</h2>
            <Textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={5}
              placeholder="Add any additional instructions or notes for the patient..."
            />
          </Card>

          {/* Submit */}
          <div className="flex space-x-3">
            <Button type="submit" disabled={saving} fullWidth>
              {saving ? 'Creating Prescription...' : 'Create Prescription'}
            </Button>
            <Button
              type="button"
              variant="outline"
              fullWidth
              onClick={() => navigate(`/doctor/appointments/${id}`)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </DoctorLayout>
  );
}
