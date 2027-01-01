import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Database, Loader2, Save } from 'lucide-react';
import {
  DEFAULT_SITE_SETTINGS,
  fetchSiteSettings,
  getTotalVehicleCount,
  saveSiteSettings,
  seedSampleUkInventory,
} from '../../services/cmsFirebase';
import type { SiteSettingsInput } from '../../types/cms';
import { getFriendlyErrorMessage, SETTINGS_LIMITS } from '../../utils/validation';

export const AdminSettingsTab: React.FC = () => {
  const queryClient = useQueryClient();

  const settingsQuery = useQuery({
    queryKey: ['siteSettings'],
    queryFn: fetchSiteSettings,
    staleTime: 60 * 1000,
  });

  const vehicleCountQuery = useQuery({
    queryKey: ['admin', 'vehicleCount'],
    queryFn: getTotalVehicleCount,
    staleTime: 30 * 1000,
  });

  const [form, setForm] = useState<SiteSettingsInput>({
    companyName: DEFAULT_SITE_SETTINGS.companyName,
    tagline: DEFAULT_SITE_SETTINGS.tagline,
    phone: DEFAULT_SITE_SETTINGS.phone,
    email: DEFAULT_SITE_SETTINGS.email,
    addressEnfield: DEFAULT_SITE_SETTINGS.addressEnfield,
    addressHeathrow: DEFAULT_SITE_SETTINGS.addressHeathrow,
    addressDartford: DEFAULT_SITE_SETTINGS.addressDartford,
    openingHours: DEFAULT_SITE_SETTINGS.openingHours,
    defaultBuyersPremiumNote: DEFAULT_SITE_SETTINGS.defaultBuyersPremiumNote,
    adsenseClientId: DEFAULT_SITE_SETTINGS.adsenseClientId,
    gaMeasurementId: DEFAULT_SITE_SETTINGS.gaMeasurementId,
  });

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedSummary, setSeedSummary] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (settingsQuery.data) {
      const s = settingsQuery.data;
      setForm({
        companyName: s.companyName,
        tagline: s.tagline,
        phone: s.phone,
        email: s.email,
        addressEnfield: s.addressEnfield,
        addressHeathrow: s.addressHeathrow,
        addressDartford: s.addressDartford,
        openingHours: s.openingHours,
        defaultBuyersPremiumNote: s.defaultBuyersPremiumNote,
        adsenseClientId: s.adsenseClientId,
        gaMeasurementId: s.gaMeasurementId,
      });
    }
  }, [settingsQuery.data]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    setErrorMsg(null);
    try {
      await saveSiteSettings(form);
      setSavedNotice(true);
      await queryClient.invalidateQueries({ queryKey: ['siteSettings'] });
    } catch (err) {
      setErrorMsg(
        getFriendlyErrorMessage(err, 'Could not save company settings. Please check all fields.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSeedSampleInventory = async () => {
    setSeeding(true);
    setErrorMsg(null);
    setSeedSummary(null);
    try {
      const result = await seedSampleUkInventory();
      setSeedSummary(
        `Added ${result.vehiclesCreated} sample UK vehicles (marked as sample listings), ${result.guidesCreated} buyer guides, ${result.adSlotsCreated} ad slots, ${result.sponsorsCreated} sample sponsor, and placeholder site settings.`
      );
      await queryClient.invalidateQueries();
    } catch (err) {
      setErrorMsg(
        getFriendlyErrorMessage(err, 'Could not load sample inventory right now.')
      );
    } finally {
      setSeeding(false);
    }
  };

  const vehicleCount = vehicleCountQuery.data ?? 0;
  const canSeed = !vehicleCountQuery.isLoading && vehicleCount === 0;

  return (
    <div className="space-y-8">
      {/* One-Time Admin-Only Load Sample Stock Card */}
      <section className="rounded-lg border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#0F3D2E]" />
              <h2 className="font-display text-base font-bold text-[#111827]">
                One-Time Sample Catalogue Setup
              </h2>
            </div>
            <p className="max-w-2xl text-xs leading-relaxed text-[#4B5563]">
              Populates an empty catalogue with 8 clearly marked sample UK listings, 3 buyer
              guides, default ad slots, and placeholder contact details so you can test the layout
              before adding real stock. Automatically disabled once any vehicle exists.
            </p>
          </div>

          <div className="shrink-0">
            {canSeed ? (
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedSampleInventory()}
                className="inline-flex items-center gap-2 rounded-md bg-[#0F3D2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#16523F] disabled:opacity-60"
              >
                {seeding ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Database className="h-4 w-4" />
                )}
                <span>{seeding ? 'Adding Sample Stock...' : 'Load Sample UK Stock'}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#BBF7D0] bg-[#EDF4F1] px-3.5 py-2 text-xs font-semibold text-[#0F3D2E]">
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {vehicleCountQuery.isLoading
                    ? 'Checking catalogue...'
                    : `Catalogue populated (${vehicleCount} vehicles)`}
                </span>
              </span>
            )}
          </div>
        </div>

        {seedSummary && (
          <div className="mt-4 rounded-md border border-[#BBF7D0] bg-[#EDF4F1] p-3 text-xs font-medium text-[#0F3D2E]">
            {seedSummary}
          </div>
        )}
      </section>

      {/* UK Company & Contact Settings Form */}
      <form
        onSubmit={handleSaveSettings}
        className="space-y-6 rounded-lg border border-[#E5E7EB] bg-white p-6"
      >
        <div>
          <h2 className="font-display text-base font-bold text-[#111827]">
            Company, Auction Centres &amp; Analytics Settings
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Replace placeholder details with your real UK business name, telephone, email, and
            site addresses before going live.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#111827]">Company Name *</label>
            <input
              type="text"
              required
              minLength={SETTINGS_LIMITS.companyName.min}
              maxLength={SETTINGS_LIMITS.companyName.max}
              value={form.companyName}
              onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))}
              className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827]">Tagline *</label>
            <input
              type="text"
              required
              minLength={SETTINGS_LIMITS.tagline.min}
              maxLength={SETTINGS_LIMITS.tagline.max}
              value={form.tagline}
              onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
              className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#111827]">UK Telephone *</label>
            <input
              type="text"
              required
              minLength={SETTINGS_LIMITS.phone.min}
              maxLength={SETTINGS_LIMITS.phone.max}
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827]">Enquiries Email *</label>
            <input
              type="email"
              required
              minLength={SETTINGS_LIMITS.email.min}
              maxLength={SETTINGS_LIMITS.email.max}
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827]">Opening Hours *</label>
            <input
              type="text"
              required
              minLength={SETTINGS_LIMITS.openingHours.min}
              maxLength={SETTINGS_LIMITS.openingHours.max}
              value={form.openingHours}
              onChange={(e) => setForm((p) => ({ ...p, openingHours: e.target.value }))}
              className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#111827]">Site 1 Address *</label>
            <input
              type="text"
              required
              minLength={SETTINGS_LIMITS.address.min}
              maxLength={SETTINGS_LIMITS.address.max}
              value={form.addressEnfield}
              onChange={(e) => setForm((p) => ({ ...p, addressEnfield: e.target.value }))}
              className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827]">Site 2 Address *</label>
            <input
              type="text"
              required
              minLength={SETTINGS_LIMITS.address.min}
              maxLength={SETTINGS_LIMITS.address.max}
              value={form.addressHeathrow}
              onChange={(e) => setForm((p) => ({ ...p, addressHeathrow: e.target.value }))}
              className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827]">Site 3 Address *</label>
            <input
              type="text"
              required
              minLength={SETTINGS_LIMITS.address.min}
              maxLength={SETTINGS_LIMITS.address.max}
              value={form.addressDartford}
              onChange={(e) => setForm((p) => ({ ...p, addressDartford: e.target.value }))}
              className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#111827]">
            Default Buyer’s Premium Summary Note *
          </label>
          <input
            type="text"
            required
            minLength={SETTINGS_LIMITS.defaultBuyersPremiumNote.min}
            maxLength={SETTINGS_LIMITS.defaultBuyersPremiumNote.max}
            value={form.defaultBuyersPremiumNote}
            onChange={(e) => setForm((p) => ({ ...p, defaultBuyersPremiumNote: e.target.value }))}
            className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-[#E5E7EB] pt-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#111827]">
              Google AdSense Client ID (optional, UK GDPR gated)
            </label>
            <input
              type="text"
              maxLength={SETTINGS_LIMITS.adsenseClientId.max}
              value={form.adsenseClientId}
              onChange={(e) => setForm((p) => ({ ...p, adsenseClientId: e.target.value }))}
              placeholder="ca-pub-xxxxxxxxxxxxxxxx"
              className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 font-mono text-xs focus:border-[#0F3D2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827]">
              Google Analytics 4 ID (optional, UK GDPR gated)
            </label>
            <input
              type="text"
              maxLength={SETTINGS_LIMITS.gaMeasurementId.max}
              value={form.gaMeasurementId}
              onChange={(e) => setForm((p) => ({ ...p, gaMeasurementId: e.target.value }))}
              placeholder="G-XXXXXXXXXX"
              className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 font-mono text-xs focus:border-[#0F3D2E] focus:outline-none"
            />
          </div>
        </div>

        {errorMsg && <p className="text-xs font-medium text-[#B91C1C]">{errorMsg}</p>}
        {savedNotice && (
          <p className="text-xs font-semibold text-[#0F3D2E]">Company settings saved.</p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-[#0F3D2E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#16523F] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Save Company Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
};
