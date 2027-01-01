import React, { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  deleteSponsorWithMedia,
  deleteStorageObjectSafe,
  fetchAdSlots,
  fetchAllSponsorsAdmin,
  saveAdSlot,
  saveSponsor,
  uploadMediaImageToStorage,
} from '../../services/cmsFirebase';
import type {
  AdPlacement,
  AdSlot,
  AdSlotMode,
  Sponsor,
  SponsorInput,
} from '../../types/cms';
import { getFriendlyErrorMessage, SPONSOR_LIMITS } from '../../utils/validation';

const DEFAULT_SLOTS: Omit<AdSlot, 'updatedAtMs'>[] = [
  {
    slotId: 'guides_top',
    label: 'Buyer Guides Header Banner',
    visibility: 'public',
    mode: 'direct',
    adsenseSlotId: '',
    reservedHeightPx: 112,
  },
  {
    slotId: 'catalogue_mid',
    label: 'Catalogue Mid-Feed Banner',
    visibility: 'public',
    mode: 'off',
    adsenseSlotId: '',
    reservedHeightPx: 104,
  },
];

const EMPTY_SPONSOR: SponsorInput = {
  name: '',
  headline: '',
  subtext: '',
  ctaLabel: 'Learn More',
  targetUrl: 'https://',
  placement: 'guides_top',
  bannerUrl: '',
  bannerStoragePath: '',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '2027-12-31',
  active: true,
};

