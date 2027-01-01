import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { CookiePreferences } from '../types/cms';

interface CookieConsentBarProps {
  visible: boolean;
  preferencesOpen: boolean;
  initialPreferences: CookiePreferences;
  onAcceptAll: () => void;
  onRejectNonEssential: () => void;
  onSavePreferences: (prefs: { analytics: boolean; advertising: boolean }) => void;
  onOpenPreferences: () => void;
  onClosePreferences: () => void;
}

export const CookieConsentBar: React.FC<CookieConsentBarProps> = ({
  visible,
  preferencesOpen,
  initialPreferences,
  onAcceptAll,
  onRejectNonEssential,
  onSavePreferences,
  onOpenPreferences,
  onClosePreferences,
}) => {
  const [analytics, setAnalytics] = useState<boolean>(initialPreferences.analytics);
  const [advertising, setAdvertising] = useState<boolean>(initialPreferences.advertising);

  return (
    <>
      {visible && !preferencesOpen && (
        <aside
          aria-label="UK GDPR Cookie Consent"
          className="fixed bottom-0 inset-x-0 z-50 border-t border-[#D1D5DB] bg-white shadow-[0_-4px_20px_rgba(17,24,39,0.08)]"
        >
          <div className="mx-auto flex max-w-[1320px] flex-col justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5 lg:flex-row lg:items-center lg:px-8">
            <div className="max-w-3xl text-xs leading-snug text-[#4B5563] sm:text-sm">
              <span className="font-semibold text-[#111827]">
                Cookie Notice (UK GDPR &amp; PECR):{' '}
              </span>
              We use essential storage for navigation and security. Analytics and third-party
              advertising scripts (including Google AdSense) remain disabled unless you opt in.
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenPreferences}
                className="whitespace-nowrap rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F7F8FA]"
              >
                Preferences
              </button>
              <button
                type="button"
                onClick={onRejectNonEssential}
                className="whitespace-nowrap rounded-md border border-[#D1D5DB] bg-[#F7F8FA] px-3 py-2 text-xs font-medium text-[#111827] transition-colors hover:bg-[#E5E7EB]"
              >
                Reject Non-Essential
              </button>
              <button
                type="button"
                onClick={onAcceptAll}
                className="whitespace-nowrap rounded-md bg-[#0F3D2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#16523F]"
              >
                Accept All
              </button>
            </div>
          </div>
        </aside>
      )}

      {preferencesOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-prefs-title"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
              <h2 id="cookie-prefs-title" className="text-base font-bold text-[#111827]">
                UK GDPR Cookie Preferences
              </h2>
              <button
                type="button"
                onClick={onClosePreferences}
                aria-label="Close cookie preferences"
                className="rounded-md p-1.5 text-[#6B7280] hover:bg-[#F7F8FA] hover:text-[#111827]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 p-6 text-sm">
              <p className="leading-relaxed text-[#4B5563]">
                Manage your privacy preferences under UK GDPR and PECR. Non-essential scripts are
                never loaded until you grant consent. Vehicle detail pages are kept ad-free.
              </p>

              <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
                <div className="flex items-start justify-between gap-4 py-3.5">
                  <div>
                    <p className="font-semibold text-[#111827]">Strictly Necessary</p>
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                      Required for core catalogue navigation, authentication, and saving your
                      consent choice.
                    </p>
                  </div>
                  <span className="whitespace-nowrap pt-0.5 text-xs font-medium text-[#0F3D2E]">
                    Always Active
                  </span>
                </div>

                <label className="flex cursor-pointer items-start justify-between gap-4 py-3.5">
                  <div>
                    <p className="font-semibold text-[#111827]">Performance &amp; Analytics</p>
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                      Enables Google Analytics (when configured) to measure aggregate catalogue
                      traffic and page speed.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={analytics}
                    onChange={(e) => setAnalytics(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded accent-[#0F3D2E]"
                  />
                </label>

                <label className="flex cursor-pointer items-start justify-between gap-4 py-3.5">
                  <div>
                    <p className="font-semibold text-[#111827]">Advertising &amp; AdSense</p>
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                      Permits third-party Google AdSense banners on enabled Guides and Catalogue
                      slots. Never loaded on Vehicle Detail pages.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={advertising}
                    onChange={(e) => setAdvertising(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded accent-[#0F3D2E]"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E7EB] bg-[#F7F8FA] px-6 py-4">
              <button
                type="button"
                onClick={onRejectNonEssential}
                className="rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#F7F8FA]"
              >
                Reject Non-Essential
              </button>
              <button
                type="button"
                onClick={() => onSavePreferences({ analytics, advertising })}
                className="rounded-md bg-[#0F3D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16523F]"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
