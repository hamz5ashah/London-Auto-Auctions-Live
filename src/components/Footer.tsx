import React from 'react';
import type { SiteSettings } from '../types/cms';

interface FooterProps {
  settings: SiteSettings;
  onNavigate: (path: string) => void;
  onOpenCookiePreferences: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  onNavigate,
  onOpenCookiePreferences,
}) => {
  const hasRealEmail = Boolean(settings.email.trim()) && !settings.email.trim().startsWith('[');

  return (
    <footer className="mt-16 border-t border-[#E5E7EB] bg-white">
      <div className="mx-auto max-w-[1320px] px-4 pt-12 pb-24 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded bg-[#0F3D2E] font-display text-[11px] font-bold text-white"
              >
                UK
              </span>
              <span className="font-display text-sm font-bold text-[#111827]">
                {settings.companyName}
              </span>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#4B5563]">
              {settings.tagline}. {settings.defaultBuyersPremiumNote}
            </p>
            <div className="space-y-1 pt-1 text-xs text-[#4B5563]">
              <p>
                <span className="font-semibold text-[#111827]">Telephone:</span>{' '}
                <span className="tabular-nums">{settings.phone}</span>
              </p>
              <p>
                <span className="font-semibold text-[#111827]">Enquiries:</span>{' '}
                {hasRealEmail ? (
                  <a
                    href={`mailto:${settings.email}`}
                    className="text-[#0F3D2E] underline-offset-2 hover:underline"
                  >
                    {settings.email}
                  </a>
                ) : (
                  <span>{settings.email}</span>
                )}
              </p>
              <p>
                <span className="font-semibold text-[#111827]">Hours:</span>{' '}
                {settings.openingHours}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs text-[#4B5563]">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#111827]">
              Viewing Sites
            </h3>
            <p>
              <span className="font-semibold text-[#111827]">Site 1:</span>{' '}
              {settings.addressEnfield}
            </p>
            <p>
              <span className="font-semibold text-[#111827]">Site 2:</span>{' '}
              {settings.addressHeathrow}
            </p>
            <p>
              <span className="font-semibold text-[#111827]">Site 3:</span>{' '}
              {settings.addressDartford}
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#111827]">
              Navigation &amp; Legal
            </h3>
            <ul className="space-y-2 text-[#4B5563]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="hover:text-[#0F3D2E]"
                >
                  Vehicle Catalogue
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/sold')}
                  className="hover:text-[#0F3D2E]"
                >
                  Sold Results
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/guides')}
                  className="hover:text-[#0F3D2E]"
                >
                  UK Buyer’s Guides
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/contact')}
                  className="hover:text-[#0F3D2E]"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/privacy')}
                  className="hover:text-[#0F3D2E]"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/terms')}
                  className="hover:text-[#0F3D2E]"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCookiePreferences}
                  className="hover:text-[#0F3D2E]"
                >
                  Cookie Preferences
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="hover:text-[#0F3D2E]"
                >
                  Dealer Admin
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#E5E7EB] pt-6 text-[11px] text-[#6B7280] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {settings.companyName}. Company No. [COMPANY NUMBER]. All
            prices in GBP (£).
          </p>
          <p>Vehicle detail pages remain ad-free.</p>
        </div>
      </div>
    </footer>
  );
};
