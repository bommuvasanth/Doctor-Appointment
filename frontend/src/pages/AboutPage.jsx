import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Calendar, FileText, Heart, Search, Shield, Users } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import useScrollReveal from '../hooks/useScrollReveal';

const platformFeatures = [
  {
    icon: BadgeCheck,
    title: 'Reviewed doctor profiles',
    description: 'Doctor profiles are reviewed by an administrator before they appear in the public directory.',
    style: 'bg-blue-50 text-blue-700',
  },
  {
    icon: Calendar,
    title: 'Appointments with clear steps',
    description: 'Choose an available slot, send a request, and follow its status from your patient dashboard.',
    style: 'bg-sky-50 text-sky-700',
  },
  {
    icon: FileText,
    title: 'Your care details together',
    description: 'Find appointment updates and prescriptions from the same patient portal.',
    style: 'bg-violet-50 text-violet-700',
  },
];

const values = [
  {
    icon: Heart,
    title: 'Patient-first',
    description: 'Make each step—from finding a doctor to following an appointment—clear and considerate.',
    style: 'bg-rose-50 text-rose-700',
  },
  {
    icon: Shield,
    title: 'Respect for privacy',
    description: 'Keep access to patient and doctor workflows protected by account roles.',
    style: 'bg-blue-50 text-blue-700',
  },
  {
    icon: Search,
    title: 'Clear choices',
    description: 'Show doctor specialties, profile information, available slots, and consultation fees before booking.',
    style: 'bg-sky-50 text-sky-700',
  },
  {
    icon: Users,
    title: 'Care that connects',
    description: 'Bring patients and approved doctors together through a straightforward appointment experience.',
    style: 'bg-amber-50 text-amber-700',
  },
];

export default function AboutPage() {
  useScrollReveal();

  return (
    <div className="doctor-portal-font min-h-screen bg-[#ebf3fc]">
      <Navbar />

      <section className="relative isolate overflow-hidden bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 py-16 text-white sm:py-24">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl" data-reveal>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-blue-100">
              <Heart className="h-4 w-4" /> About HealthCare
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              A clearer path to everyday care.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-blue-100">
              HealthCare helps patients discover approved doctors, view available appointment times, and keep track of their care in one place.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/doctors">
                <Button variant="secondary" size="lg" className="w-full gap-2 bg-white text-blue-800 hover:bg-blue-50 sm:w-auto">
                  Explore doctors <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/contact">
                <Button variant="outline" size="lg" className="w-full border-white/40 bg-white/10 text-white hover:bg-white/20 sm:w-auto">
                  Contact our team
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          <article className="rounded-2xl border border-blue-200 bg-blue-50/70 p-7 sm:p-9" data-reveal>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm">
              <Heart className="h-6 w-6" />
            </span>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Our mission</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-950">Make the next step in care easier.</h2>
            <p className="mt-4 leading-7 text-slate-600">
              We bring doctor discovery, slot availability, appointment updates, and prescriptions into a clear, easy-to-use patient experience.
            </p>
          </article>
          <article className="rounded-2xl border border-sky-100 bg-sky-50/70 p-7 sm:p-9" data-reveal style={{ transitionDelay: '100ms' }}>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-sky-700 shadow-sm">
              <Calendar className="h-6 w-6" />
            </span>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-sky-800">Our approach</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-950">Keep every appointment step visible.</h2>
            <p className="mt-4 leading-7 text-slate-600">
              Patients can review doctor details and fees, choose an available time, and follow appointment status from their account.
            </p>
          </article>
        </div>
      </section>

      <section className="bg-[#ebf3fc] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center" data-reveal>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-blue-700">Built for real care journeys</p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">What you can do with HealthCare</h2>
            <p className="mt-4 text-lg leading-7 text-slate-600">
              Practical tools designed around the way patients and doctors use the appointment platform.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {platformFeatures.map((feature, index) => (
              <Card
                key={feature.title}
                hover
                className="h-full border-slate-200 p-6 transition-transform duration-300 hover:-translate-y-1"
                data-reveal
                style={{ transitionDelay: `${index * 90}ms` }}
              >
                <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${feature.style}`}>
                  <feature.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-slate-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center" data-reveal>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-blue-700">What guides us</p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Principles behind the experience</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value, index) => (
              <Card
                key={value.title}
                className="h-full border-slate-200 p-6"
                data-reveal
                style={{ transitionDelay: `${index * 70}ms` }}
              >
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${value.style}`}>
                  <value.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-semibold text-slate-900">{value.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{value.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8" data-reveal>
        <div className="mx-auto max-w-7xl rounded-3xl bg-gradient-to-r from-blue-700 to-blue-600 px-6 py-12 text-center shadow-xl shadow-blue-900/15 sm:px-12">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Ready to find a doctor?</h2>
          <p className="mx-auto mt-3 max-w-xl leading-7 text-blue-50">
            Start with approved profiles and choose an appointment time that works for you.
          </p>
          <Link to="/doctors" className="mt-6 inline-block">
            <Button variant="secondary" size="lg" className="gap-2 bg-white text-blue-800 hover:bg-blue-50">
              Browse doctors <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
