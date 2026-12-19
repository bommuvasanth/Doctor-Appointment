import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowRight,
  BadgeCheck,
  Bell,
  Calendar,
  CheckCircle2,
  Clock, 
  FileText,
  Lock,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Stethoscope,
  Users,
  Wallet,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import patientService from '../services/patientService';
import DoctorPortrait from '../components/doctor/DoctorPortrait';
import { formatCurrency } from '../utils/currency';
import { formatDoctorName } from '../utils/formatDoctorName';
import useScrollReveal from '../hooks/useScrollReveal';

const HERO_IMAGE_URL = 'https://png.pngtree.com/png-clipart/20231002/original/pngtree-young-afro-professional-doctor-png-image_13227671.png';

export default function HomePage() {
  const [featuredDoctors, setFeaturedDoctors] = useState([]);
  const [doctorCount, setDoctorCount] = useState(null);
  const [availableSlotCount, setAvailableSlotCount] = useState(null);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');
  const [availabilityError, setAvailabilityError] = useState('');

  useEffect(() => {
    let active = true;
    const loadHomeData = async () => {
      try {
        const { data: doctorsResponse } = await patientService.getDoctors();
        if (!doctorsResponse.success || !Array.isArray(doctorsResponse.data)) {
          throw new Error('The doctor directory response was invalid.');
        }

        const approvedDoctors = doctorsResponse.data;
        const featured = approvedDoctors.slice(0, 3);
        if (active) {
          setDoctorCount(approvedDoctors.length);
          setFeaturedDoctors(featured);
          setDoctorsLoading(false);
        }

        const availabilityResults = await Promise.allSettled(
          featured.map(async (doctor) => {
            const { data: availabilityResponse } = await patientService.getAvailableSlots(doctor.id);
            if (!availabilityResponse.success || !Array.isArray(availabilityResponse.data)) {
              throw new Error('The doctor availability response was invalid.');
            }
            return availabilityResponse.data.length;
          }),
        );
        if (!active) return;

        if (availabilityResults.some((result) => result.status === 'rejected')) {
          setAvailabilityError('Availability information is temporarily unavailable.');
        } else {
          setAvailableSlotCount(
            availabilityResults.reduce((total, result) => total + result.value, 0),
          );
        }
      } catch {
        if (active) setDoctorsError('Doctor profiles are temporarily unavailable.');
      } finally {
        if (active) {
          setDoctorsLoading(false);
          setAvailabilityLoading(false);
        }
      }
    };

    loadHomeData();
    const portals = [
    {
      role: 'Patient Portal',
      icon: Users,
      accent: 'bg-blue-50 text-blue-700',
      border: 'hover:border-blue-300',
      bar: 'bg-blue-600',
      summary: 'Everything patients need to discover care, book confidently, and track visits.',
      points: [
        'Register & browse admin-approved specialists',
        'View transparent fees with commission breakdown',
        'Book open slots with no double-booking',
        'Access digital prescriptions & timely reminders',
      ],
    },
    {
      role: 'Doctor Portal',
      icon: Stethoscope,
      accent: 'bg-teal-50 text-teal-700',
      border: 'hover:border-teal-300',
      bar: 'bg-teal-600',
      summary: 'Purpose-built workspace for physicians to manage credentials and schedules.',
      points: [
        'Register with certificates for admin verification',
        'Manage profile, bio, specialty & consultation fee',
        'Publish & update conflict-free availability slots',
        'Review appointments & issue prescriptions',
      ],
    },
    {
      role: 'Admin Portal',
      icon: ShieldCheck,
      accent: 'bg-indigo-50 text-indigo-700',
      border: 'hover:border-indigo-300',
      bar: 'bg-indigo-600',
      summary: 'Centralized governance for platform integrity, revenue, and branding.',
      points: [
        'Approve or reject doctor applications with reasons',
        'Monitor all user accounts & appointment statuses',
        'Configure platform commission rate dynamically',
        'Customize public brand name & logo settings',
      ],
    },
  ];

  const keyFeatures = [
    {
      icon: Lock,
      title: 'Role-Based Access Control',
      description: 'Dedicated, JWT-secured experiences tailored strictly for Patients, Doctors, and Administrators.',
      badge: 'Security',
      iconStyle: 'bg-blue-50 text-blue-700',
    },
    {
      icon: Calendar,
      title: 'Conflict-Free Slot Booking',
      description: 'Database-level slot locking guarantees every time window holds at most one active booking.',
      badge: 'Scheduling',
      iconStyle: 'bg-teal-50 text-teal-700',
    },
    {
      icon: Wallet,
      title: 'Transparent Fee Calculation',
      description: 'Every checkout clearly itemizes the doctor consultation fee plus the admin commission snapshot.',
      badge: 'Pricing',
      iconStyle: 'bg-emerald-50 text-emerald-700',
    },
    {
      icon: Bell,
      title: 'Automated Visit Reminders',
      description: 'In-app alerts fire on booking, 1 day, 1 hour, and 15 minutes before start—plus on completion.',
      badge: 'Notifications',
      iconStyle: 'bg-amber-50 text-amber-700',
    },
    {
      icon: RefreshCw,
      title: 'Smart Slot Rescheduling',
      description: 'If a patient is unavailable, the system offers the next open slot and updates only after confirmation.',
      badge: 'Flexibility',
      iconStyle: 'bg-sky-50 text-sky-700',
    },
    {
      icon: Shield,
      title: '24-Hour Change Policy',
      description: 'Cancellations and reschedules are enforced at least 24 hours prior to protect doctor schedules.',
      badge: 'Policy',
      iconStyle: 'bg-rose-50 text-rose-700',
    },
  ];

  return () => { active = false; };
  }, []);

  useScrollReveal(`${featuredDoctors.length}-${doctorsError}-${availabilityError}`);

  const services = [
    {
      icon: Calendar,
      title: 'Instant Online Booking',
      description: 'Schedule consultations in seconds with real-time slot confirmation and zero phone queues.',
      iconStyle: 'bg-blue-50 text-blue-700',
    },
    {
      icon: Users,
      title: 'Verified Specialists',
      description: 'Compare board-certified physicians by specialty, experience, and transparent fees.',
      iconStyle: 'bg-teal-50 text-teal-700',
    },
    {
      icon: Clock,
      title: 'Smart Reminders',
      description: 'Receive timely alerts before every visit and reschedule effortlessly when plans change.',
      iconStyle: 'bg-amber-50 text-amber-700',
    },
    {
      icon: Shield,
      title: 'Digital Health Records',
      description: 'Access visit summaries and prescriptions securely from any device, anytime.',
      iconStyle: 'bg-indigo-50 text-indigo-700',
    },
  ];

  const steps = [
    {
      number: '1',
      label: 'STEP 01',
      title: 'Register Your Profile',
      description: 'Set up a secure patient account in under a minute to unlock online scheduling.',
      icon: Users,
      iconStyle: 'bg-blue-50 text-blue-700',
      numberStyle: 'bg-blue-600 text-white',
    },
    {
      number: '2',
      label: 'STEP 02',
      title: 'Select a Specialist',
      description: 'Filter physicians by department, clinical experience, and consultation fee.',
      icon: Search,
      iconStyle: 'bg-teal-50 text-teal-700',
      numberStyle: 'bg-teal-600 text-white',
    },
    {
      number: '3',
      label: 'STEP 03',
      title: 'Confirm Your Time',
      description: 'Pick an open slot on the doctor’s live calendar and receive instant confirmation.',
      icon: Calendar,
      iconStyle: 'bg-amber-50 text-amber-700',
      numberStyle: 'bg-amber-500 text-white',
    },
    {
      number: '4',
      label: 'STEP 04',
      title: 'Attend & Follow Up',
      description: 'Track visit updates, download prescriptions, and plan follow-up care effortlessly.',
      icon: FileText,
      iconStyle: 'bg-indigo-50 text-indigo-700',
      numberStyle: 'bg-indigo-600 text-white',
    },
  ];

  const portals = [
    {
      role: 'Patient Portal',
      icon: Users,
      accent: 'bg-blue-50 text-blue-700',
      border: 'hover:border-blue-300',
      bar: 'bg-blue-600',
      summary: 'Everything patients need to discover care, book confidently, and track visits.',
      points: [
        'Register & browse admin-approved specialists',
        'View transparent fees with commission breakdown',
        'Book open slots with no double-booking',
        'Access digital prescriptions & timely reminders',
      ],
    },
    {
      role: 'Doctor Portal',
      icon: Stethoscope,
      accent: 'bg-teal-50 text-teal-700',
      border: 'hover:border-teal-300',
      bar: 'bg-teal-600',
      summary: 'Purpose-built workspace for physicians to manage credentials and schedules.',
      points: [
        'Register with certificates for admin verification',
        'Manage profile, bio, specialty & consultation fee',
        'Publish & update conflict-free availability slots',
        'Review appointments & issue prescriptions',
      ],
    },
    {
      role: 'Admin Portal',
      icon: ShieldCheck,
      accent: 'bg-indigo-50 text-indigo-700',
      border: 'hover:border-indigo-300',
      bar: 'bg-indigo-600',
      summary: 'Centralized governance for platform integrity, revenue, and branding.',
      points: [
        'Approve or reject doctor applications with reasons',
        'Monitor all user accounts & appointment statuses',
        'Configure platform commission rate dynamically',
        'Customize public brand name & logo settings',
      ],
    },
  ];

  const keyFeatures = [
    {
      icon: Lock,
      title: 'Role-Based Access Control',
      description: 'Dedicated, JWT-secured experiences tailored strictly for Patients, Doctors, and Administrators.',
      badge: 'Security',
      iconStyle: 'bg-blue-50 text-blue-700',
    },
    {
      icon: Calendar,
      title: 'Conflict-Free Slot Booking',
      description: 'Database-level slot locking guarantees every time window holds at most one active booking.',
      badge: 'Scheduling',
      iconStyle: 'bg-teal-50 text-teal-700',
    },
    {
      icon: Wallet,
      title: 'Transparent Fee Calculation',
      description: 'Every checkout clearly itemizes the doctor consultation fee plus the admin commission snapshot.',
      badge: 'Pricing',
      iconStyle: 'bg-emerald-50 text-emerald-700',
    },
    {
      icon: Bell,
      title: 'Automated Visit Reminders',
      description: 'In-app alerts fire on booking, 1 day, 1 hour, and 15 minutes before start—plus on completion.',
      badge: 'Notifications',
      iconStyle: 'bg-amber-50 text-amber-700',
    },
    {
      icon: RefreshCw,
      title: 'Smart Slot Rescheduling',
      description: 'If a patient is unavailable, the system offers the next open slot and updates only after confirmation.',
      badge: 'Flexibility',
      iconStyle: 'bg-sky-50 text-sky-700',
    },
    {
      icon: Shield,
      title: '24-Hour Change Policy',
      description: 'Cancellations and reschedules are enforced at least 24 hours prior to protect doctor schedules.',
      badge: 'Policy',
      iconStyle: 'bg-rose-50 text-rose-700',
    },
  ];

  return (
    <div className="doctor-portal-font min-h-screen bg-white">
      <Navbar />

      <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#ebf3fc] via-white to-sky-50">
        <div className="pointer-events-none absolute -right-36 -top-32 h-96 w-96 rounded-full bg-blue-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 left-1/4 h-96 w-96 rounded-full bg-teal-100/60 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:py-24">
          <div className="animate-fade-up">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-blue-700 shadow-xs">
              <BadgeCheck className="h-4 w-4 text-blue-600" />
              Verified Medical Network
            </div>
            <h1 className="max-w-[15ch] text-4xl font-extrabold leading-[1.05] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl xl:text-7xl">
              <span className="block">Modern healthcare,</span>
              <span className="mt-1 block text-blue-700">built around you.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-700">
              Connect with experienced specialists, compare transparent consultation fees, and manage your entire care journey seamlessly online.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/doctors">
                <Button size="lg" className="flex w-full items-center justify-center gap-2 bg-blue-600 text-white shadow-md shadow-blue-200 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 active:scale-[0.98] sm:w-auto">
                  Find a doctor <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="outline" size="lg" className="w-full border-blue-200 bg-white text-slate-900 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:bg-blue-50 active:scale-[0.98] sm:w-auto">
                  Create patient account
                </Button>
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-3 border-t border-blue-200/70 pt-6 sm:grid-cols-3">
              <div className="rounded-2xl border border-blue-200/70 bg-white p-4 shadow-xs">
                <p className="text-2xl font-extrabold text-slate-950">{doctorsLoading ? '…' : doctorCount ?? '—'}</p>
                <p className="mt-1 text-xs font-medium leading-5 text-slate-600 sm:text-sm">Approved doctors</p>
              </div>
              <div className="rounded-2xl border border-blue-200/70 bg-white p-4 shadow-xs">
                <p className="text-2xl font-extrabold text-blue-700">
                  {availabilityLoading ? '…' : availabilityError || availableSlotCount === null ? '—' : availableSlotCount}
                </p>
                <p className="mt-1 text-xs font-medium leading-5 text-slate-600 sm:text-sm">Available slots</p>
                {availabilityError && <p className="mt-1 text-xs text-amber-700">{availabilityError}</p>}
              </div>
              <div className="col-span-2 rounded-2xl border border-blue-200/70 bg-white p-4 shadow-xs sm:col-span-1">
                <p className="text-2xl font-extrabold text-slate-950">24/7</p>
                <p className="mt-1 text-xs font-medium leading-5 text-slate-600 sm:text-sm">Online access</p>
              </div>
            </div>
          </div>
          <div className="home-hero-visual relative mx-auto w-full max-w-lg animate-fade-up-delay">
            <div className="absolute inset-8 rounded-[2rem] bg-teal-200/40 blur-2xl" />
            <div className="relative aspect-[4/5] max-h-[34rem] overflow-hidden rounded-[2rem] border border-white bg-white/80 p-3 shadow-2xl shadow-teal-900/10 backdrop-blur">
              <img
                src={HERO_IMAGE_URL}
                alt="Doctor portrait for the healthcare appointment booking service"
                className="animate-gentle-float h-full w-full rounded-[1.5rem] object-contain object-bottom"
              />
            </div>
            <div className="home-hero-floating-card absolute -bottom-5 left-2 right-2 flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-xl sm:left-0 sm:right-auto sm:w-max">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Calendar className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-900">Appointments made easy</span>
                <span className="block text-xs text-slate-500">Browse, book, and stay informed</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center" data-reveal>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-blue-700">Why Choose Us</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-950 mb-4">
              Designed for effortless patient care
            </h2>
            <p className="mx-auto max-w-2xl text-lg leading-7 text-slate-600">
              Everything you need for timely consultations, clear pricing, and organized medical follow-ups.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service, index) => (
              <Card
                key={service.title}
                hover
                className="group h-full border-slate-200 p-6 transition-transform duration-300 hover:-translate-y-1 hover:border-teal-200"
                data-reveal
                style={{ transitionDelay: `${index * 80}ms` }}
              >
                <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl ${service.iconStyle}`}>
                  <service.icon className="h-6 w-6" />
                </div>
                <h3 className="mb-2 text-lg font-semibold text-slate-900">
                  {service.title}
                </h3>
                <p className="text-sm leading-6 text-slate-600">
                  {service.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Doctors */}
      <section className="py-20 bg-[#ebf3fc]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center" data-reveal>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-blue-700">Our Medical Team</p>
            <h2 className="mb-4 text-3xl font-extrabold text-slate-950 sm:text-4xl">
              Featured Specialists
            </h2>
            <p className="mx-auto max-w-2xl text-lg leading-7 text-slate-700">
              Review credentials, clinical experience, and consultation fees to choose the best fit for your needs.
            </p>
          </div>
          {doctorsError && <p role="alert" className="mb-6 text-center text-red-700">{doctorsError}</p>}
          {!doctorsError && doctorsLoading && (
            <p className="text-center text-slate-600">Loading approved doctor profiles...</p>
          )}
          {!doctorsError && !doctorsLoading && featuredDoctors.length === 0 && (
            <p className="text-center text-slate-600">No approved doctor profiles are available yet.</p>
          )}
          {featuredDoctors.length > 0 && (
          <div className={
            featuredDoctors.length === 1
              ? 'mx-auto grid max-w-md grid-cols-1 gap-6'
              : featuredDoctors.length === 2
                ? 'mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2'
                : 'grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3'
          }>
            {featuredDoctors.map((doctor, index) => (
              <Card
                key={doctor.id}
                hover
                className="group flex h-full flex-col border-slate-200 transition-all duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-lg"
                data-reveal
                style={{ transitionDelay: `${index * 90}ms` }}
              >
                <div className="-mx-6 -mt-6 mb-5 h-44 overflow-hidden rounded-t-xl bg-gradient-to-br from-teal-50 to-sky-50">
                  <DoctorPortrait
                    name={doctor.fullName}
                    imageUrl={doctor.profileImageUrl}
                    className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="min-h-16">
                  <h3 className="text-xl font-bold text-slate-900">{formatDoctorName(doctor.fullName)}</h3>
                  <p className="mt-1 text-sm font-semibold text-teal-700">{doctor.specialty}</p>
                </div>
                <p className="mt-3 min-h-10 text-sm leading-5 text-slate-600">
                  {doctor.experience ? `${doctor.experience} years of experience` : 'Qualified healthcare professional'}
                </p>
                <div className="mt-5 space-y-3 rounded-xl border border-teal-100 bg-teal-50/60 p-4">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-600">Consultation fee</span>
                    <span className="font-semibold text-slate-900">{formatCurrency(doctor.consultationFee)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-600">Admin commission ({Number(doctor.adminCommissionRate || 0)}%)</span>
                    <span className="font-medium text-slate-800">{formatCurrency(doctor.commissionAmount ?? 0)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-teal-100 pt-3 text-sm font-bold text-teal-900">
                    <span>Total payable</span>
                    <span>{formatCurrency(doctor.totalFee ?? doctor.consultationFee)}</span>
                  </div>
                </div>
                <div className="mt-auto pt-5">
                  <Link to={`/doctors/${doctor.id}`}>
                    <Button
                      variant="outline"
                      fullWidth
                      className="gap-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-50 active:scale-[0.98]"
                    >
                      View profile <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
          )}
          <div className="mt-10 text-center" data-reveal>
            <Link to="/doctors">
              <Button variant="outline" size="lg" className="gap-2 transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]">
                View All Doctors
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="overflow-hidden bg-gradient-to-br from-white via-[#f4f8fe] to-blue-50 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center" data-reveal>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-blue-700">How It Works</p>
            <h2 className="mb-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Four simple steps to your visit
            </h2>
            <p className="text-lg leading-7 text-slate-700">
              From creating your profile to receiving your digital prescription, every stage is guided and transparent.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {steps.map((step, index) => (
              <article
                key={step.number}
                className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-teal-900/10"
                data-reveal
                style={{ transitionDelay: `${index * 90}ms` }}
              >
                <div className="mb-8 flex items-center justify-between">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${step.iconStyle}`}>
                    <step.icon className="h-6 w-6" />
                  </span>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${step.numberStyle}`}>
                    {step.number.padStart(2, '0')}
                  </span>
                </div>
                <p className="mb-2 text-xs font-bold tracking-[0.14em] text-slate-500">{step.label}</p>
                <h3 className="mb-3 text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="flex-1 text-sm leading-6 text-slate-600">{step.description}</p>
                <div className="mt-6 h-1 w-12 rounded-full bg-blue-600 transition-all duration-300 group-hover:w-20" />
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Role-Based Portals Section */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center" data-reveal>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-blue-700">Unified Platform</p>
            <h2 className="mb-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Three Dedicated Role-Based Portals
            </h2>
            <p className="text-lg leading-7 text-slate-600">
              One connected healthcare system serving patients, physicians, and administrators in real time.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {portals.map((portal, index) => (
              <article
                key={portal.role}
                data-reveal
                style={{ transitionDelay: `${index * 80}ms` }}
                className={`group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${portal.border}`}
              >
                <div className="flex items-center gap-3.5">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${portal.accent}`}>
                    <portal.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-950">{portal.role}</h3>
                </div>
                <p className="mt-4 text-sm leading-6 text-slate-600">{portal.summary}</p>
                <ul className="mt-5 flex-1 space-y-2.5 border-t border-slate-100 pt-5">
                  {portal.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm text-slate-800">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <div className={`mt-6 h-1 w-14 rounded-full transition-all duration-300 group-hover:w-24 ${portal.bar}`} />
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Key Platform Capabilities */}
      <section className="bg-[#ebf3fc] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center" data-reveal>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-blue-700">Platform Capabilities</p>
            <h2 className="mb-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Engineered for Real-Time Scheduling
            </h2>
            <p className="text-lg leading-7 text-slate-700">
              Built-in safeguards, transparent pricing, and automated reminders keep every appointment running smoothly.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {keyFeatures.map((feature, index) => (
              <div
                key={feature.title}
                data-reveal
                style={{ transitionDelay: `${index * 60}ms` }}
                className="rounded-2xl border border-blue-200/70 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${feature.iconStyle}`}>
                    <feature.icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    {feature.badge}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-950">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
