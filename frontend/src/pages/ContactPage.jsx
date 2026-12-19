import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronDown, Mail, MapPin, Phone, Send } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Textarea from '../components/common/Textarea';
import useScrollReveal from '../hooks/useScrollReveal';

const EMAIL_ADDRESS = 'support@healthcare.com';
const PHONE_NUMBER = '+919856253647';
const OFFICE_ADDRESS = '42, Anna Nagar, Madurai, Tamil Nadu 625786, India';

const faqs = [
  {
    question: 'How do I book an appointment?',
    answer: 'Browse the doctor directory, open a doctor profile, choose an available slot, and submit your appointment request. You can follow its status from your patient dashboard.',
  },
  {
    question: 'Why is my appointment request pending?',
    answer: 'Some requests need the doctor to review and update their status. Check your patient dashboard for the latest appointment status and notifications.',
  },
  {
    question: 'When can I cancel or reschedule?',
    answer: 'Cancellation and rescheduling are available at least 24 hours before the appointment. Completed appointments cannot be cancelled or rescheduled.',
  },
  {
    question: 'Where can I find my prescriptions?',
    answer: 'Prescriptions associated with your appointments are available from your patient dashboard.',
  },
  {
    question: 'What fees will I pay?',
    answer: 'The booking flow shows the doctor consultation fee and applicable admin commission before you confirm the appointment.',
  },
];

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });

  useScrollReveal();

  const contactOptions = [
    {
      icon: Phone,
      title: 'Call us',
      details: '+91 98562 53647',
      description: 'For appointment and account questions',
      href: `tel:${PHONE_NUMBER}`,
      linkText: 'Call now',
      style: 'bg-blue-50 text-blue-700',
    },
    {
      icon: Mail,
      title: 'Email',
      details: EMAIL_ADDRESS,
      description: 'Send us your question by email',
      href: `mailto:${EMAIL_ADDRESS}`,
      linkText: 'Write an email',
      style: 'bg-sky-50 text-sky-700',
    },
    {
      icon: MapPin,
      title: 'Visit',
      details: OFFICE_ADDRESS,
      description: 'Madurai, Tamil Nadu',
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(OFFICE_ADDRESS)}`,
      linkText: 'View on map',
      style: 'bg-violet-50 text-violet-700',
    },
  ];

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const subject = encodeURIComponent(formData.subject);
    const body = encodeURIComponent(
      `Name: ${formData.name}\nEmail: ${formData.email}\nPhone: ${formData.phone || 'Not provided'}\n\n${formData.message}`,
    );
    window.location.href = `mailto:${EMAIL_ADDRESS}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="doctor-portal-font min-h-screen bg-[#ebf3fc]">
      <Navbar />

      <section className="relative isolate overflow-hidden bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 py-16 text-white sm:py-20">
        <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8" data-reveal>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-blue-100">
            <Mail className="h-4 w-4" /> Contact HealthCare
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">We’re here to help</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            Get in touch about appointments, your account, or using the patient portal.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          {contactOptions.map((option, index) => (
            <Card
              key={option.title}
              className="flex h-full flex-col border-slate-200 p-6"
              data-reveal
              style={{ transitionDelay: `${index * 80}ms` }}
            >
              <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${option.style}`}>
                <option.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-5 text-lg font-bold text-slate-950">{option.title}</h2>
              <p className="mt-2 break-words font-semibold leading-6 text-slate-800">{option.details}</p>
              <p className="mt-1 text-sm text-slate-600">{option.description}</p>
              <a
                href={option.href}
                target={option.title === 'Visit' ? '_blank' : undefined}
                rel={option.title === 'Visit' ? 'noreferrer' : undefined}
                className="mt-5 inline-flex min-h-10 items-center gap-2 self-start text-sm font-semibold text-blue-800 hover:text-blue-950"
              >
                {option.linkText} <span aria-hidden="true">→</span>
              </a>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-[#ebf3fc] py-14 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-[1.25fr_0.75fr] lg:px-8">
          <Card className="border-slate-200 p-6 sm:p-8" data-reveal>
            <div className="mb-7">
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-700">Send an enquiry</p>
              <h2 className="mt-2 text-2xl font-bold text-slate-950">How can we help?</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Submitting opens your email app with your message ready to send.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Your name"
                  required
                />
                <Input
                  label="Email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                />
              </div>
              <Input
                label="Phone (optional)"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Your phone number"
              />
              <Input
                label="Subject"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder="What do you need help with?"
                required
              />
              <Textarea
                label="Message"
                name="message"
                value={formData.message}
                onChange={handleChange}
                placeholder="Share a few details..."
                rows={5}
                required
              />
              <Button type="submit" className="w-full gap-2 sm:w-auto">
                <Send className="h-4 w-4" /> Continue to email
              </Button>
            </form>
          </Card>

          <aside className="space-y-5" data-reveal style={{ transitionDelay: '100ms' }}>
            <Card className="border-blue-200 bg-gradient-to-br from-blue-800 to-blue-700 p-6 text-white sm:p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white">
                <Calendar className="h-5 w-5" />
              </span>
              <h2 className="mt-5 text-xl font-bold">Need an appointment?</h2>
              <p className="mt-2 text-sm leading-6 text-blue-50">
                Browse doctor profiles and available slots in the appointment directory.
              </p>
              <Link to="/doctors" className="mt-5 inline-block">
                <Button variant="secondary" className="gap-2 bg-white text-blue-800 hover:bg-blue-50">
                  Browse doctors <span aria-hidden="true">→</span>
                </Button>
              </Link>
            </Card>
            <Card className="border-slate-200 p-6">
              <h2 className="font-bold text-slate-950">Our address</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                42, Anna Nagar<br />
                Madurai, Tamil Nadu 625786<br />
                India
              </p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(OFFICE_ADDRESS)}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-blue-800 hover:text-blue-950"
              >
                Get directions <span aria-hidden="true">→</span>
              </a>
            </Card>
          </aside>
        </div>
      </section>

      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-9 text-center" data-reveal>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-700">Helpful information</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Frequently asked questions</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <details
                key={faq.question}
                className="group rounded-xl border border-slate-200 bg-white transition-colors open:border-blue-300 open:bg-blue-50/50"
                data-reveal
                style={{ transitionDelay: `${(index % 3) * 70}ms` }}
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-slate-900 marker:content-none">
                  <span>{faq.question}</span>
                  <ChevronDown className="h-5 w-5 shrink-0 text-blue-700 transition-transform group-open:rotate-180" />
                </summary>
                <p className="border-t border-slate-100 px-5 py-4 text-sm leading-7 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8" data-reveal>
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 rounded-3xl bg-slate-950 p-7 sm:flex-row sm:items-center sm:p-10">
          <div>
            <p className="text-sm font-semibold text-blue-200">Prefer to call?</p>
            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Talk to us about your appointment</h2>
          </div>
          <a href={`tel:${PHONE_NUMBER}`}>
            <Button variant="secondary" size="lg" className="gap-2 bg-white text-slate-950 hover:bg-slate-100">
              <Phone className="h-4 w-4" /> +91 98562 53647
            </Button>
          </a>
        </div>
      </section>

      <Footer />
    </div>
  );
}
