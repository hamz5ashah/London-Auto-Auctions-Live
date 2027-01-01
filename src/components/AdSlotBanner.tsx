import React, { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { AdPlacement, AdSlot, CookiePreferences, SiteSettings, Sponsor } from '../types/cms';
import { sanitizeHref } from '../utils/markdown';

interface AdSlotBannerProps {
  placement: AdPlacement;
  adSlots: AdSlot[];
  sponsors: Sponsor[];
  settings: SiteSettings;
  cookiePrefs: CookiePreferences;
  onNavigate?: (path: string) => void;
  onOpenCookieSettings: () => void;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

function isSponsorWithinDates(sponsor: Sponsor): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (sponsor.startDate && today < sponsor.startDate) return false;
  if (sponsor.endDate && today > sponsor.endDate) return false;
  return true;
}

export const AdSlotBanner: React.FC<AdSlotBannerProps> = ({
  placement,
  adSlots,
  sponsors,
  settings,
  cookiePrefs,
  onNavigate,
  onOpenCookieSettings,
}) => {
  const pushedRef = useRef(false);
  const slot = adSlots.find((s) => s.slotId === placement);

  useEffect(() => {
    if (
      slot?.mode === 'adsense' &&
      cookiePrefs.advertising &&
      settings.adsenseClientId &&
      slot.adsenseSlotId &&
      !pushedRef.current
    ) {
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushedRef.current = true;
      } catch {
        // Ignore AdSense push errors when ad blockers or test browsers block script
      }
    }
  }, [slot?.mode, slot?.adsenseSlotId, cookiePrefs.advertising, settings.adsenseClientId]);

  if (!slot || slot.mode === 'off') {
    return null;
  }

  const minHeightStyle = { minHeight: `${slot.reservedHeightPx || 108}px` };

  // Mode 1: Direct UK Motor Trade Sponsor
  if (slot.mode === 'direct') {
    const activeSponsor = sponsors.find(
      (sp) => sp.active && sp.placement === placement && isSponsorWithinDates(sp)
    );
    if (!activeSponsor) {
      return null;
    }

    const safeUrl = sanitizeHref(activeSponsor.targetUrl);
    const isInternal = safeUrl.startsWith('/');

    return (
      <aside
        aria-label="Trade partner advertisement"
        style={minHeightStyle}
        className="flex flex-col justify-between gap-4 overflow-hidden rounded-lg border border-[#E5E7EB] bg-white px-5 py-4 sm:flex-row sm:items-center"
      >
        <div className="flex min-w-0 flex-1 items-center gap-4">
          {activeSponsor.bannerUrl ? (
            <img
              src={activeSponsor.bannerUrl}
              alt={activeSponsor.name}
              loading="lazy"
              className="h-16 w-28 shrink-0 rounded border border-[#E5E7EB] object-cover"
            />
          ) : null}
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-[#6B7280]">
                Sponsored Partner
              </span>
              <span className="text-[10px] text-[#9CA3AF]">•</span>
              <span className="truncate text-[11px] font-medium text-[#0F3D2E]">
                {activeSponsor.name}
              </span>
            </div>
            <p className="text-sm font-semibold text-[#111827]">{activeSponsor.headline}</p>
            <p className="mt-0.5 line-clamp-2 text-xs text-[#4B5563]">{activeSponsor.subtext}</p>
          </div>
        </div>

        <div className="shrink-0">
          {isInternal && onNavigate ? (
            <button
              type="button"
              onClick={() => onNavigate(safeUrl)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#0F3D2E] bg-[#0F3D2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#16523F]"
            >
              {activeSponsor.ctaLabel}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#0F3D2E] bg-[#0F3D2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#16523F]"
            >
              {activeSponsor.ctaLabel}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </aside>
    );
  }

  // Mode 2: Google AdSense (strictly UK GDPR / PECR advertising-consent gated, fixed height for CLS < 0.1)
  if (slot.mode === 'adsense') {
    if (!cookiePrefs.advertising) {
      return (
        <aside
          aria-label="Advertising consent notice"
          style={minHeightStyle}
          className="flex flex-col items-start justify-between gap-3 rounded-lg border border-dashed border-[#D1D5DB] bg-white px-5 py-4 sm:flex-row sm:items-center"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6B7280]">
              Advertisement Slot · {slot.label}
            </p>
            <p className="mt-1 text-xs text-[#4B5563]">
              Third-party advertising scripts are paused until you opt in under UK GDPR cookie preferences.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCookieSettings}
            className="shrink-0 rounded-md border border-[#D1D5DB] bg-[#F7F8FA] px-3 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#E5E7EB]"
          >
            Cookie Preferences
          </button>
        </aside>
      );
    }

    if (!settings.adsenseClientId || !slot.adsenseSlotId) {
      return null;
    }

    return (
      <aside
        aria-label="Advertisement"
        style={minHeightStyle}
        className="flex items-center justify-center overflow-hidden rounded-lg border border-[#E5E7EB] bg-white px-4 py-2"
      >
        <ins
          className="adsbygoogle block w-full"
          style={{ minHeight: `${Math.max(60, (slot.reservedHeightPx || 108) - 16)}px` }}
          data-ad-client={settings.adsenseClientId}
          data-ad-slot={slot.adsenseSlotId}
          data-ad-format="horizontal"
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  return null;
};
