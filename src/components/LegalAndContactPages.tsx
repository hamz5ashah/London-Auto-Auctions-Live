import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { submitVehicleEnquiry } from '../services/cmsFirebase';
import type { SiteSettings } from '../types/cms';
import { ENQUIRY_LIMITS, getFriendlyErrorMessage } from '../utils/validation';

interface LegalPageProps {
  settings: SiteSettings;
  onNavigate: (path: string) => void;
  onOpenCookiePreferences?: () => void;
}

function isPlaceholderValue(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || trimmed.startsWith('[');
}

const DraftLegalNotice: React.FC = () => (
  <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#78350F]">
    <div className="flex items-start gap-2.5">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
      <div>
        <p className="font-bold text-[#92400E]">Draft Placeholder Text — Not Final Legal Advice</p>
        <p className="mt-1 leading-relaxed">
          Replace every <span className="font-mono font-semibold">[PLACEHOLDER]</span> below with
          your real company details and have this page reviewed by a qualified UK solicitor before
          publishing your website.
        </p>
      </div>
    </div>
  </div>
);

export const PrivacyPolicyPage: React.FC<LegalPageProps> = ({
  settings,
  onOpenCookiePreferences,
}) => {
  const companyLabel = isPlaceholderValue(settings.companyName)
    ? '[COMPANY NAME]'
    : settings.companyName;
  const emailLabel = isPlaceholderValue(settings.email) ? '[CONTACT EMAIL]' : settings.email;
  const phoneLabel = isPlaceholderValue(settings.phone) ? '[CONTACT TELEPHONE]' : settings.phone;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <DraftLegalNotice />

      <article className="space-y-6 rounded-lg border border-[#E5E7EB] bg-white p-6 sm:p-8">
        <header className="border-b border-[#E5E7EB] pb-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F3D2E]">
            UK GDPR &amp; PECR Notice
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
            Privacy Policy
          </h1>
          <p className="mt-1.5 text-xs text-[#6B7280]">Last updated: [INSERT DATE]</p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-[#374151]">
          <h2 className="font-display text-base font-bold text-[#111827]">1. Who We Are</h2>
          <p>
            This website is operated by <strong>{companyLabel}</strong> (Company Number:{' '}
            <span className="font-mono">[COMPANY NUMBER]</span>), whose registered office is at{' '}
            <span className="font-mono">[REGISTERED ADDRESS]</span>.
          </p>
          <p>
            ICO Registration Number: <span className="font-mono">[ICO REGISTRATION NUMBER]</span>.
            For privacy queries, contact us at <span className="font-mono">{emailLabel}</span> or{' '}
            <span className="font-mono">{phoneLabel}</span>.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#374151]">
          <h2 className="font-display text-base font-bold text-[#111827]">
            2. Personal Data We Collect
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Enquiry Forms:</strong> Your name, email address, optional UK telephone
              number, and message when you submit a vehicle or general enquiry.
            </li>
            <li>
              <strong>Security &amp; Abuse Prevention:</strong> Technical signals used by Google
              reCAPTCHA / Firebase App Check and rate-limiting logs to protect enquiry forms from
              automated spam.
            </li>
            <li>
              <strong>Optional Cookies:</strong> Analytics and advertising cookies are only loaded
              if you explicitly opt in via our Cookie Preferences control.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#374151]">
          <h2 className="font-display text-base font-bold text-[#111827]">
            3. How We Use &amp; Store Your Data
          </h2>
          <p>
            We use enquiry details solely to respond to your vehicle or general request (lawful
            basis: legitimate interests / steps prior to entering a contract). Enquiries are stored
            in our cloud database and retained for <span className="font-mono">[RETENTION PERIOD, e.g. 12 MONTHS]</span>{' '}
            unless a longer period is required by law or to complete a vehicle sale.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#374151]">
          <h2 className="font-display text-base font-bold text-[#111827]">
            4. Your UK GDPR Rights &amp; Cookie Controls
          </h2>
          <p>
            Under UK data protection law, you have the right to request access, correction,
            erasure, restriction, or objection regarding your personal data, and the right to lodge
            a complaint with the Information Commissioner’s Office (ICO).
          </p>
          {onOpenCookiePreferences && (
            <button
              type="button"
              onClick={onOpenCookiePreferences}
              className="mt-2 inline-flex items-center rounded-md border border-[#0F3D2E] bg-[#EDF4F1] px-3.5 py-2 text-xs font-semibold text-[#0F3D2E] hover:bg-[#0F3D2E] hover:text-white"
            >
              Manage Cookie Preferences
            </button>
          )}
        </section>
      </article>
    </div>
  );
};

