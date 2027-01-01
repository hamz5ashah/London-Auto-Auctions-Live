import { validTime, londonNow } from '../../../functions/src/market';
import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, FileCheck2, Loader2, Star, Trash2, Upload, X } from 'lucide-react';
import {
  createNewVehicleId,
  deleteStorageObjectSafe,
  saveVehicle,
  uploadAuctionSheetToStorage,
  uploadVehiclePhotoToStorage,
} from '../../services/cmsFirebase';
import type {
  AuctionGrade,
  FuelType,
  HpiStatus,
  PricingBasis,
  UlezStatus,
  V5cStatus,
  Vehicle,
  VehicleAuctionSheet,
  VehicleImage,
  VehicleInput,
  VehicleStatus,
} from '../../types/cms';
import { getFriendlyErrorMessage, VEHICLE_LIMITS } from '../../utils/validation';

interface VehicleEditorModalProps {
  vehicle: Vehicle | null;
  onClose: () => void;
  onSaved: () => void;
}

const EMPTY_VEHICLE: VehicleInput = {
  vrm: '',
  make: '',
  model: '',
  trim: '',
  year: new Date().getFullYear() - 2,
  mileage: 25000,
  colour: 'Metallic Black',
  fuelType: 'Petrol',
  transmission: 'Automatic',
  engineSize: '2.0L',
  hpiStatus: 'HPI Clear',
  hpiNote: 'Recorded status subject to buyer verification prior to purchase.',
  ulezStatus: 'ULEZ Compliant',
  motExpiry: '',
  v5cStatus: 'V5C Present',
  keysCount: 2,
  lotNumber: '',
  auctionGrade: 'Grade 2',
  location: '',
  serviceHistory: 'Confirm service record on viewing',
  description: '',
  pricingBasis: 'Guide Price',
  priceGbp: 18500,
  buyersPremiumRate: 5.0,
  onlineFeeGbp: 95,
  status: 'Available',
  featured: false,
  published: false,
  auctionAt: '',
  soldOn: '',
  viewingSlots: [],
  coverUrl: '',
  coverThumbUrl: '',
  images: [],
  auctionSheet: null,
};

