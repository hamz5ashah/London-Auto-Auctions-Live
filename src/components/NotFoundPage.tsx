import React from 'react';
import { ArrowLeft, SearchX } from 'lucide-react';

interface NotFoundPageProps {
  onNavigate: (path: string) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onNavigate }) => {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <section className="rounded-lg border border-[#E5E7EB] bg-white px-6 py-12 text-center sm:px-10">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EDF4F1] text-[#0F3D2E]">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-widest text-[#6B7280]">
          Error 404
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#111827]">
          Page Not Found
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#4B5563]">
          The page or vehicle listing you requested could not be found. It may have been moved or
          removed from the catalogue.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F3D2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#16523F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Vehicle Catalogue</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/guides')}
            className="rounded-md border border-[#D1D5DB] bg-white px-4 py-2.5 text-xs font-semibold text-[#111827] hover:bg-[#F7F8FA]"
          >
            Browse Buyer’s Guides
          </button>
        </div>
      </section>
    </div>
  );
};
