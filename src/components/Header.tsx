import React from 'react';
import { Lock, Phone } from 'lucide-react';
import type { SiteSettings } from '../types/cms';

interface HeaderProps {
  currentPath: string;
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ currentPath, settings, onNavigate }) => {
  const isCatalogue = currentPath === '/' || currentPath.startsWith('/vehicles/');
  const isSold = currentPath === '/sold';
  const isGuides = currentPath.startsWith('/guides');
  const isContact = currentPath === '/contact';
  const hasRealPhone = Boolean(settings.phone.trim()) && !settings.phone.trim().startsWith('[');

  const navItems = [
    { path: '/', label: 'Catalogue', active: isCatalogue },
    { path: '/sold', label: 'Sold Results', active: isSold },
    { path: '/guides', label: 'Buyer’s Guides', active: isGuides },
    { path: '/contact', label: 'Contact', active: isContact },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="flex min-w-0 items-center gap-2.5 text-left focus:outline-none"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#0F3D2E] font-display text-xs font-bold tracking-tight text-white"
          >
            UK
          </span>
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-bold tracking-tight text-[#111827] sm:text-base">
              {settings.companyName}
            </div>
            <div className="hidden truncate text-[11px] text-[#6B7280] sm:block">
              {settings.tagline}
            </div>
          </div>
        </button>

        {/* Primary Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => onNavigate(item.path)}
              className={`rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                item.active
                  ? 'bg-[#EDF4F1] font-semibold text-[#0F3D2E]'
                  : 'text-[#4B5563] hover:bg-[#F7F8FA] hover:text-[#111827]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right Utility Zone */}
        <div className="flex shrink-0 items-center gap-3">
          {hasRealPhone ? (
            <a
              href={`tel:${settings.phone.replace(/\s+/g, '')}`}
              className="hidden items-center gap-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827] lg:inline-flex"
            >
              <Phone className="h-3.5 w-3.5 text-[#0F3D2E]" aria-hidden="true" />
              <span className="tabular-nums">{settings.phone}</span>
            </a>
          ) : (
            <span className="hidden items-center gap-1.5 text-xs font-medium text-[#6B7280] lg:inline-flex">
              <Phone className="h-3.5 w-3.5 text-[#0F3D2E]" aria-hidden="true" />
              <span>{settings.phone}</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] transition-colors hover:border-[#0F3D2E] hover:text-[#0F3D2E]"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Dealer Admin</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-1 overflow-x-auto border-t border-[#E5E7EB] bg-[#F7F8FA] px-4 py-2 md:hidden"
      >
        {navItems.map((item) => (
          <button
            key={item.path}
            type="button"
            onClick={() => onNavigate(item.path)}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              item.active
                ? 'bg-[#0F3D2E] text-white'
                : 'text-[#4B5563] hover:bg-white hover:text-[#111827]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
};
