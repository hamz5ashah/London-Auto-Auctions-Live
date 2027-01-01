import React from 'react';
import { ArrowRight, FileCheck2, MapPin } from 'lucide-react';
import type { Vehicle } from '../types/cms';
import { formatGBP, formatMileage } from '../utils/auctionLogic';
import { VrmPlate } from './VrmPlate';

interface VehicleCardProps {
  vehicle: Vehicle;
  onSelect: (vehicleId: string) => void;
  priority?: boolean;
}

function getStatusStyles(status: Vehicle['status']): string {
  switch (status) {
    case 'Available':
      return 'bg-[#0F3D2E] text-white';
    case 'Upcoming':
      return 'bg-[#1F2937] text-white';
    case 'Under Offer':
      return 'bg-[#92400E] text-white';
    case 'Sold':
      return 'bg-[#374151] text-white';
  }
}

function getHpiTextStyle(hpi: Vehicle['hpiStatus']): string {
  if (hpi === 'Cat S') return 'text-[#B91C1C] font-semibold';
  if (hpi === 'Cat N') return 'text-[#B45309] font-semibold';
  return 'text-[#0F3D2E] font-semibold';
}

export const VehicleCard: React.FC<VehicleCardProps> = ({
  vehicle,
  onSelect,
  priority = false,
}) => {
  const thumbSrc = vehicle.coverThumbUrl || vehicle.coverUrl;

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white transition-colors hover:border-[#9CA3AF]">
      {/* Image Header */}
      <button
        type="button"
        onClick={() => onSelect(vehicle.id)}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-[#111827] text-left focus:outline-none"
      >
        {thumbSrc ? (
          <img
            src={thumbSrc}
            alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.vrm})`}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#F3F4F6] text-xs font-medium text-[#6B7280]">
            No vehicle photograph uploaded
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded px-2 py-0.5 text-[11px] font-semibold tracking-wide ${getStatusStyles(
              vehicle.status
            )}`}
          >
            {vehicle.status}
          </span>
          <span className="rounded bg-white/95 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#111827]">
            {vehicle.lotNumber}
          </span>
          {vehicle.isSample && (
            <span className="rounded bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#92400E]">
              Sample Listing
            </span>
          )}
        </div>

        <div className="absolute bottom-3 left-3">
          <VrmPlate vrm={vehicle.vrm} size="sm" />
        </div>
      </button>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onSelect(vehicle.id)}
              className="text-left focus:outline-none"
            >
              <h3 className="truncate font-display text-base font-bold text-[#111827] group-hover:text-[#0F3D2E]">
                {vehicle.year} {vehicle.make} {vehicle.model}
              </h3>
            </button>
            <p className="mt-0.5 truncate text-xs text-[#6B7280]">{vehicle.trim}</p>
          </div>
          <span className="shrink-0 rounded border border-[#E5E7EB] bg-[#F7F8FA] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#111827]">
            {vehicle.auctionGrade}
          </span>
        </div>

        {/* Dense UK Provenance Strip */}
        <dl className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-2 border-y border-[#F3F4F6] py-3 text-xs">
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-[#6B7280]">Mileage</dt>
            <dd className="mt-0.5 font-medium tabular-nums text-[#111827]">
              {formatMileage(vehicle.mileage)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-[#6B7280]">HPI Status</dt>
            <dd className={`mt-0.5 ${getHpiTextStyle(vehicle.hpiStatus)}`}>{vehicle.hpiStatus}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-[#6B7280]">ULEZ / Fuel</dt>
            <dd className="mt-0.5 truncate font-medium text-[#111827]">
              {vehicle.ulezStatus === 'Non-ULEZ' ? 'Non-ULEZ' : 'ULEZ OK'} · {vehicle.fuelType}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-[#6B7280]">MOT / V5C</dt>
            <dd className="mt-0.5 truncate font-medium text-[#111827]">
              {vehicle.motExpiry} · {vehicle.v5cStatus === 'V5C Present' ? 'V5C' : 'V62'}
            </dd>
          </div>
        </dl>

        {/* Price & Action Footer */}
        <div className="mt-auto flex items-end justify-between gap-3 pt-3.5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
              {vehicle.pricingBasis}
            </p>
            <p className="font-display text-xl font-bold tabular-nums text-[#111827]">
              {formatGBP(vehicle.priceGbp)}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6B7280]">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{vehicle.location}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelect(vehicle.id)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#0F3D2E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#16523F]"
          >
            <span>Inspect Lot</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {vehicle.auctionSheet && (
          <div className="mt-2.5 flex items-center gap-1.5 border-t border-[#F3F4F6] pt-2 text-[11px] font-medium text-[#0F3D2E]">
            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>High-resolution Auction Sheet attached</span>
          </div>
        )}
      </div>
    </article>
  );
};
