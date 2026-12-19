import React, { useState, useEffect } from 'react';
import { Upload, FileText, Trash2, FileDown } from 'lucide-react';
import DoctorLayout from '../../layouts/DoctorLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import doctorService from '../../services/doctorService';
import downloadBlob from '../../utils/downloadBlob';

export default function CertificatesPage() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    certificateName: '',
    file: null,
  });

  useEffect(() => {
    fetchCertificates();
  }, []);

  const fetchCertificates = async () => {
    try {
      setLoading(true);
      const response = await doctorService.getCertificates();
      if (response.data.success) {
        setCertificates(response.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch certificates:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        setError('Only PDF, JPG, and PNG files are allowed');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }
      setFormData(prev => ({ ...prev, file }));
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.file || !formData.certificateName) {
      setError('Please provide certificate name and file');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');

    try {
      const data = new FormData();
      data.append('certificate', formData.file);
      data.append('certificateName', formData.certificateName);

      const response = await doctorService.uploadCertificate(data);
      if (response.data.success) {
        setSuccess('Certificate uploaded successfully');
        setFormData({ certificateName: '', file: null });
        document.getElementById('file-input').value = '';
        fetchCertificates();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload certificate');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this certificate?')) return;

    try {
      await doctorService.deleteCertificate(id);
      setSuccess('Certificate deleted successfully');
      fetchCertificates();
    } catch (err) {
      setError('Failed to delete certificate');
    }
  };

  const handleDownload = async (certificate) => {
    try {
      const response = await doctorService.getCertificateFile(certificate.id);
      downloadBlob(response.data, certificate.certificateName);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Failed to download certificate');
    }
  };

  if (loading) return <Loading message="Loading certificates..." />;

  return (
    <DoctorLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Certificates</h1>
          <p className="text-slate-600 mt-1">Upload and manage your professional certificates</p>
        </div>

        {/* Upload Card */}
        <Card>
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Upload Certificate</h2>
          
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Certificate Name"
              value={formData.certificateName}
              onChange={(e) => setFormData(prev => ({ ...prev, certificateName: e.target.value }))}
              placeholder="e.g., MBBS Certificate"
              required
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Certificate File (PDF, JPG, PNG - Max 5MB)
              </label>
              <input
                id="file-input"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileChange}
                className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={uploading}
              fullWidth
              className="flex items-center justify-center space-x-2"
            >
              <Upload className="w-5 h-5" />
              <span>{uploading ? 'Uploading...' : 'Upload Certificate'}</span>
            </Button>
          </form>
        </Card>

        {/* Certificates List */}
        <Card>
          <h2 className="text-xl font-semibold text-slate-900 mb-4">My Certificates</h2>
          
          {certificates.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600">No certificates uploaded yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200"
                >
                  <div className="flex items-center space-x-3">
                    <FileText className="w-5 h-5 text-teal-600" />
                    <div>
                      <p className="font-medium text-slate-900">{cert.certificateName}</p>
                      <p className="text-sm text-slate-600">
                        {new Date(cert.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => handleDownload(cert)}
                      aria-label={`Download ${cert.certificateName}`}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                    >
                      <FileDown className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(cert.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DoctorLayout>
  );
}