export const TermsPage: React.FC<LegalPageProps> = ({ settings }) => {
  const companyLabel = isPlaceholderValue(settings.companyName)
    ? '[COMPANY NAME]'
    : settings.companyName;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <DraftLegalNotice />

      <article className="space-y-6 rounded-lg border border-[#E5E7EB] bg-white p-6 sm:p-8">
        <header className="border-b border-[#E5E7EB] pb-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F3D2E]">
            Website &amp; Catalogue Terms
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
            Terms &amp; Conditions
          </h1>
          <p className="mt-1.5 text-xs text-[#6B7280]">Last updated: [INSERT DATE]</p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-[#374151]">
          <h2 className="font-display text-base font-bold text-[#111827]">
            1. Company Information
          </h2>
          <p>
            These terms govern use of the vehicle catalogue website operated by{' '}
            <strong>{companyLabel}</strong>, Company Number{' '}
            <span className="font-mono">[COMPANY NUMBER]</span>, Registered Office:{' '}
            <span className="font-mono">[REGISTERED ADDRESS]</span>. Contact:{' '}
            <span className="font-mono">[CONTACT EMAIL]</span> /{' '}
            <span className="font-mono">[CONTACT TELEPHONE]</span>.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#374151]">
          <h2 className="font-display text-base font-bold text-[#111827]">
            2. Catalogue Listings &amp; Independent Checks
          </h2>
          <p>
            This website displays an auction vehicle stock catalogue for information and enquiry
            purposes. It does not offer online binding bidding or instant checkout. Vehicle
            descriptions, mileages, HPI categories, ULEZ notes, MOT dates, and guide prices are
            provided for guidance only.
          </p>
          <p>
            Buyers are responsible for carrying out their own independent HPI checks, DVSA MOT
            history checks, and physical vehicle inspections before agreeing to purchase any vehicle.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#374151]">
          <h2 className="font-display text-base font-bold text-[#111827]">
            3. Sample Listings &amp; Indicative Fee Estimates
          </h2>
          <p>
            Any vehicle labelled <strong>Sample Listing</strong> is shown purely to demonstrate the
            catalogue layout and is not offered for sale. Buyer’s Premium and VAT figures displayed
            in the on-page estimator are indicative; final charges are set out on the written sale
            invoice issued by <span className="font-mono">[COMPANY NAME]</span>.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#374151]">
          <h2 className="font-display text-base font-bold text-[#111827]">
            4. Governing Law
          </h2>
          <p>
            These terms are governed by the laws of England and Wales.{' '}
            <span className="font-mono">[INSERT CONSUMER / TRADE SALE TERMS AND DISPUTE CLAUSE]</span>
          </p>
        </section>
      </article>
    </div>
  );
};

