import React, { useMemo } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  fetchPublishedVehiclesPage,
  VEHICLES_PAGE_SIZE,
} from '../services/cmsFirebase';
import { VehicleCard } from './VehicleCard';

interface SoldArchivePageProps {
  onSelectVehicle: (vehicleId: string) => void;
}

export const SoldArchivePage: React.FC<SoldArchivePageProps> = ({ onSelectVehicle }) => {
  const soldQuery = useInfiniteQuery({
    queryKey: ['vehicles', 'sold'],
    queryFn: ({ pageParam }) =>
      fetchPublishedVehiclesPage({
        pageSize: VEHICLES_PAGE_SIZE,
        cursor: pageParam as QueryDocumentSnapshot<DocumentData> | null,
        statusFilter: 'Sold',
      }),
    initialPageParam: null as QueryDocumentSnapshot<DocumentData> | null,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor : undefined),
    staleTime: 3 * 60 * 1000,
  });

  const soldVehicles = useMemo(
    () => soldQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [soldQuery.data]
  );

  return (
    <div className="mx-auto max-w-[1320px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-lg border border-[#E5E7EB] bg-white px-6 py-6 sm:px-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F3D2E]">
          Completed Sales
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#111827]">
          Sold Results Archive
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#4B5563]">
          Previously listed vehicles marked as sold. Any listing marked as a Sample Listing is
          included for catalogue demonstration only.
        </p>
      </section>

      {soldQuery.isLoading && (
        <div className="flex items-center gap-2 text-sm text-[#4B5563]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F3D2E]" />
          <span>Loading sold vehicles...</span>
        </div>
      )}

      {!soldQuery.isLoading && soldVehicles.length === 0 && (
        <div className="rounded-lg border border-[#E5E7EB] bg-white px-6 py-12 text-center">
          <h2 className="font-display text-base font-bold text-[#111827]">
            No Sold Vehicles Recorded Yet
          </h2>
          <p className="mt-1.5 text-sm text-[#4B5563]">
            Vehicles marked as Sold will appear here automatically.
          </p>
        </div>
      )}

      {soldVehicles.length > 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {soldVehicles.map((vehicle) => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                onSelect={onSelectVehicle}
              />
            ))}
          </div>

          {soldQuery.hasNextPage && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={soldQuery.isFetchingNextPage}
                onClick={() => void soldQuery.fetchNextPage()}
                className="inline-flex items-center gap-2 rounded-md border border-[#D1D5DB] bg-white px-5 py-2.5 text-sm font-semibold text-[#111827] hover:border-[#0F3D2E] hover:text-[#0F3D2E] disabled:opacity-60"
              >
                {soldQuery.isFetchingNextPage && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Load Older Sold Results</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
