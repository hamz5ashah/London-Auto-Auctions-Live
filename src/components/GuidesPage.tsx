import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, BookOpen, Check, Clock, Link2, Loader2, MapPin } from 'lucide-react';
import { fetchPublishedGuides } from '../services/cmsFirebase';
import type {
  AdSlot,
  CookiePreferences,
  SiteSettings,
  Sponsor,
} from '../types/cms';
import { AdSlotBanner } from './AdSlotBanner';
import { MarkdownView } from './MarkdownView';

interface GuidesPageProps {
  guideSlug?: string | null;
  settings: SiteSettings;
  adSlots: AdSlot[];
  sponsors: Sponsor[];
  cookiePrefs: CookiePreferences;
  onNavigate: (path: string) => void;
  onOpenCookieSettings: () => void;
}

export const GuidesPage: React.FC<GuidesPageProps> = ({
  guideSlug = null,
  settings,
  adSlots,
  sponsors,
  cookiePrefs,
  onNavigate,
  onOpenCookieSettings,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  const guidesQuery = useQuery({
    queryKey: ['guides', 'published'],
    queryFn: fetchPublishedGuides,
    staleTime: 5 * 60 * 1000,
  });

  const guides = guidesQuery.data ?? [];
  const activeGuide = guideSlug
    ? guides.find((g) => g.slug === guideSlug) ?? null
    : null;

  useEffect(() => {
    const brand = settings.companyName.startsWith('[')
      ? 'UK Auction Vehicle Catalogue'
      : settings.companyName;
    if (activeGuide) {
      document.title = `${activeGuide.title} — ${brand}`;
    } else if (guideSlug && !guidesQuery.isLoading) {
      document.title = `Guide Not Found — ${brand}`;
    }
  }, [activeGuide, guideSlug, guidesQuery.isLoading, settings.companyName]);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  };

  return (
    <div className="mx-auto max-w-[1320px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Fixed-Height Sponsor / AdSense Slot (Never appears on Vehicle Detail pages) */}
      <AdSlotBanner
        placement="guides_top"
        adSlots={adSlots}
        sponsors={sponsors}
        settings={settings}
        cookiePrefs={cookiePrefs}
        onNavigate={onNavigate}
        onOpenCookieSettings={onOpenCookieSettings}
      />

      {guideSlug && guidesQuery.isLoading ? (
        <div className="flex items-center gap-2 text-sm text-[#4B5563]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F3D2E]" />
          <span>Loading guide...</span>
        </div>
      ) : guideSlug && !activeGuide ? (
        <section className="mx-auto max-w-2xl rounded-lg border border-[#E5E7EB] bg-white p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[#111827]">Guide Not Found</h1>
          <p className="mt-2 text-sm text-[#4B5563]">
            The buyer’s guide you requested could not be found or has been unpublished.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/guides')}
            className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-[#0F3D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16523F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>View All Buyer’s Guides</span>
          </button>
        </section>
      ) : activeGuide ? (
        <article className="mx-auto max-w-3xl space-y-6 rounded-lg border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/guides')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3D2E] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Buyer’s Guides</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyShareLink()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-[#F7F8FA] px-3 py-1.5 text-xs font-semibold text-[#111827] hover:border-[#0F3D2E] hover:text-[#0F3D2E]"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-[#0F3D2E]" />
              ) : (
                <Link2 className="h-3.5 w-3.5" />
              )}
              <span>{copiedLink ? 'Link Copied' : 'Copy Share Link'}</span>
            </button>
          </div>

          <div className="space-y-3 border-b border-[#E5E7EB] pb-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
              <span className="font-semibold uppercase tracking-wider text-[#0F3D2E]">
                {activeGuide.category}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {activeGuide.readMinutes} min read
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
              {activeGuide.title}
            </h1>
            <p className="text-sm leading-relaxed text-[#4B5563]">{activeGuide.summary}</p>
          </div>

          {activeGuide.coverUrl && (
            <img
              src={activeGuide.coverUrl}
              alt={activeGuide.title}
              className="aspect-[16/9] w-full rounded-md border border-[#E5E7EB] object-cover"
            />
          )}

          <MarkdownView content={activeGuide.bodyMarkdown} />
        </article>
      ) : (
        <>
          <section className="rounded-lg border border-[#E5E7EB] bg-white px-6 py-6 sm:px-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F3D2E]">
              UK Motor Auction Advice
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#111827]">
              Buyer’s Guides &amp; Viewing Sites
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#4B5563]">
              Practical British guidance on HPI categories, V5C logbooks, London ULEZ rules, and
              auction fee structures.
            </p>
          </section>

          {guidesQuery.isLoading && (
            <div className="flex items-center gap-2 text-sm text-[#4B5563]">
              <Loader2 className="h-4 w-4 animate-spin text-[#0F3D2E]" />
              <span>Loading buyer’s guides...</span>
            </div>
          )}

          {!guidesQuery.isLoading && guides.length === 0 && (
            <div className="rounded-lg border border-[#E5E7EB] bg-white px-6 py-12 text-center">
              <h2 className="font-display text-base font-bold text-[#111827]">
                No Buyer’s Guides Published Yet
              </h2>
              <p className="mt-1.5 text-sm text-[#4B5563]">
                New UK vehicle buying guides will appear here once published.
              </p>
            </div>
          )}

          {guides.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {guides.map((guide) => (
                <article
                  key={guide.id}
                  className="flex flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white transition-colors hover:border-[#9CA3AF]"
                >
                  {guide.coverUrl && (
                    <img
                      src={guide.coverUrl}
                      alt={guide.title}
                      loading="lazy"
                      className="aspect-[16/9] w-full object-cover"
                    />
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                      <span className="font-semibold uppercase tracking-wider text-[#0F3D2E]">
                        {guide.category}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {guide.readMinutes} min
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-base font-bold leading-snug text-[#111827]">
                      {guide.title}
                    </h2>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#4B5563]">
                      {guide.summary}
                    </p>
                    <a
                      href={`/guides/${encodeURIComponent(guide.slug)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/guides/${encodeURIComponent(guide.slug)}`);
                      }}
                      className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-semibold text-[#0F3D2E] hover:underline"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Read Full Guide</span>
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Viewing & Collection Sites */}
          <section className="rounded-lg border border-[#E5E7EB] bg-white p-6">
            <h2 className="font-display text-base font-bold text-[#111827]">
              Viewing &amp; Collection Sites
            </h2>
            <p className="mt-1 text-xs text-[#6B7280]">{settings.openingHours}</p>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                { name: 'Viewing Site 1', address: settings.addressEnfield },
                { name: 'Viewing Site 2', address: settings.addressHeathrow },
                { name: 'Viewing Site 3', address: settings.addressDartford },
              ].map((hub) => (
                <div
                  key={hub.name}
                  className="rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-4 text-xs"
                >
                  <p className="flex items-center gap-1.5 font-semibold text-[#111827]">
                    <MapPin className="h-3.5 w-3.5 text-[#0F3D2E]" />
                    <span>{hub.name}</span>
                  </p>
                  <p className="mt-1.5 leading-relaxed text-[#4B5563]">{hub.address}</p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
