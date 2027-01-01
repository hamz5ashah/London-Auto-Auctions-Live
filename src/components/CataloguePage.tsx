import React, { useMemo, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, Loader2, Lock, Search, SlidersHorizontal } from 'lucide-react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  fetchPublishedVehiclesPage,
  VEHICLES_PAGE_SIZE,
} from '../services/cmsFirebase';
import type {
  AdSlot,
  CookiePreferences,
  HpiStatus,
  SiteSettings,
  Sponsor,
  VehicleStatus,
} from '../types/cms';
import { VehicleCard } from './VehicleCard';
import { AdSlotBanner } from './AdSlotBanner';

interface CataloguePageProps {
  settings: SiteSettings;
  adSlots: AdSlot[];
  sponsors: Sponsor[];
  cookiePrefs: CookiePreferences;
  onSelectVehicle: (vehicleId: string) => void;
  onNavigate: (path: string) => void;
  onOpenCookieSettings: () => void;
}

function getCatalogueErrorSummary(): string {
  return 'We could not load the vehicle catalogue right now. Please refresh the page or try again shortly.';
}

export const CataloguePage: React.FC<CataloguePageProps> = ({
  settings,
  adSlots,
  sponsors,
  cookiePrefs,
  onSelectVehicle,
  onNavigate,
  onOpenCookieSettings,
}) => {
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | 'ACTIVE_ONLY'>('ACTIVE_ONLY');
  const [hpiFilter, setHpiFilter] = useState<HpiStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Featured vehicles strip (cached 3 mins, capped at 3)
  const featuredQuery = useQuery({
    queryKey: ['vehicles', 'featured'],
    queryFn: () =>
      fetchPublishedVehiclesPage({
        pageSize: 3,
        featuredOnly: true,
        statusFilter: 'ACTIVE_ONLY',
      }),
    staleTime: 3 * 60 * 1000,
  });

  // Main paginated catalogue (cursor pagination limit(12) — NEVER fetches full collection)
  const catalogueQuery = useInfiniteQuery({
    queryKey: ['vehicles', 'catalogue', statusFilter, hpiFilter],
    queryFn: ({ pageParam }) =>
      fetchPublishedVehiclesPage({
        pageSize: VEHICLES_PAGE_SIZE,
        cursor: pageParam as QueryDocumentSnapshot<DocumentData> | null,
        statusFilter,
        hpiFilter,
      }),
    initialPageParam: null as QueryDocumentSnapshot<DocumentData> | null,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor : undefined),
    staleTime: 3 * 60 * 1000,
  });

  const allLoadedVehicles = useMemo(
    () => catalogueQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [catalogueQuery.data]
  );

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allLoadedVehicles;
    return allLoadedVehicles.filter((v) =>
      `${v.vrm} ${v.make} ${v.model} ${v.trim} ${v.lotNumber} ${v.location}`
        .toLowerCase()
        .includes(q)
    );
  }, [allLoadedVehicles, searchQuery]);

  const featuredItems = featuredQuery.data?.items ?? [];
  const firstBatch = filteredVehicles.slice(0, 6);
  const secondBatch = filteredVehicles.slice(6);

  return (
    <div className="mx-auto max-w-[1320px] space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      {/* Compact Editorial Masthead */}
      <section className="rounded-lg border border-[#E5E7EB] bg-white px-6 py-7 sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F3D2E]">
              UK Motor Auction Stock Catalogue
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
              UK Auction Vehicles — Browse Stock &amp; Request Viewings
            </h1>
            <p className="text-sm leading-relaxed text-[#4B5563]">
              Browse listed vehicles with UK registration (VRM), recorded HPI category, London ULEZ
              status, MOT expiry, V5C documentation, and indicative Buyer’s Premium estimates.
              Buyers should carry out independent HPI, DVSA, and physical checks before purchase.
            </p>
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-4 border-t border-[#E5E7EB] pt-4 text-left lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div>
              <p className="text-[11px] font-medium text-[#6B7280]">HPI &amp; ULEZ</p>
              <p className="mt-0.5 text-sm font-bold text-[#111827]">Listed Per Lot</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#6B7280]">Buyer’s Premium</p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-[#111827]">Indicative</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#6B7280]">Viewings</p>
              <p className="mt-0.5 text-sm font-bold text-[#111827]">By Enquiry</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Vehicles Strip (only shown when featured lots exist and no search active) */}
      {featuredItems.length > 0 && !searchQuery && statusFilter === 'ACTIVE_ONLY' && hpiFilter === 'ALL' && (
        <section aria-labelledby="featured-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2
                id="featured-heading"
                className="font-display text-lg font-bold tracking-tight text-[#111827]"
              >
                Featured Auction Stock
              </h2>
              <p className="text-xs text-[#6B7280]">
                Highlighted vehicles from the current catalogue
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/sold')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F3D2E] hover:underline"
            >
              <span>View Sold Results</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featuredItems.map((vehicle) => (
              <VehicleCard
                key={`featured-${vehicle.id}`}
                vehicle={vehicle}
                onSelect={onSelectVehicle}
                priority
              />
            ))}
          </div>
        </section>
      )}

      {/* Filter & Search Toolbar */}
      <section aria-label="Catalogue filters" className="space-y-5">
        <div className="flex flex-col gap-3 rounded-lg border border-[#E5E7EB] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search loaded vehicles by VRM plate, make, model, lot, or centre..."
              aria-label="Search loaded vehicles"
              className="w-full rounded-md border border-[#D1D5DB] bg-[#F7F8FA] py-2 pl-9 pr-3 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#0F3D2E] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filter:</span>
            </span>

            <select
              aria-label="Filter by availability status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as VehicleStatus | 'ACTIVE_ONLY')
              }
              className="rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-xs font-medium text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
            >
              <option value="ACTIVE_ONLY">All Active Stock</option>
              <option value="Available">Available Now</option>
              <option value="Upcoming">Upcoming Lots</option>
              <option value="Under Offer">Under Offer</option>
              <option value="Sold">Sold Lots</option>
            </select>

            <select
              aria-label="Filter by HPI status"
              value={hpiFilter}
              onChange={(e) => setHpiFilter(e.target.value as HpiStatus | 'ALL')}
              className="rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-xs font-medium text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
            >
              <option value="ALL">All HPI Categories</option>
              <option value="HPI Clear">HPI Clear Only</option>
              <option value="Cat N">Cat N (Non-Structural)</option>
              <option value="Cat S">Cat S (Structural)</option>
            </select>
          </div>
        </div>

        {/* Loading State */}
        {catalogueQuery.isLoading && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[390px] animate-pulse rounded-lg border border-[#E5E7EB] bg-white"
              >
                <div className="aspect-[16/10] w-full bg-[#E5E7EB]" />
                <div className="space-y-3 p-4">
                  <div className="h-4 w-3/4 rounded bg-[#E5E7EB]" />
                  <div className="h-3 w-1/2 rounded bg-[#F3F4F6]" />
                  <div className="h-16 rounded bg-[#F3F4F6]" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Query Error State */}
        {catalogueQuery.isError && (
          <div className="rounded-lg border border-[#FECACA] bg-white p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" />
              <div className="space-y-2 text-sm">
                <h3 className="font-semibold text-[#111827]">
                  Unable to Load Vehicle Stock
                </h3>
                <p className="text-[#4B5563]">{getCatalogueErrorSummary()}</p>
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!catalogueQuery.isLoading && !catalogueQuery.isError && filteredVehicles.length === 0 && (
          <div className="rounded-lg border border-[#E5E7EB] bg-white px-6 py-14 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F3D2E]">
              Vehicle Catalogue
            </p>
            <h3 className="mt-2 font-display text-lg font-bold text-[#111827]">
              {allLoadedVehicles.length === 0
                ? 'No Vehicles Listed at the Moment'
                : 'No Matches in Currently Loaded Vehicles'}
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-sm text-[#4B5563]">
              {allLoadedVehicles.length === 0
                ? 'Check back shortly as new vehicles are added to the catalogue, or sign in to the Dealer Admin Portal to add stock.'
                : `Search currently filters the ${allLoadedVehicles.length} loaded ${
                    allLoadedVehicles.length === 1 ? 'vehicle' : 'vehicles'
                  }. ${
                    catalogueQuery.hasNextPage
                      ? 'Load more vehicles below to search further through the catalogue, or clear your search.'
                      : 'Try clearing your search or adjusting the filters above.'
                  }`}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {allLoadedVehicles.length === 0 ? (
                <button
                  type="button"
                  onClick={() => onNavigate('/admin/settings')}
                  className="inline-flex items-center gap-2 rounded-md bg-[#0F3D2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#16523F]"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Open Dealer Admin Portal</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('ACTIVE_ONLY');
                      setHpiFilter('ALL');
                    }}
                    className="rounded-md border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F7F8FA]"
                  >
                    Reset Filters
                  </button>
                  {catalogueQuery.hasNextPage && (
                    <button
                      type="button"
                      disabled={catalogueQuery.isFetchingNextPage}
                      onClick={() => void catalogueQuery.fetchNextPage()}
                      className="inline-flex items-center gap-2 rounded-md bg-[#0F3D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16523F] disabled:opacity-60"
                    >
                      {catalogueQuery.isFetchingNextPage && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      <span>
                        {catalogueQuery.isFetchingNextPage
                          ? 'Loading more vehicles...'
                          : 'Load More Vehicles'}
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Vehicle Grid + Mid-Feed Ad Slot */}
        {!catalogueQuery.isLoading && !catalogueQuery.isError && filteredVehicles.length > 0 && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
              <span>
                Showing <strong className="text-[#111827]">{filteredVehicles.length}</strong> of{' '}
                <strong className="text-[#111827]">{allLoadedVehicles.length}</strong> loaded{' '}
                {allLoadedVehicles.length === 1 ? 'vehicle' : 'vehicles'}
                {searchQuery.trim() ? ' (search filters loaded vehicles)' : ''}
              </span>
              <span>Sorted by newest arrivals</span>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {firstBatch.map((vehicle, index) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  onSelect={onSelectVehicle}
                  priority={index < 3}
                />
              ))}
            </div>

            {/* Optional Mid-Catalogue Fixed-Height Ad/Sponsor Banner */}
            <AdSlotBanner
              placement="catalogue_mid"
              adSlots={adSlots}
              sponsors={sponsors}
              settings={settings}
              cookiePrefs={cookiePrefs}
              onNavigate={onNavigate}
              onOpenCookieSettings={onOpenCookieSettings}
            />

            {secondBatch.length > 0 && (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {secondBatch.map((vehicle) => (
                  <VehicleCard
                    key={vehicle.id}
                    vehicle={vehicle}
                    onSelect={onSelectVehicle}
                  />
                ))}
              </div>
            )}

            {/* Cursor Pagination Load More */}
            {catalogueQuery.hasNextPage && (
              <div className="flex justify-center pt-4">
                <button
                  type="button"
                  disabled={catalogueQuery.isFetchingNextPage}
                  onClick={() => void catalogueQuery.fetchNextPage()}
                  className="inline-flex items-center gap-2 rounded-md border border-[#D1D5DB] bg-white px-5 py-2.5 text-sm font-semibold text-[#111827] transition-colors hover:border-[#0F3D2E] hover:text-[#0F3D2E] disabled:opacity-60"
                >
                  {catalogueQuery.isFetchingNextPage && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <span>
                    {catalogueQuery.isFetchingNextPage
                      ? 'Loading next 12 vehicles...'
                      : 'Load More Vehicles'}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
