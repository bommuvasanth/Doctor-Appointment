import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Calendar, Search, Stethoscope } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import DoctorPortrait from '../components/doctor/DoctorPortrait';
import patientService from '../services/patientService';
import { formatCurrency } from '../utils/currency';
import { formatDoctorName } from '../utils/formatDoctorName';
import useScrollReveal from '../hooks/useScrollReveal';

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    patientService.getDoctors()
      .then(({ data }) => {
        if (!data.success) throw new Error('The doctor directory request was not successful.');
        if (active) setDoctors(data.data);
      })
      .catch(() => {
        if (active) setError('Unable to load doctors. Please try again later.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const specialties = useMemo(
    () => ['all', ...new Set(doctors.map((doctor) => doctor.specialty).filter(Boolean))],
    [doctors],
  );
  const filteredDoctors = doctors.filter((doctor) => {
    const search = searchTerm.trim().toLowerCase();
    const matchesSearch = `${doctor.fullName} ${doctor.specialty}`.toLowerCase().includes(search);
    return matchesSearch && (selectedSpecialty === 'all' || doctor.specialty === selectedSpecialty);
  });

  useScrollReveal(`${loading}-${error}-${filteredDoctors.map((doctor) => doctor.id).join(',')}`);

  return (
    <div className="doctor-portal-font min-h-screen bg-[#ebf3fc]">
      <Navbar />

      <section className="relative isolate overflow-hidden bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 py-14 text-white sm:py-20">
        <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center" data-reveal>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-blue-100">
              <Stethoscope className="h-4 w-4" /> Doctor directory
            </p>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Find a doctor who fits your needs</h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
              Explore approved doctor profiles, compare specialties and consultation fees, then check available appointment times.
            </p>
          </div>

          <div className="mx-auto mt-9 max-w-3xl rounded-2xl bg-white p-3 shadow-xl shadow-black/20 sm:p-4" data-reveal style={{ transitionDelay: '100ms' }}>
            <label className="relative block">
              <span className="sr-only">Search doctors by name or specialty</span>
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by doctor or specialty"
                className="min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-12 pr-4 text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />
            </label>
            {specialties.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-2" aria-label="Filter by specialty">
                {specialties.map((specialty) => (
                  <button
                    key={specialty}
                    type="button"
                    aria-pressed={selectedSpecialty === specialty}
                    onClick={() => setSelectedSpecialty(specialty)}
                    className={`min-h-10 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                      selectedSpecialty === specialty
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-blue-500 hover:text-blue-800'
                    }`}
                  >
                    {specialty === 'all' ? 'All specialties' : specialty}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-center text-red-700">{error}</p>}

        {!error && loading && (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading doctor profiles">
            {[0, 1, 2].map((item) => (
              <div key={item} className="animate-pulse rounded-2xl border border-slate-200 p-6">
                <div className="h-5 w-2/3 rounded bg-slate-200" />
                <div className="mt-3 h-4 w-1/3 rounded bg-slate-100" />
                <div className="mt-8 space-y-3">
                  <div className="h-4 rounded bg-slate-100" />
                  <div className="h-4 w-4/5 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!error && !loading && (
          <>
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-blue-700">Browse our directory</p>
                <h2 className="mt-1 text-2xl font-bold text-slate-950">Available doctors</h2>
              </div>
              <p className="text-sm text-slate-600" aria-live="polite">
                {filteredDoctors.length} {filteredDoctors.length === 1 ? 'doctor' : 'doctors'} found
              </p>
            </div>

            {filteredDoctors.length ? (
              <div className="grid gap-5 pb-8 md:grid-cols-2 lg:grid-cols-3">
                {filteredDoctors.map((doctor, index) => (
                  <Card
                    key={doctor.id}
                    hover
                    className="flex h-full flex-col border-slate-200 p-6 transition-transform duration-300 hover:-translate-y-1"
                    data-reveal
                    style={{ transitionDelay: `${(index % 3) * 80}ms` }}
                  >
                    <div className="flex items-start gap-4">
                      <DoctorPortrait
                        name={doctor.fullName}
                        imageUrl={doctor.profileImageUrl}
                        className="h-12 w-12 shrink-0 rounded-xl text-sm"
                      />
                      <div className="min-w-0">
                        <h3 className="break-words text-lg font-bold text-slate-950">{formatDoctorName(doctor.fullName)}</h3>
                        <p className="mt-1 font-semibold text-blue-700">{doctor.specialty}</p>
                      </div>
                    </div>

                    <div className="my-6 flex-1 space-y-3 text-sm leading-6 text-slate-600">
                      {doctor.qualification && (
                        <p className="flex items-start gap-2">
                          <Award className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                          <span>{doctor.qualification}</span>
                        </p>
                      )}
                      {doctor.experience > 0 && <p>{doctor.experience} years of experience</p>}
                      {doctor.biography && <p className="line-clamp-3">{doctor.biography}</p>}
                      <p className="flex items-center gap-2 text-slate-500">
                        <Calendar className="h-4 w-4 shrink-0" />
                        Check available appointment slots
                      </p>
                    </div>

                    <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-xs font-medium text-slate-500">Doctor fee</p>
                        <p className="mt-1 text-xl font-bold text-slate-950">{formatCurrency(doctor.consultationFee)}</p>
                        <p className="mt-1 text-xs text-slate-600">
                          Admin commission ({Number(doctor.adminCommissionRate || 0)}%): {formatCurrency(doctor.commissionAmount)}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          Total payable: {formatCurrency(doctor.totalFee)}
                        </p>
                      </div>
                      <Link to={`/doctors/${doctor.id}`} className="w-full sm:w-auto">
                        <Button size="sm" className="w-full sm:w-auto">View profile</Button>
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-14 text-center">
                <Search className="mx-auto h-9 w-9 text-slate-400" />
                <p className="mt-4 text-lg font-semibold text-slate-900">
                  {doctors.length ? 'No doctors match those filters' : 'No doctor profiles are available yet'}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  {doctors.length ? 'Try another name or specialty, or clear your filters.' : 'Please check back later.'}
                </p>
                {doctors.length > 0 && (
                  <Button
                    variant="outline"
                    className="mt-5"
                    onClick={() => { setSearchTerm(''); setSelectedSpecialty('all'); }}
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