export const AdminAdsTab: React.FC = () => {
  const queryClient = useQueryClient();
  const slotsQuery = useQuery({
    queryKey: ['adSlots'],
    queryFn: fetchAdSlots,
    staleTime: 60 * 1000,
  });
  const sponsorsQuery = useQuery({
    queryKey: ['admin', 'sponsors'],
    queryFn: fetchAllSponsorsAdmin,
    staleTime: 60 * 1000,
  });

  const [savingSlotId, setSavingSlotId] = useState<string | null>(null);
  const [editingSponsorId, setEditingSponsorId] = useState<string | null | undefined>(undefined);
  const [sponsorForm, setSponsorForm] = useState<SponsorInput>({ ...EMPTY_SPONSOR });
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [savingSponsor, setSavingSponsor] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const sessionUploadedPathsRef = useRef<Set<string>>(new Set());
  const pendingDeletePathsRef = useRef<Set<string>>(new Set());

  const mergedSlots = DEFAULT_SLOTS.map((def) => {
    const found = slotsQuery.data?.find((s) => s.slotId === def.slotId);
    return found ?? { ...def, updatedAtMs: 0 };
  });

  const handleUpdateSlot = async (
    slot: AdSlot,
    patch: Partial<Pick<AdSlot, 'mode' | 'adsenseSlotId' | 'reservedHeightPx'>>
  ) => {
    setSavingSlotId(slot.slotId);
    try {
      await saveAdSlot({
        slotId: slot.slotId,
        label: slot.label,
        visibility: 'public',
        mode: patch.mode ?? slot.mode,
        adsenseSlotId: (patch.adsenseSlotId ?? slot.adsenseSlotId).slice(
          0,
          SPONSOR_LIMITS.adsenseSlotId.max
        ),
        reservedHeightPx: Math.max(
          SPONSOR_LIMITS.reservedHeightPx.min,
          Math.min(SPONSOR_LIMITS.reservedHeightPx.max, patch.reservedHeightPx ?? slot.reservedHeightPx)
        ),
      });
      await queryClient.invalidateQueries({ queryKey: ['adSlots'] });
    } finally {
      setSavingSlotId(null);
    }
  };

  const handleCancelSponsor = async () => {
    const uploaded = Array.from(sessionUploadedPathsRef.current);
    sessionUploadedPathsRef.current.clear();
    pendingDeletePathsRef.current.clear();
    if (uploaded.length > 0) {
      await Promise.all(uploaded.map((p) => deleteStorageObjectSafe(p)));
    }
    setEditingSponsorId(undefined);
  };

  const handleBannerUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingBanner(true);
    setErrorMsg(null);
    try {
      const oldPath = sponsorForm.bannerStoragePath;
      const uploaded = await uploadMediaImageToStorage('sponsors', file);
      sessionUploadedPathsRef.current.add(uploaded.storagePath);
      if (oldPath) pendingDeletePathsRef.current.add(oldPath);
      setSponsorForm((p) => ({
        ...p,
        bannerUrl: uploaded.url,
        bannerStoragePath: uploaded.storagePath,
      }));
    } catch (err) {
      setErrorMsg(getFriendlyErrorMessage(err, 'Banner upload failed. Please try again.'));
    } finally {
      setUploadingBanner(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSaveSponsor = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (sponsorForm.name.trim().length < SPONSOR_LIMITS.name.min) {
      setErrorMsg(`Partner name must be at least ${SPONSOR_LIMITS.name.min} characters.`);
      return;
    }
    if (sponsorForm.headline.trim().length < SPONSOR_LIMITS.headline.min) {
      setErrorMsg(`Headline must be at least ${SPONSOR_LIMITS.headline.min} characters.`);
      return;
    }
    if (sponsorForm.subtext.trim().length < SPONSOR_LIMITS.subtext.min) {
      setErrorMsg(`Subtext must be at least ${SPONSOR_LIMITS.subtext.min} characters.`);
      return;
    }
    setSavingSponsor(true);
    try {
      await saveSponsor(editingSponsorId ?? null, sponsorForm);
      const obsolete = Array.from(pendingDeletePathsRef.current).filter(
        (p) => p !== sponsorForm.bannerStoragePath
      );
      if (obsolete.length > 0) {
        await Promise.all(obsolete.map((p) => deleteStorageObjectSafe(p)));
      }
      sessionUploadedPathsRef.current.clear();
      pendingDeletePathsRef.current.clear();
      setEditingSponsorId(undefined);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'sponsors'] });
      await queryClient.invalidateQueries({ queryKey: ['sponsors'] });
    } catch (err) {
      setErrorMsg(
        getFriendlyErrorMessage(err, 'Could not save sponsor details. Please check all fields.')
      );
    } finally {
      setSavingSponsor(false);
    }
  };

  const handleDeleteSponsor = async (sp: Sponsor) => {
    await deleteSponsorWithMedia(sp);
    await queryClient.invalidateQueries({ queryKey: ['admin', 'sponsors'] });
    await queryClient.invalidateQueries({ queryKey: ['sponsors'] });
  };

  return (
    <div className="space-y-8">
      {/* Ad Slot Mode Controls */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#111827]">
            Ad Manager Slot Controls
          </h2>
          <p className="text-xs text-[#6B7280]">
            Toggle each non-detail placement between Direct UK Sponsor, GDPR-gated Google AdSense,
            or Off. Vehicle Detail pages remain strictly ad-free.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {mergedSlots.map((slot) => (
            <div
              key={slot.slotId}
              className="space-y-4 rounded-lg border border-[#E5E7EB] bg-white p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#111827]">{slot.label}</h3>
                  <p className="font-mono text-[11px] text-[#6B7280]">slotId: {slot.slotId}</p>
                </div>
                {savingSlotId === slot.slotId && (
                  <Loader2 className="h-4 w-4 animate-spin text-[#0F3D2E]" />
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {(['direct', 'adsense', 'off'] as AdSlotMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => void handleUpdateSlot(slot, { mode })}
                    className={`rounded-md border px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                      slot.mode === mode
                        ? 'border-[#0F3D2E] bg-[#0F3D2E] text-white'
                        : 'border-[#D1D5DB] bg-white text-[#4B5563] hover:bg-[#F7F8FA]'
                    }`}
                  >
                    {mode === 'direct'
                      ? 'Direct Sponsor'
                      : mode === 'adsense'
                        ? 'Google AdSense'
                        : 'Off'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4B5563]">
                    AdSense Slot ID (if AdSense)
                  </label>
                  <input
                    type="text"
                    maxLength={SPONSOR_LIMITS.adsenseSlotId.max}
                    defaultValue={slot.adsenseSlotId}
                    onBlur={(e) => {
                      if (e.target.value !== slot.adsenseSlotId) {
                        void handleUpdateSlot(slot, { adsenseSlotId: e.target.value });
                      }
                    }}
                    placeholder="e.g. 1234567890"
                    className="mt-1 w-full rounded border border-[#D1D5DB] px-2.5 py-1.5 font-mono text-xs focus:border-[#0F3D2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#4B5563]">
                    Reserved Height (px, 60–320)
                  </label>
                  <input
                    type="number"
                    min={SPONSOR_LIMITS.reservedHeightPx.min}
                    max={SPONSOR_LIMITS.reservedHeightPx.max}
                    defaultValue={slot.reservedHeightPx}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (
                        val >= SPONSOR_LIMITS.reservedHeightPx.min &&
                        val <= SPONSOR_LIMITS.reservedHeightPx.max &&
                        val !== slot.reservedHeightPx
                      ) {
                        void handleUpdateSlot(slot, { reservedHeightPx: val });
                      }
                    }}
                    className="mt-1 w-full rounded border border-[#D1D5DB] px-2.5 py-1.5 text-xs tabular-nums focus:border-[#0F3D2E] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Direct Trade Sponsors CRUD */}
      <section className="space-y-4 border-t border-[#E5E7EB] pt-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Direct Sponsor Banners ({sponsorsQuery.data?.length ?? 0})
            </h2>
            <p className="text-xs text-[#6B7280]">
              Upload partner banners, set campaign links and flight dates.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sessionUploadedPathsRef.current.clear();
              pendingDeletePathsRef.current.clear();
              setSponsorForm({ ...EMPTY_SPONSOR });
              setEditingSponsorId(null);
              setErrorMsg(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F3D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16523F]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Sponsor Banner</span>
          </button>
        </div>

        {editingSponsorId !== undefined && (
          <form
            onSubmit={handleSaveSponsor}
            className="space-y-4 rounded-lg border border-[#E5E7EB] bg-white p-6"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <h3 className="font-display text-sm font-bold text-[#111827]">
                {editingSponsorId ? 'Edit Sponsor Banner' : 'New Sponsor Banner'}
              </h3>
              <button
                type="button"
                onClick={() => void handleCancelSponsor()}
                aria-label="Close sponsor editor"
                className="rounded p-1 text-[#6B7280] hover:bg-[#F7F8FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Partner Name *</label>
                <input
                  type="text"
                  required
                  minLength={SPONSOR_LIMITS.name.min}
                  maxLength={SPONSOR_LIMITS.name.max}
                  value={sponsorForm.name}
                  onChange={(e) => setSponsorForm((p) => ({ ...p, name: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Placement Slot</label>
                <select
                  value={sponsorForm.placement}
                  onChange={(e) =>
                    setSponsorForm((p) => ({ ...p, placement: e.target.value as AdPlacement }))
                  }
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                >
                  <option value="guides_top">Buyer Guides Top Banner (guides_top)</option>
                  <option value="catalogue_mid">Catalogue Mid-Feed Banner (catalogue_mid)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827]">Headline *</label>
              <input
                type="text"
                required
                minLength={SPONSOR_LIMITS.headline.min}
                maxLength={SPONSOR_LIMITS.headline.max}
                value={sponsorForm.headline}
                onChange={(e) => setSponsorForm((p) => ({ ...p, headline: e.target.value }))}
                className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827]">Subtext *</label>
              <input
                type="text"
                required
                minLength={SPONSOR_LIMITS.subtext.min}
                maxLength={SPONSOR_LIMITS.subtext.max}
                value={sponsorForm.subtext}
                onChange={(e) => setSponsorForm((p) => ({ ...p, subtext: e.target.value }))}
                className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-[#111827]">CTA Label *</label>
                <input
                  type="text"
                  required
                  minLength={SPONSOR_LIMITS.ctaLabel.min}
                  maxLength={SPONSOR_LIMITS.ctaLabel.max}
                  value={sponsorForm.ctaLabel}
                  onChange={(e) => setSponsorForm((p) => ({ ...p, ctaLabel: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Target URL *</label>
                <input
                  type="text"
                  required
                  minLength={SPONSOR_LIMITS.targetUrl.min}
                  maxLength={SPONSOR_LIMITS.targetUrl.max}
                  value={sponsorForm.targetUrl}
                  onChange={(e) => setSponsorForm((p) => ({ ...p, targetUrl: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">Start Date *</label>
                <input
                  type="date"
                  required
                  value={sponsorForm.startDate}
                  onChange={(e) => setSponsorForm((p) => ({ ...p, startDate: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111827]">End Date *</label>
                <input
                  type="date"
                  required
                  value={sponsorForm.endDate}
                  onChange={(e) => setSponsorForm((p) => ({ ...p, endDate: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-3">
              <div className="flex items-center gap-3">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleBannerUpload(e.target.files?.[0])}
                  className="hidden"
                />
                {sponsorForm.bannerUrl && (
                  <img
                    src={sponsorForm.bannerUrl}
                    alt="Sponsor preview"
                    className="h-12 w-24 rounded border border-[#D1D5DB] object-cover"
                  />
                )}
                <button
                  type="button"
                  disabled={uploadingBanner}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#0F3D2E] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F3D2E] hover:bg-[#0F3D2E] hover:text-white"
                >
                  {uploadingBanner ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {sponsorForm.bannerUrl ? 'Replace Banner Image' : 'Upload Banner Image'}
                  </span>
                </button>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111827]">
                <input
                  type="checkbox"
                  checked={sponsorForm.active}
                  onChange={(e) => setSponsorForm((p) => ({ ...p, active: e.target.checked }))}
                  className="h-4 w-4 accent-[#0F3D2E]"
                />
                <span>Active Campaign</span>
              </label>
            </div>

            {errorMsg && <p className="text-xs font-medium text-[#B91C1C]">{errorMsg}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => void handleCancelSponsor()}
                className="rounded-md border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-semibold text-[#111827]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSponsor}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0F3D2E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#16523F]"
              >
                {savingSponsor && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Sponsor</span>
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {(sponsorsQuery.data ?? []).map((sp) => (
            <div
              key={sp.id}
              className="flex flex-col justify-between gap-4 rounded-lg border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-semibold text-[#0F3D2E]">{sp.name}</span>
                  <span>•</span>
                  <span className="font-mono text-[#6B7280]">{sp.placement}</span>
                  <span>•</span>
                  <span className="text-[#6B7280]">
                    {sp.startDate} → {sp.endDate}
                  </span>
                  <span>•</span>
                  <span className={sp.active ? 'font-semibold text-[#0F3D2E]' : 'text-[#6B7280]'}>
                    {sp.active ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="mt-1 text-sm font-bold text-[#111827]">{sp.headline}</p>
                <p className="mt-0.5 text-xs text-[#4B5563]">{sp.subtext}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sessionUploadedPathsRef.current.clear();
                    pendingDeletePathsRef.current.clear();
                    setSponsorForm({
                      name: sp.name,
                      headline: sp.headline,
                      subtext: sp.subtext,
                      ctaLabel: sp.ctaLabel,
                      targetUrl: sp.targetUrl,
                      placement: sp.placement,
                      bannerUrl: sp.bannerUrl,
                      bannerStoragePath: sp.bannerStoragePath,
                      startDate: sp.startDate,
                      endDate: sp.endDate,
                      active: sp.active,
                    });
                    setEditingSponsorId(sp.id);
                    setErrorMsg(null);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteSponsor(sp)}
                  aria-label="Delete sponsor"
                  className="inline-flex items-center gap-1 rounded border border-[#FECACA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#B91C1C]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