export const VehicleEditorModal: React.FC<VehicleEditorModalProps> = ({ vehicle, onClose, onSaved }) => {
  const isNew = !vehicle;
  const [vehicleId] = useState<string>(() => vehicle?.id ?? createNewVehicleId());
  const [form, setForm] = useState<VehicleInput>(() =>
    vehicle
      ? {
          vrm: vehicle.vrm,
          isSample: !!vehicle.isSample,
          auctionAt: vehicle.auctionAt || '',
          soldOn: vehicle.soldOn || '',
          viewingSlots: vehicle.viewingSlots || [],
          make: vehicle.make,
          model: vehicle.model,
          trim: vehicle.trim,
          year: vehicle.year,
          mileage: vehicle.mileage,
          colour: vehicle.colour,
          fuelType: vehicle.fuelType,
          transmission: vehicle.transmission,
          engineSize: vehicle.engineSize,
          hpiStatus: vehicle.hpiStatus,
          hpiNote: vehicle.hpiNote,
          ulezStatus: vehicle.ulezStatus,
          motExpiry: vehicle.motExpiry,
          v5cStatus: vehicle.v5cStatus,
          keysCount: vehicle.keysCount,
          lotNumber: vehicle.lotNumber,
          auctionGrade: vehicle.auctionGrade,
          location: vehicle.location,
          serviceHistory: vehicle.serviceHistory,
          description: vehicle.description,
          pricingBasis: vehicle.pricingBasis,
          priceGbp: vehicle.priceGbp,
          buyersPremiumRate: vehicle.buyersPremiumRate,
          onlineFeeGbp: vehicle.onlineFeeGbp,
          status: vehicle.status,
          featured: vehicle.featured,
          published: vehicle.published,
          coverUrl: vehicle.coverUrl,
          coverThumbUrl: vehicle.coverThumbUrl,
          images: vehicle.images,
          auctionSheet: vehicle.auctionSheet,
        }
      : { ...EMPTY_VEHICLE },
  );

  // Track files uploaded during this editing session vs files queued for deletion on Save
  const sessionUploadedPathsRef = useRef<Set<string>>(new Set());
  const pendingDeletePathsRef = useRef<Set<string>>(new Set());

  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadingSheet, setUploadingSheet] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const sheetInputRef = useRef<HTMLInputElement>(null);

  const setField = <K extends keyof VehicleInput>(key: K, value: VehicleInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const syncCoverWithImages = (nextImages: VehicleImage[], preferredCoverUrl?: string) => {
    if (nextImages.length === 0) {
      return { coverUrl: '', coverThumbUrl: '' };
    }
    const chosen =
      (preferredCoverUrl && nextImages.find((img) => img.url === preferredCoverUrl)) || nextImages[0];
    return { coverUrl: chosen.url, coverThumbUrl: chosen.thumbUrl || chosen.url };
  };

  const handlePhotoFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    const remainingSlots = Math.max(0, VEHICLE_LIMITS.maxImages - form.images.length);
    if (remainingSlots === 0) {
      setErrorMsg(`Maximum ${VEHICLE_LIMITS.maxImages} gallery photos per vehicle.`);
      return;
    }

    const files = Array.from(fileList).slice(0, remainingSlots);
    setUploadingPhotos(true);
    try {
      const uploaded: VehicleImage[] = [];
      for (const file of files) {
        const img = await uploadVehiclePhotoToStorage(vehicleId, file);
        if (img.storagePath) sessionUploadedPathsRef.current.add(img.storagePath);
        if (img.thumbStoragePath) sessionUploadedPathsRef.current.add(img.thumbStoragePath);
        uploaded.push(img);
      }
      setForm((prev) => {
        const nextImages = [...prev.images, ...uploaded];
        const cover = syncCoverWithImages(nextImages, prev.coverUrl);
        return { ...prev, images: nextImages, ...cover };
      });
    } catch (err) {
      setErrorMsg(
        getFriendlyErrorMessage(
          err,
          'Photo upload failed. Please ensure Firebase Storage is enabled and try again.',
        ),
      );
    } finally {
      setUploadingPhotos(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleMoveImage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= form.images.length) return;
    const next = [...form.images];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setForm((prev) => ({ ...prev, images: next }));
  };

  const handleSetCover = (img: VehicleImage) => {
    setForm((prev) => ({
      ...prev,
      coverUrl: img.url,
      coverThumbUrl: img.thumbUrl || img.url,
    }));
  };

  // Queue removal in state — do NOT delete from Storage until Save succeeds
  const handleDeleteImage = (img: VehicleImage) => {
    if (img.storagePath) pendingDeletePathsRef.current.add(img.storagePath);
    if (img.thumbStoragePath) pendingDeletePathsRef.current.add(img.thumbStoragePath);

    setForm((prev) => {
      const nextImages = prev.images.filter((i) => i.id !== img.id);
      const cover = syncCoverWithImages(
        nextImages,
        prev.coverUrl === img.url ? undefined : prev.coverUrl,
      );
      return { ...prev, images: nextImages, ...cover };
    });
  };

  const handleSheetUpload = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploadingSheet(true);
    try {
      const previousSheet = form.auctionSheet;
      const nextSheet: VehicleAuctionSheet = await uploadAuctionSheetToStorage(vehicleId, file);
      if (nextSheet.storagePath) sessionUploadedPathsRef.current.add(nextSheet.storagePath);
      if (nextSheet.thumbStoragePath) {
        sessionUploadedPathsRef.current.add(nextSheet.thumbStoragePath);
      }
      // Queue previous sheet for deletion only after Save succeeds
      if (previousSheet?.storagePath) {
        pendingDeletePathsRef.current.add(previousSheet.storagePath);
      }
      if (previousSheet?.thumbStoragePath) {
        pendingDeletePathsRef.current.add(previousSheet.thumbStoragePath);
      }
      setField('auctionSheet', nextSheet);
    } catch (err) {
      setErrorMsg(
        getFriendlyErrorMessage(
          err,
          'Auction sheet upload failed. Please ensure Firebase Storage is enabled and try again.',
        ),
      );
    } finally {
      setUploadingSheet(false);
      if (sheetInputRef.current) sheetInputRef.current.value = '';
    }
  };

  // Queue auction sheet removal — do NOT delete from Storage until Save succeeds
  const handleRemoveSheet = () => {
    if (!form.auctionSheet) return;
    if (form.auctionSheet.storagePath) {
      pendingDeletePathsRef.current.add(form.auctionSheet.storagePath);
    }
    if (form.auctionSheet.thumbStoragePath) {
      pendingDeletePathsRef.current.add(form.auctionSheet.thumbStoragePath);
    }
    setField('auctionSheet', null);
  };

  // On Cancel: delete ONLY files uploaded during this editing session
  const handleCancel = async () => {
    if (saving || cancelling) return;
    setCancelling(true);
    try {
      const toRemove = Array.from(sessionUploadedPathsRef.current);
      if (toRemove.length > 0) {
        await Promise.all(toRemove.map((p) => deleteStorageObjectSafe(p)));
      }
    } finally {
      setCancelling(false);
      onClose();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (form.auctionAt && !validTime(form.auctionAt)) {
      setErrorMsg('Use a valid London sale time outside the clock change.');
      return;
    }
    const slots = form.viewingSlots || [];
    if (
      slots.some((t) => !validTime(t) || !!(form.auctionAt && t >= form.auctionAt)) ||
      new Set(slots).size !== slots.length
    ) {
      setErrorMsg('Enter distinct London viewing times before the auction.');
      return;
    }
    if (!form.lotNumber.trim()) {
      setErrorMsg('Enter the lot number.');
      return;
    }
    const cleanVrm = form.vrm.trim().toUpperCase();
    if (
      cleanVrm.length < VEHICLE_LIMITS.vrm.min ||
      cleanVrm.length > VEHICLE_LIMITS.vrm.max ||
      !VEHICLE_LIMITS.vrm.pattern.test(cleanVrm)
    ) {
      setErrorMsg('UK Registration (VRM) must be 2–12 uppercase letters, numbers, or spaces.');
      return;
    }
    if (!form.make.trim() || !form.model.trim() || !form.trim.trim()) {
      setErrorMsg('Make, Model, and Trim are required.');
      return;
    }
    if (form.location.trim().length < VEHICLE_LIMITS.location.min) {
      setErrorMsg('Auction centre location must be at least 2 characters.');
      return;
    }
    if (form.motExpiry.trim().length < VEHICLE_LIMITS.motExpiry.min) {
      setErrorMsg('MOT expiry must be at least 2 characters (e.g. Oct 2026).');
      return;
    }
    if (form.priceGbp < VEHICLE_LIMITS.priceGbp.min || form.priceGbp > VEHICLE_LIMITS.priceGbp.max) {
      setErrorMsg(
        `Price must be between £${VEHICLE_LIMITS.priceGbp.min.toLocaleString('en-GB')} and £${VEHICLE_LIMITS.priceGbp.max.toLocaleString('en-GB')}.`,
      );
      return;
    }

    setSaving(true);
    try {
      await saveVehicle(vehicleId, { ...form, vrm: cleanVrm }, isNew);

      // Save succeeded: safely remove any queued deleted/replaced Storage objects not referenced in saved form
      const activePaths = new Set<string>();
      for (const img of form.images) {
        if (img.storagePath) activePaths.add(img.storagePath);
        if (img.thumbStoragePath) activePaths.add(img.thumbStoragePath);
      }
      if (form.auctionSheet?.storagePath) activePaths.add(form.auctionSheet.storagePath);
      if (form.auctionSheet?.thumbStoragePath) activePaths.add(form.auctionSheet.thumbStoragePath);

      const obsoletePaths = Array.from(pendingDeletePathsRef.current).filter((p) => !activePaths.has(p));
      if (obsoletePaths.length > 0) {
        await Promise.all(obsoletePaths.map((p) => deleteStorageObjectSafe(p)));
      }
      sessionUploadedPathsRef.current.clear();
      pendingDeletePathsRef.current.clear();
      onSaved();
    } catch (err) {
      setErrorMsg(
        getFriendlyErrorMessage(
          err,
          'Could not save the vehicle listing. Please check all required fields and try again.',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/60 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Add New Vehicle' : `Edit ${form.vrm}`}
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#111827]">
              {isNew ? 'Add UK Auction Vehicle' : `Edit Vehicle · ${form.vrm}`}
            </h2>
            <p className="text-xs text-[#6B7280]">
              Images are optimised to WebP and metadata is stripped before upload. Removals apply once
              you save.
            </p>
          </div>
          <button
            type="button"
            disabled={cancelling || saving}
            onClick={() => void handleCancel()}
            aria-label="Close vehicle editor"
            className="rounded p-1.5 text-[#6B7280] hover:bg-[#F7F8FA] hover:text-[#111827] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Core Identity & UK Registration */}
          <fieldset className="schedule">
            <legend className="font-bold">Sale and viewing schedule · London time</legend>
            <label>
              Auction date and time
              <input
                type="datetime-local"
                value={form.auctionAt || ''}
                onChange={(e) => setField('auctionAt', e.target.value)}
              />
            </label>
            {form.status === 'Sold' && (
              <label>
                Sold on
                <input
                  type="date"
                  max={londonNow().slice(0, 10)}
                  value={form.soldOn || ''}
                  onChange={(e) => setField('soldOn', e.target.value)}
                />
              </label>
            )}
            {(form.viewingSlots || []).map((t, i) => (
              <div key={i} className="flexrow">
                <input
                  aria-label={'Viewing ' + (i + 1)}
                  type="datetime-local"
                  value={t}
                  required
                  onChange={(e) =>
                    setField(
                      'viewingSlots',
                      (form.viewingSlots || []).map((v, j) => (i === j ? e.target.value : v)),
                    )
                  }
                />
                <button
                  type="button"
                  onClick={() =>
                    setField(
                      'viewingSlots',
                      (form.viewingSlots || []).filter((_, j) => j !== i),
                    )
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              disabled={(form.viewingSlots || []).length >= 60}
              className="btn light"
              onClick={() => setField('viewingSlots', [...(form.viewingSlots || []), ''])}
            >
              Add viewing time
            </button>
          </fieldset>
          <fieldset className="space-y-4">
            <legend className="text-xs font-bold uppercase tracking-wider text-[#0F3D2E]">
              1. Vehicle Identity &amp; Auction Lot
            </legend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#111827]">UK VRM Plate *</label>
                <input
                  type="text"
                  required
                  minLength={VEHICLE_LIMITS.vrm.min}
                  maxLength={VEHICLE_LIMITS.vrm.max}
                  value={form.vrm}
                  onChange={(e) => setField('vrm', e.target.value.toUpperCase())}
                  placeholder="LB23 XTR"
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 font-mono text-sm uppercase focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Lot Number *</label>
                <input
                  type="text"
                  required
                  minLength={VEHICLE_LIMITS.lotNumber.min}
                  maxLength={VEHICLE_LIMITS.lotNumber.max}
                  value={form.lotNumber}
                  onChange={(e) => setField('lotNumber', e.target.value)}
                  placeholder="LOT 130"
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Auction Grade *</label>
                <select
                  value={form.auctionGrade}
                  onChange={(e) => setField('auctionGrade', e.target.value as AuctionGrade)}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                >
                  <option value="Grade 1">Grade 1 (Mint / Near New)</option>
                  <option value="Grade 2">Grade 2 (Clean)</option>
                  <option value="Grade 3">Grade 3 (Average Wear)</option>
                  <option value="Grade 4">Grade 4 (Trade / Paint Required)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Make *</label>
                <input
                  type="text"
                  required
                  minLength={VEHICLE_LIMITS.make.min}
                  maxLength={VEHICLE_LIMITS.make.max}
                  value={form.make}
                  onChange={(e) => setField('make', e.target.value)}
                  placeholder="Land Rover"
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Model *</label>
                <input
                  type="text"
                  required
                  minLength={VEHICLE_LIMITS.model.min}
                  maxLength={VEHICLE_LIMITS.model.max}
                  value={form.model}
                  onChange={(e) => setField('model', e.target.value)}
                  placeholder="Defender 110"
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Trim / Spec *</label>
                <input
                  type="text"
                  required
                  minLength={VEHICLE_LIMITS.trim.min}
                  maxLength={VEHICLE_LIMITS.trim.max}
                  value={form.trim}
                  onChange={(e) => setField('trim', e.target.value)}
                  placeholder="3.0 D250 SE Auto 4WD"
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Year *</label>
                <input
                  type="number"
                  min={VEHICLE_LIMITS.year.min}
                  max={VEHICLE_LIMITS.year.max}
                  required
                  value={form.year}
                  onChange={(e) => setField('year', Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm tabular-nums focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Mileage *</label>
                <input
                  type="number"
                  min={VEHICLE_LIMITS.mileage.min}
                  max={VEHICLE_LIMITS.mileage.max}
                  required
                  value={form.mileage}
                  onChange={(e) => setField('mileage', Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm tabular-nums focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Fuel Type</label>
                <select
                  value={form.fuelType}
                  onChange={(e) => setField('fuelType', e.target.value as FuelType)}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                >
                  <option value="Petrol">Petrol</option>
                  <option value="Diesel">Diesel</option>
                  <option value="Plug-in Hybrid">Plug-in Hybrid</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Electric">Electric</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Colour *</label>
                <input
                  type="text"
                  required
                  minLength={VEHICLE_LIMITS.colour.min}
                  maxLength={VEHICLE_LIMITS.colour.max}
                  value={form.colour}
                  onChange={(e) => setField('colour', e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Transmission *</label>
                <input
                  type="text"
                  required
                  minLength={VEHICLE_LIMITS.transmission.min}
                  maxLength={VEHICLE_LIMITS.transmission.max}
                  value={form.transmission}
                  onChange={(e) => setField('transmission', e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Engine Size *</label>
                <input
                  type="text"
                  required
                  minLength={VEHICLE_LIMITS.engineSize.min}
                  maxLength={VEHICLE_LIMITS.engineSize.max}
                  value={form.engineSize}
                  onChange={(e) => setField('engineSize', e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Auction Centre *</label>
                <input
                  type="text"
                  required
                  minLength={VEHICLE_LIMITS.location.min}
                  maxLength={VEHICLE_LIMITS.location.max}
                  value={form.location}
                  onChange={(e) => setField('location', e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
            </div>
          </fieldset>

          {/* UK Provenance: HPI, ULEZ, MOT, V5C, Keys */}
          <fieldset className="space-y-4 border-t border-[#E5E7EB] pt-5">
            <legend className="text-xs font-bold uppercase tracking-wider text-[#0F3D2E]">
              2. UK Provenance (HPI, ULEZ, MOT, V5C &amp; Keys)
            </legend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#111827]">HPI Status</label>
                <select
                  value={form.hpiStatus}
                  onChange={(e) => setField('hpiStatus', e.target.value as HpiStatus)}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                >
                  <option value="HPI Clear">HPI Clear</option>
                  <option value="Cat N">Cat N (Non-Structural)</option>
                  <option value="Cat S">Cat S (Structural)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">ULEZ Status</label>
                <select
                  value={form.ulezStatus}
                  onChange={(e) => setField('ulezStatus', e.target.value as UlezStatus)}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                >
                  <option value="ULEZ Compliant">ULEZ Compliant</option>
                  <option value="ULEZ Exempt">ULEZ Exempt (EV / Historic)</option>
                  <option value="Non-ULEZ">Non-ULEZ</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">V5C Logbook</label>
                <select
                  value={form.v5cStatus}
                  onChange={(e) => setField('v5cStatus', e.target.value as V5cStatus)}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                >
                  <option value="V5C Present">V5C Present</option>
                  <option value="V5C Applied For (V62)">V5C Applied For (V62)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#111827]">MOT Expiry *</label>
                <input
                  type="text"
                  required
                  minLength={VEHICLE_LIMITS.motExpiry.min}
                  maxLength={VEHICLE_LIMITS.motExpiry.max}
                  value={form.motExpiry}
                  onChange={(e) => setField('motExpiry', e.target.value)}
                  placeholder="Nov 2026"
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Keys Count</label>
                <input
                  type="number"
                  min={VEHICLE_LIMITS.keysCount.min}
                  max={VEHICLE_LIMITS.keysCount.max}
                  value={form.keysCount}
                  onChange={(e) => setField('keysCount', Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm tabular-nums focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Service History</label>
                <input
                  type="text"
                  maxLength={VEHICLE_LIMITS.serviceHistory.max}
                  value={form.serviceHistory}
                  onChange={(e) => setField('serviceHistory', e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827]">
                HPI / Category Disclosure Note
              </label>
              <input
                type="text"
                maxLength={VEHICLE_LIMITS.hpiNote.max}
                value={form.hpiNote}
                onChange={(e) => setField('hpiNote', e.target.value)}
                className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
              />
            </div>
          </fieldset>

          {/* Pricing, Buyer's Premium & Visibility */}
          <fieldset className="space-y-4 border-t border-[#E5E7EB] pt-5">
            <legend className="text-xs font-bold uppercase tracking-wider text-[#0F3D2E]">
              3. Pricing, Buyer’s Premium &amp; Publication Status
            </legend>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Pricing Basis</label>
                <select
                  value={form.pricingBasis}
                  onChange={(e) => setField('pricingBasis', e.target.value as PricingBasis)}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                >
                  <option value="Guide Price">Guide Price</option>
                  <option value="Reserve Met">Reserve Met</option>
                  <option value="Near Reserve">Near Reserve</option>
                  <option value="Buy It Now">Buy It Now</option>
                  <option value="Hammer Sold">Hammer Sold</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Price (£ GBP) *</label>
                <input
                  type="number"
                  min={VEHICLE_LIMITS.priceGbp.min}
                  max={VEHICLE_LIMITS.priceGbp.max}
                  required
                  value={form.priceGbp}
                  onChange={(e) => setField('priceGbp', Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm tabular-nums focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Buyer’s Premium (%)</label>
                <input
                  type="number"
                  step="0.5"
                  min={VEHICLE_LIMITS.buyersPremiumRate.min}
                  max={VEHICLE_LIMITS.buyersPremiumRate.max}
                  value={form.buyersPremiumRate}
                  onChange={(e) => setField('buyersPremiumRate', Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm tabular-nums focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Online Fee (£)</label>
                <input
                  type="number"
                  min={VEHICLE_LIMITS.onlineFeeGbp.min}
                  max={VEHICLE_LIMITS.onlineFeeGbp.max}
                  value={form.onlineFeeGbp}
                  onChange={(e) => setField('onlineFeeGbp', Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm tabular-nums focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setField('status', e.target.value as VehicleStatus)}
                  className="mt-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                >
                  <option value="Upcoming">Upcoming</option>
                  <option value="Available">Available</option>
                  <option value="Under Offer">Under Offer</option>
                  <option value="Sold">Sold</option>
                </select>
              </div>
              <label className="mt-5 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111827]">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setField('featured', e.target.checked)}
                  className="h-4 w-4 accent-[#0F3D2E]"
                />
                <span>Featured on Homepage</span>
              </label>
              <label className="mt-5 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111827]">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setField('published', e.target.checked)}
                  className="h-4 w-4 accent-[#0F3D2E]"
                />
                <span>Published to Public Catalogue</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827]">
                Auctioneer’s Description
              </label>
              <textarea
                rows={3}
                maxLength={VEHICLE_LIMITS.description.max}
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="Describe specification, condition notes, keys, and inspection highlights..."
                className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
              />
            </div>
          </fieldset>

          {/* Drag-and-Drop Multi-Photo Upload + Reorder + Cover Picker */}
          <fieldset className="space-y-4 border-t border-[#E5E7EB] pt-5">
            <legend className="text-xs font-bold uppercase tracking-wider text-[#0F3D2E]">
              4. Vehicle Gallery Photos (Auto-WebP 1600px + 480px Thumbnails)
            </legend>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                void handlePhotoFiles(e.dataTransfer.files);
              }}
              className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
                dragOver ? 'border-[#0F3D2E] bg-[#EDF4F1]' : 'border-[#D1D5DB] bg-[#F7F8FA]'
              }`}
            >
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => void handlePhotoFiles(e.target.files)}
                className="hidden"
              />
              {uploadingPhotos ? (
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0F3D2E]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Optimising to WebP &amp; uploading...</span>
                </div>
              ) : (
                <>
                  <Upload className="h-6 w-6 text-[#0F3D2E]" />
                  <p className="mt-2 text-xs font-semibold text-[#111827]">
                    Drag and drop vehicle photos here, or browse files
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6B7280]">
                    JPG, PNG, or WebP · Compressed to 1600px + 480px cards (max 20)
                  </p>
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="mt-3 rounded-md border border-[#0F3D2E] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F3D2E] hover:bg-[#0F3D2E] hover:text-white"
                  >
                    Select Photos
                  </button>
                </>
              )}
            </div>

            {form.images.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {form.images.map((img, idx) => {
                  const isCover = form.coverUrl === img.url;
                  return (
                    <div
                      key={img.id || idx}
                      className={`overflow-hidden rounded-md border bg-white ${
                        isCover ? 'border-[#0F3D2E] ring-1 ring-[#0F3D2E]' : 'border-[#E5E7EB]'
                      }`}
                    >
                      <div className="relative aspect-[16/10] bg-[#111827]">
                        <img
                          src={img.thumbUrl || img.url}
                          alt={img.caption || `Photo ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        {isCover && (
                          <span className="absolute left-1.5 top-1.5 rounded bg-[#0F3D2E] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            Cover
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1 p-1.5">
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveImage(idx, -1)}
                            title="Move left"
                            className="rounded p-1 text-[#4B5563] hover:bg-[#F3F4F6] disabled:opacity-30"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === form.images.length - 1}
                            onClick={() => handleMoveImage(idx, 1)}
                            title="Move right"
                            className="rounded p-1 text-[#4B5563] hover:bg-[#F3F4F6] disabled:opacity-30"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-0.5">
                          {!isCover && (
                            <button
                              type="button"
                              onClick={() => handleSetCover(img)}
                              title="Set as cover photo"
                              className="rounded p-1 text-[#4B5563] hover:bg-[#EDF4F1] hover:text-[#0F3D2E]"
                            >
                              <Star className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteImage(img)}
                            title="Remove photo (applied when saved)"
                            className="rounded p-1 text-[#B91C1C] hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </fieldset>

          {/* High-Res Auction Sheet Upload */}
          <fieldset className="space-y-3 border-t border-[#E5E7EB] pt-5">
            <legend className="text-xs font-bold uppercase tracking-wider text-[#0F3D2E]">
              5. High-Resolution Auction Sheet (Re-Encoded to Strip EXIF/GPS, Up to 2400px)
            </legend>
            <input
              ref={sheetInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleSheetUpload(e.target.files)}
              className="hidden"
            />
            {form.auctionSheet ? (
              <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <img
                    src={form.auctionSheet.thumbUrl || form.auctionSheet.url}
                    alt="Auction sheet preview"
                    className="h-16 w-14 rounded border border-[#D1D5DB] object-cover"
                  />
                  <div className="text-xs">
                    <p className="flex items-center gap-1 font-semibold text-[#0F3D2E]">
                      <FileCheck2 className="h-4 w-4" />
                      <span>Auction Sheet Attached</span>
                    </p>
                    <p className="mt-0.5 text-[#6B7280]">
                      Resolution: {form.auctionSheet.width}×{form.auctionSheet.height}px
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingSheet}
                    onClick={() => sheetInputRef.current?.click()}
                    className="rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6]"
                  >
                    Replace Sheet
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveSheet}
                    className="rounded-md border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-dashed border-[#D1D5DB] bg-[#F7F8FA] p-4 sm:flex-row sm:items-center">
                <div className="text-xs text-[#4B5563]">
                  <p className="font-semibold text-[#111827]">Upload Scanned Auction Sheet</p>
                  <p className="mt-0.5">
                    Re-encoded at up to 2400px high clarity so inspection grades remain legible while
                    stripping camera metadata and GPS tags.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={uploadingSheet}
                  onClick={() => sheetInputRef.current?.click()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#0F3D2E] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F3D2E] hover:bg-[#0F3D2E] hover:text-white"
                >
                  {uploadingSheet ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>{uploadingSheet ? 'Uploading Sheet...' : 'Upload Auction Sheet'}</span>
                </button>
              </div>
            )}
          </fieldset>

          {errorMsg && (
            <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#991B1B]">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#E5E7EB] pt-4">
            <button
              type="button"
              disabled={saving || cancelling}
              onClick={() => void handleCancel()}
              className="rounded-md border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F7F8FA] disabled:opacity-50"
            >
              {cancelling ? 'Cleaning up...' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving || uploadingPhotos || uploadingSheet || cancelling}
              className="inline-flex items-center gap-2 rounded-md bg-[#0F3D2E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#16523F] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{isNew ? 'Create Vehicle Listing' : 'Save Vehicle Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
