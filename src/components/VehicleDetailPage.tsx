import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileSearch,
  Loader2,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { fetchVehicleById, submitVehicleEnquiry } from '../services/cmsFirebase';
import type { SiteSettings, Vehicle } from '../types/cms';
import {
  calculateVehicleFeeEstimate,
  formatGBP,
  formatMileage,
} from '../utils/auctionLogic';
import { getFriendlyErrorMessage } from '../utils/validation';
import { VrmPlate } from './VrmPlate';

interface VehicleDetailPageProps {
  vehicleId: string;
  settings: SiteSettings;
  onBack: () => void;
}

export const VehicleDetailPage: React.FC<VehicleDetailPageProps> = ({
  vehicleId,
  settings,
  onBack,
}) => {
  const {
    data: vehicle,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['vehicle', vehicleId],
    queryFn: () => fetchVehicleById(vehicleId),
    staleTime: 3 * 60 * 1000,
  });

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [sheetModalOpen, setSheetModalOpen] = useState(false);
  const [sheetZoom, setSheetZoom] = useState(1);
  const [calculatorPrice, setCalculatorPrice] = useState<number>(0);

  // Enquiry form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [enquirySuccess, setEnquirySuccess] = useState(false);
  const [enquiryError, setEnquiryError] = useState<string | null>(null);

  useEffect(() => {
    const brand = settings.companyName.startsWith('[')
      ? 'UK Auction Vehicle Catalogue'
      : settings.companyName;
    if (vehicle) {
      document.title = `${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.vrm}) — ${brand}`;
      setCalculatorPrice(vehicle.priceGbp);
      setSelectedImageIdx(0);
      setMessage(
        `Hello, I would like to enquire about ${vehicle.lotNumber} — ${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.vrm}) and arrange a viewing or inspection confirmation.`
      );
    } else if (!isLoading) {
      document.title = `Vehicle Not Found — ${brand}`;
    }
  }, [vehicle?.id, isLoading, settings.companyName]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-sm text-[#4B5563]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F3D2E]" />
          <span>Loading vehicle details...</span>
        </div>
      </div>
    );
  }

  if (isError || !vehicle) {
    return (
      <div className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3D2E] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Catalogue</span>
        </button>
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-8 text-center">
          <h1 className="font-display text-lg font-bold text-[#111827]">
            Vehicle Not Found or Unpublished
          </h1>
          <p className="mt-2 text-sm text-[#4B5563]">
            This lot may have been withdrawn or removed from the public catalogue.
          </p>
        </div>
      </div>
    );
  }

  const gallery =
    vehicle.images.length > 0
      ? vehicle.images
      : vehicle.coverUrl
        ? [
            {
              id: 'cover',
              url: vehicle.coverUrl,
              thumbUrl: vehicle.coverThumbUrl || vehicle.coverUrl,
              storagePath: '',
              thumbStoragePath: '',
              caption: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
              width: 1600,
              height: 900,
            },
          ]
        : [];

  const activePhoto = gallery[selectedImageIdx] ?? gallery[0] ?? null;
  const estimate = calculateVehicleFeeEstimate(
    calculatorPrice || vehicle.priceGbp,
    vehicle.buyersPremiumRate,
    vehicle.onlineFeeGbp
  );

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnquiryError(null);
    if (fullName.trim().length < 2 || !email.includes('@') || message.trim().length < 5) {
      setEnquiryError('Please provide your name, a valid email address, and a brief enquiry message.');
      return;
    }
    setSubmittingEnquiry(true);
    try {
      await submitVehicleEnquiry({
        vehicleId: vehicle.id,
        vehicleTitle: `${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.lotNumber})`,
        vrm: vehicle.vrm,
        fullName,
        email,
        phone,
        message,
        website,
      });
      setEnquirySuccess(true);
      setFullName('');
      setEmail('');
      setPhone('');
      setWebsite('');
    } catch (err) {
      setEnquiryError(
        getFriendlyErrorMessage(
          err,
          'Could not send your enquiry right now. Please try again shortly.'
        )
      );
    } finally {
      setSubmittingEnquiry(false);
    }
  };

  const renderHpiBanner = (v: Vehicle) => {
    if (v.hpiStatus === 'Cat S') {
      return (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#7F1D1D]">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
            <div>
              <p className="font-bold text-[#991B1B]">
                Category S (Structural Damage Recorded)
              </p>
              <p className="mt-1 leading-relaxed">{v.hpiNote}</p>
            </div>
          </div>
        </div>
      );
    }
    if (v.hpiStatus === 'Cat N') {
      return (
        <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#78350F]">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
            <div>
              <p className="font-bold text-[#92400E]">
                Category N (Non-Structural Damage Recorded)
              </p>
              <p className="mt-1 leading-relaxed">{v.hpiNote}</p>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="rounded-lg border border-[#BBF7D0] bg-[#EDF4F1] p-4 text-xs text-[#0F3D2E]">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D2E]" />
          <div>
            <p className="font-bold">Recorded as HPI Clear — Confirm Independently</p>
            <p className="mt-1 leading-relaxed text-[#1F2937]">
              {v.hpiNote} Buyers should complete their own independent HPI and DVSA MOT checks
              prior to purchase.
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-7 sm:px-6 lg:px-8">
      {/* Strictly Ad-Free Vehicle Detail Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3D2E] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Catalogue</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-[#6B7280]">
          <span className="font-mono font-semibold text-[#111827]">{vehicle.lotNumber}</span>
          <span>•</span>
          <span>{vehicle.location}</span>
          <span>•</span>
          <span className="font-semibold text-[#0F3D2E]">{vehicle.status}</span>
        </div>
      </div>

      {vehicle.isSample && (
        <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#78350F]">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
            <div>
              <p className="font-bold text-[#92400E]">
                Sample Listing — Catalogue Demonstration Only
              </p>
              <p className="mt-0.5 leading-relaxed">
                This vehicle is an example listing included to illustrate the catalogue layout and
                is not offered for sale.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main 12-Column Detail Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Gallery + Provenance Specs (7 cols) */}
        <div className="space-y-6 lg:col-span-7">
          {/* Vehicle Title + VRM */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <VrmPlate vrm={vehicle.vrm} size="md" />
              <span className="rounded border border-[#E5E7EB] bg-white px-2.5 py-1 font-mono text-xs font-semibold text-[#111827]">
                {vehicle.auctionGrade}
              </span>
              <span className="rounded bg-[#0F3D2E] px-2.5 py-1 text-xs font-semibold text-white">
                {vehicle.status}
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
              {vehicle.year} {vehicle.make} {vehicle.model}
            </h1>
            <p className="text-sm text-[#4B5563]">{vehicle.trim}</p>
          </div>

          {/* Primary Photo & Thumbnails */}
          <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
            <div className="aspect-[16/10] w-full bg-[#111827]">
              {activePhoto ? (
                <img
                  src={activePhoto.url}
                  alt={activePhoto.caption || `${vehicle.year} ${vehicle.make} ${vehicle.model}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#9CA3AF]">
                  No photographs uploaded for this vehicle yet.
                </div>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-5 gap-2 border-t border-[#E5E7EB] p-3 sm:grid-cols-6">
                {gallery.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`aspect-[16/10] overflow-hidden rounded border-2 transition-colors ${
                      idx === selectedImageIdx
                        ? 'border-[#0F3D2E]'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.thumbUrl || img.url}
                      alt={img.caption || `Photo ${idx + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* HPI Notice */}
          {renderHpiBanner(vehicle)}

          {/* High-Res Auction Sheet Card */}
          <div className="flex flex-col justify-between gap-4 rounded-lg border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              {vehicle.auctionSheet?.thumbUrl ? (
                <img
                  src={vehicle.auctionSheet.thumbUrl}
                  alt="Auction sheet thumbnail"
                  loading="lazy"
                  className="h-16 w-14 shrink-0 rounded border border-[#E5E7EB] object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-[#E5E7EB] bg-[#F7F8FA] text-[#0F3D2E]">
                  <FileSearch className="h-5 w-5" />
                </div>
              )}
              <div>
                <h2 className="font-display text-sm font-bold text-[#111827]">
                  Inspection &amp; Auction Sheet
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
                  {vehicle.auctionSheet
                    ? `High-resolution appraisal document (${vehicle.auctionSheet.width}×${vehicle.auctionSheet.height}px) ready for zoomed inspection.`
                    : `Assigned ${vehicle.auctionGrade} at ${vehicle.location}. Request a copy via the enquiry desk if the scanned sheet is still being processed.`}
                </p>
              </div>
            </div>

            {vehicle.auctionSheet && (
              <button
                type="button"
                onClick={() => {
                  setSheetZoom(1);
                  setSheetModalOpen(true);
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#0F3D2E] bg-[#EDF4F1] px-3.5 py-2 text-xs font-semibold text-[#0F3D2E] hover:bg-[#0F3D2E] hover:text-white"
              >
                <ZoomIn className="h-3.5 w-3.5" />
                <span>Inspect High-Res Sheet</span>
              </button>
            )}
          </div>

          {/* Complete UK Vehicle Specifications Table */}
          <section className="rounded-lg border border-[#E5E7EB] bg-white p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-[#111827]">
              UK Provenance &amp; Technical Specification
            </h2>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6B7280]">
                  Registration (VRM)
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#111827]">{vehicle.vrm}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6B7280]">Mileage</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-[#111827]">
                  {formatMileage(vehicle.mileage)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6B7280]">
                  London ULEZ
                </dt>
                <dd className="mt-0.5 font-semibold text-[#111827]">{vehicle.ulezStatus}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6B7280]">MOT Expiry</dt>
                <dd className="mt-0.5 font-semibold text-[#111827]">{vehicle.motExpiry}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6B7280]">
                  V5C Logbook
                </dt>
                <dd className="mt-0.5 font-semibold text-[#111827]">{vehicle.v5cStatus}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6B7280]">Keys</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-[#111827]">
                  {vehicle.keysCount} {vehicle.keysCount === 1 ? 'Key' : 'Keys'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6B7280]">Fuel Type</dt>
                <dd className="mt-0.5 font-medium text-[#111827]">{vehicle.fuelType}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6B7280]">Engine</dt>
                <dd className="mt-0.5 font-medium text-[#111827]">{vehicle.engineSize}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6B7280]">
                  Transmission
                </dt>
                <dd className="mt-0.5 font-medium text-[#111827]">{vehicle.transmission}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6B7280]">Colour</dt>
                <dd className="mt-0.5 font-medium text-[#111827]">{vehicle.colour}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[11px] uppercase tracking-wider text-[#6B7280]">
                  Service History
                </dt>
                <dd className="mt-0.5 font-medium text-[#111827]">
                  {vehicle.serviceHistory || 'Confirm at viewing'}
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-[#E5E7EB] pt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#111827]">
                Auctioneer’s Notes
              </h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#374151]">
                {vehicle.description}
              </p>
            </div>
          </section>
        </div>

        {/* Right Column: Pricing, Live Buyer's Premium Calculator & Enquiry Desk (5 cols) */}
        <div className="space-y-6 lg:col-span-5">
          {/* Pricing & Buyer's Premium Estimator */}
          <section className="rounded-lg border border-[#E5E7EB] bg-white p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  {vehicle.pricingBasis}
                </p>
                <p className="mt-1 font-display text-3xl font-bold tabular-nums text-[#111827]">
                  {formatGBP(vehicle.priceGbp)}
                </p>
              </div>
              <div className="text-right text-xs text-[#4B5563]">
                <p className="inline-flex items-center gap-1 font-medium text-[#111827]">
                  <MapPin className="h-3.5 w-3.5 text-[#0F3D2E]" />
                  <span>{vehicle.location}</span>
                </p>
                <p className="mt-1 font-mono text-[11px] text-[#6B7280]">{vehicle.lotNumber}</p>
              </div>
            </div>

            {/* Interactive Total Landed Cost Calculator */}
            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="estimator-price"
                  className="text-xs font-semibold text-[#111827]"
                >
                  Buyer’s Premium &amp; Total Estimate (£)
                </label>
                <span className="text-[11px] text-[#6B7280]">
                  Rate: {vehicle.buyersPremiumRate}%
                </span>
              </div>

              <input
                id="estimator-price"
                type="number"
                min={100}
                step={250}
                value={calculatorPrice}
                onChange={(e) => setCalculatorPrice(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-md border border-[#D1D5DB] bg-[#F7F8FA] px-3 py-2 font-mono text-sm font-semibold tabular-nums text-[#111827] focus:border-[#0F3D2E] focus:bg-white focus:outline-none"
              />

              <dl className="space-y-2 rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-4 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#4B5563]">Hammer / Vehicle Price</dt>
                  <dd className="font-semibold tabular-nums text-[#111827]">
                    {formatGBP(estimate.vehiclePrice)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#4B5563]">
                    Buyer’s Premium ({estimate.buyersPremiumRate}%, min £350)
                  </dt>
                  <dd className="font-medium tabular-nums text-[#111827]">
                    {formatGBP(estimate.buyersPremium)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#4B5563]">Online Admin / Live Fee</dt>
                  <dd className="font-medium tabular-nums text-[#111827]">
                    {formatGBP(estimate.onlineFee)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#4B5563]">UK VAT (20% on fees only)</dt>
                  <dd className="font-medium tabular-nums text-[#111827]">
                    {formatGBP(estimate.vatOnFees)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#D1D5DB] pt-2.5 text-sm font-bold text-[#0F3D2E]">
                  <dt>Estimated Total Payable</dt>
                  <dd className="tabular-nums">{formatGBP(estimate.totalPayable)}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#E5E7EB] pt-4 text-xs text-[#4B5563]">
              <span>Prefer to telephone our sales desk?</span>
              {settings.phone.trim() && !settings.phone.trim().startsWith('[') ? (
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1 font-semibold tabular-nums text-[#0F3D2E] hover:underline"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>{settings.phone}</span>
                </a>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold text-[#6B7280]">
                  <Phone className="h-3.5 w-3.5" />
                  <span>{settings.phone}</span>
                </span>
              )}
            </div>
          </section>

          {/* Direct Buyer Enquiry Form */}
          <section className="rounded-lg border border-[#E5E7EB] bg-white p-6">
            <h2 className="font-display text-base font-bold text-[#111827]">
              Enquire or Request Viewing
            </h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              Send an enquiry to our team with registration {vehicle.vrm} attached.
            </p>

            {enquirySuccess ? (
              <div className="mt-4 rounded-md border border-[#BBF7D0] bg-[#EDF4F1] p-4 text-sm text-[#0F3D2E]">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-semibold">Enquiry Received</p>
                    <p className="mt-1 text-xs text-[#1F2937]">
                      Thank you. Our auction desk has logged your enquiry for {vehicle.vrm} and
                      will respond shortly during UK office hours.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="mt-4 space-y-3.5">
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="enq-website">Website</label>
                  <input
                    id="enq-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="enq-name" className="block text-xs font-semibold text-[#111827]">
                    Full Name *
                  </label>
                  <input
                    id="enq-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Oliver Bennett"
                    className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="enq-email"
                      className="block text-xs font-semibold text-[#111827]"
                    >
                      Email Address *
                    </label>
                    <input
                      id="enq-email"
                      type="email"
                      required
                      minLength={5}
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.co.uk"
                      className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="enq-phone"
                      className="block text-xs font-semibold text-[#111827]"
                    >
                      UK Telephone
                    </label>
                    <input
                      id="enq-phone"
                      type="tel"
                      maxLength={32}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="07700 900123"
                      className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="enq-msg" className="block text-xs font-semibold text-[#111827]">
                    Message *
                  </label>
                  <textarea
                    id="enq-msg"
                    rows={4}
                    required
                    minLength={5}
                    maxLength={1200}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
                  />
                </div>

                {enquiryError && (
                  <p className="text-xs font-medium text-[#B91C1C]">{enquiryError}</p>
                )}

                <button
                  type="submit"
                  disabled={submittingEnquiry}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#0F3D2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#16523F] disabled:opacity-60"
                >
                  {submittingEnquiry ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>{submittingEnquiry ? 'Sending Enquiry...' : 'Send Vehicle Enquiry'}</span>
                </button>
              </form>
            )}
          </section>
        </div>
      </div>

      {/* High-Resolution Zoomable Auction Sheet Modal */}
      {sheetModalOpen && vehicle.auctionSheet && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="High-Resolution Auction Sheet"
        >
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3.5">
              <div>
                <h2 className="font-display text-sm font-bold text-[#111827]">
                  Auction Sheet · {vehicle.lotNumber} ({vehicle.vrm})
                </h2>
                <p className="text-xs text-[#6B7280]">
                  {vehicle.auctionSheet.width}×{vehicle.auctionSheet.height}px high-clarity scan
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSheetZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                  aria-label="Zoom out"
                  className="rounded border border-[#D1D5DB] p-1.5 text-[#111827] hover:bg-[#F7F8FA]"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-[44px] text-center font-mono text-xs font-semibold tabular-nums text-[#111827]">
                  {Math.round(sheetZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setSheetZoom((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))))}
                  aria-label="Zoom in"
                  className="rounded border border-[#D1D5DB] p-1.5 text-[#111827] hover:bg-[#F7F8FA]"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSheetModalOpen(false)}
                  aria-label="Close auction sheet"
                  className="ml-2 rounded p-1.5 text-[#6B7280] hover:bg-[#F7F8FA] hover:text-[#111827]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-[#F3F4F6] p-4">
              <div className="flex justify-center">
                <img
                  src={vehicle.auctionSheet.url}
                  alt={`High-resolution auction sheet for ${vehicle.vrm}`}
                  style={{ width: `${sheetZoom * 100}%`, maxWidth: 'none' }}
                  className="rounded border border-[#D1D5DB] bg-white shadow-sm"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