export const ContactPage: React.FC<LegalPageProps> = ({ settings }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (fullName.trim().length < 2 || !email.includes('@') || message.trim().length < 5) {
      setErrorMsg('Please enter your name, a valid email address, and your enquiry.');
      return;
    }
    setSubmitting(true);
    try {
      await submitVehicleEnquiry({
        vehicleId: 'general',
        vehicleTitle: 'General Website Enquiry',
        vrm: 'GENERAL',
        fullName,
        email,
        phone,
        message,
        website,
      });
      setSuccess(true);
      setFullName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setWebsite('');
    } catch (err) {
      setErrorMsg(
        getFriendlyErrorMessage(err, 'Could not send your message right now. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const hasRealPhone = !isPlaceholderValue(settings.phone);
  const hasRealEmail = !isPlaceholderValue(settings.email);

  return (
    <div className="mx-auto max-w-[1320px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-lg border border-[#E5E7EB] bg-white px-6 py-6 sm:px-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F3D2E]">
          Enquiries &amp; Viewing Appointments
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#111827]">
          Contact Us
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#4B5563]">
          Speak with our team about listed stock, viewing appointments, or inspection documentation.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section className="space-y-5 rounded-lg border border-[#E5E7EB] bg-white p-6 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-[#111827]">Company Details</h2>

          <dl className="space-y-4 text-sm text-[#374151]">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Business Name
              </dt>
              <dd className="mt-0.5 font-semibold text-[#111827]">{settings.companyName}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Company Registration Number
              </dt>
              <dd className="mt-0.5 font-mono text-xs text-[#4B5563]">[COMPANY NUMBER]</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Telephone
              </dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-[#111827]">
                <Phone className="h-3.5 w-3.5 text-[#0F3D2E]" />
                {hasRealPhone ? (
                  <a href={`tel:${settings.phone.replace(/\s+/g, '')}`} className="hover:underline">
                    {settings.phone}
                  </a>
                ) : (
                  <span>{settings.phone}</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Email
              </dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-[#111827]">
                <Mail className="h-3.5 w-3.5 text-[#0F3D2E]" />
                {hasRealEmail ? (
                  <a href={`mailto:${settings.email}`} className="text-[#0F3D2E] hover:underline">
                    {settings.email}
                  </a>
                ) : (
                  <span>{settings.email}</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Opening Hours
              </dt>
              <dd className="mt-0.5 text-[#4B5563]">{settings.openingHours}</dd>
            </div>
            <div className="space-y-2 border-t border-[#E5E7EB] pt-4">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                <MapPin className="h-3.5 w-3.5 text-[#0F3D2E]" />
                <span>Site Addresses</span>
              </dt>
              <dd className="space-y-1.5 text-xs text-[#4B5563]">
                <p>
                  <strong className="text-[#111827]">Registered Office:</strong> [REGISTERED ADDRESS]
                </p>
                <p>
                  <strong className="text-[#111827]">Site 1:</strong> {settings.addressEnfield}
                </p>
                <p>
                  <strong className="text-[#111827]">Site 2:</strong> {settings.addressHeathrow}
                </p>
                <p>
                  <strong className="text-[#111827]">Site 3:</strong> {settings.addressDartford}
                </p>
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-lg border border-[#E5E7EB] bg-white p-6 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-[#111827]">Send a General Enquiry</h2>
          <p className="mt-1 text-xs text-[#6B7280]">
            Include a registration plate (VRM) or lot number if you are asking about a specific car.
          </p>

          {success ? (
            <div className="mt-5 rounded-md border border-[#BBF7D0] bg-[#EDF4F1] p-4 text-sm text-[#0F3D2E]">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">Enquiry Sent</p>
                  <p className="mt-1 text-xs text-[#1F2937]">
                    Thank you for getting in touch. We have received your message and will respond
                    during business hours.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-[#111827]">
                  Full Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  minLength={ENQUIRY_LIMITS.fullName.min}
                  maxLength={ENQUIRY_LIMITS.fullName.max}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold text-[#111827]"
                  >
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    minLength={ENQUIRY_LIMITS.email.min}
                    maxLength={ENQUIRY_LIMITS.email.max}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.co.uk"
                    className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-xs font-semibold text-[#111827]"
                  >
                    UK Telephone
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    maxLength={ENQUIRY_LIMITS.phone.max}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold text-[#111827]"
                >
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  minLength={ENQUIRY_LIMITS.message.min}
                  maxLength={ENQUIRY_LIMITS.message.max}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>

              {errorMsg && <p className="text-xs font-medium text-[#B91C1C]">{errorMsg}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-md bg-[#0F3D2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16523F] disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{submitting ? 'Sending...' : 'Send Enquiry'}</span>
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};
