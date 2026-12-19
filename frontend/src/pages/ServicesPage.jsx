import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Bell, Calendar, Check, Clock, FileText, Search, Shield } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import useScrollReveal from '../hooks/useScrollReveal';

const services = [
  {
    icon: BadgeCheck,
    title: 'Reviewed doctor profiles',
    description: 'Browse doctor profiles that have been reviewed by an administrator before being listed.',
    detail: 'Specialty and profile information',
    color: 'bg-blue-50 text-blue-700',
  },
  {
    icon: Calendar,
    title: 'Appointment booking',
    description: 'Choose an available slot with an approved doctor and send an appointment request.',
    detail: 'Availability-based slot selection',
    color: 'bg-sky-50 text-sky-700',
  },
  {
    icon: Clock,
    title: 'Appointment management',
    description: 'Review upcoming and past appointments, and manage eligible bookings from your account.',
    detail: 'Status and history in one place',
    color: 'bg-amber-50 text-amber-700',
  },
  {
    icon: FileText,
    title: 'Prescription access',
    description: 'View prescriptions associated with your appointments from the patient dashboard.',
    detail: 'Available in your patient portal',
    color: 'bg-violet-50 text-violet-700',
  },
  {
    icon: Bell,
    title: 'Appointment updates',
    description: 'See appointment status changes and relevant notifications in your account.',
    detail: 'Updates tied to your bookings',
    color: 'bg-rose-50 text-rose-700',
  },
  {
    icon: Search,
    title: 'Doctor discovery',
    description: 'Search the directory by doctor name or specialty and compare profile details.',
    detail: 'Search and specialty filters',
    color: 'bg-indigo-50 text-indigo-700',
  },
];

const steps = [
  { title: 'Explore doctors', description: 'Browse approved profiles and review specialties and consultation fees.', icon: Search },
  { title: 'Choose a time', description: 'Select an appointment slot that is shown as available.', icon: Calendar },
  { title: 'Track your request', description: 'Follow the appointment status from your patient account.', icon: Bell },
  { title: 'Review your care', description: 'Return to your dashboard for appointment history and prescriptions.', icon: FileText },
];

const benefits = [
  {
    icon: Shield,
    title: 'A clear booking journey',
    description: 'Doctor discovery, available slots, booking, and follow-up are connected in one workflow.',
  },
  {
    icon: Check,
    title: 'Fees shown before booking',
    description: 'Review the consultation fee and applicable platform commission in the appointment flow.',
  },
  {
    icon: Clock,
    title: 'Manage bookings responsibly',
    description: 'Eligible appointments can be cancelled or rescheduled in line with the 24-hour policy.',
  },
];

export default function ServicesPage() {
  useScrollReveal();

  return (
    <div className="doctor-portal-font min-h-screen bg-[#ebf3fc]">
      <Navbar />

      <section className="relative isolate overflow-hidden bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 py-16 text-white sm:py-24">
        <div className="pointer-events-none absolute -left-24 -top-32 h-96 w-96 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl" data-reveal>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-blue-100">
              <Shield className="h-4 w-4" /> Patient services
            </p>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Everything you need to manage an appointment</h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-300">
              Discover approved doctors, book available times, and follow appointment updates through your patient account.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl" data-reveal>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-700">Platform features</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Care tools, connected</h2>
            <p className="mt-4 leading-7 text-slate-600">
              Explore the features available across your appointment journey.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service, index) => (
              <Card
                key={service.title}
                hover
                className="h-full border-slate-200 p-6 transition-transform duration-300 hover:-translate-y-1"
                data-reveal
                style={{ transitionDelay: `${(index % 3) * 80}ms` }}
              >
                <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${service.color}`}>
                  <service.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-slate-950">{service.title}</h3>
                <p className="mt-2 min-h-14 text-sm leading-6 text-slate-600">{service.description}</p>
                <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <Check className="h-4 w-4 text-blue-700" /> {service.detail}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#ebf3fc] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center" data-reveal>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-700">Designed for clarity</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">The details that make booking easier</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {benefits.map((benefit, index) => (
              <Card key={benefit.title} className="h-full border-slate-200 bg-white p-6" data-reveal style={{ transitionDelay: `${index * 90}ms` }}>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <benefit.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-bold text-slate-950">{benefit.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{benefit.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center" data-reveal>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-700">How it works</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">From search to appointment updates</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <article
                key={step.title}
                className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                data-reveal
                style={{ transitionDelay: `${index * 80}ms` }}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <step.icon className="h-6 w-6" />
                </span>
                <p className="mt-5 text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Step {index + 1}</p>
                <h3 className="mt-2 text-lg font-bold text-slate-950">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8" data-reveal>
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-blue-700 to-blue-600 p-7 shadow-xl shadow-blue-900/15 sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Find an appointment that works for you</h2>
            <p className="mt-3 leading-7 text-blue-50">Browse approved doctor profiles and see the available slots.</p>
          </div>
          <Link to="/doctors" className="shrink-0">
            <Button variant="secondary" size="lg" className="gap-2 bg-white text-blue-800 hover:bg-blue-50">
              Explore doctors <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
