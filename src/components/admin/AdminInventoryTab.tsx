import { compact, dateLabel } from '../../utils/catalogue';
import React, { useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Loader2, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  deleteVehicleWithMedia,
  fetchAdminVehiclesPage,
  updateVehicleQuickFlags,
} from '../../services/cmsFirebase';
import type { Vehicle, VehicleStatus } from '../../types/cms';
import { formatGBP, formatMileage } from '../../utils/auctionLogic';
import { VrmPlate } from '../VrmPlate';
import { VehicleEditorModal } from './VehicleEditorModal';

export const AdminInventoryTab: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null | undefined>(undefined);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const inventoryQuery = useInfiniteQuery({
    queryKey: ['admin', 'vehicles'],
    queryFn: ({ pageParam }) =>
      fetchAdminVehiclesPage(pageParam as QueryDocumentSnapshot<DocumentData> | null, 24),
    initialPageParam: null as QueryDocumentSnapshot<DocumentData> | null,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor : undefined),
    staleTime: 60 * 1000,
  });

  const vehicles = useMemo(
    () => inventoryQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [inventoryQuery.data],
  );

  const { hasNextPage, isFetching, isFetchNextPageError, fetchNextPage } = inventoryQuery;
  useEffect(() => {
    if (search.trim() && hasNextPage && !isFetching && !isFetchNextPageError) void fetchNextPage();
  }, [search, hasNextPage, isFetching, isFetchNextPageError, fetchNextPage, vehicles.length]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter(
      (v) =>
        compact(v.vrm).includes(compact(q)) ||
        `${v.vrm} ${v.make} ${v.model} ${v.lotNumber} ${v.status}`.toLowerCase().includes(q),
    );
  }, [vehicles, search]);

  const invalidateAllVehicleQueries = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'vehicles'] });
    for (const k of [['vehicles'], ['stock'], ['lot'], ['admin', 'dashboard']])
      await queryClient.invalidateQueries({ queryKey: k });
    await queryClient.invalidateQueries({ queryKey: ['admin', 'vehicleCount'] });
  };

  const handleQuickPatch = async (
    vehicleId: string,
    patch: Partial<Pick<Vehicle, 'status' | 'featured' | 'published'>>,
  ) => {
    setBusyId(vehicleId);
    try {
      await updateVehicleQuickFlags(vehicleId, patch);
      await invalidateAllVehicleQueries();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (vehicle: Vehicle) => {
    setBusyId(vehicle.id);
    try {
      await deleteVehicleWithMedia(vehicle);
      setConfirmDeleteId(null);
      await invalidateAllVehicleQueries();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display font-bold">Inventory list</h2>
          <p className="text-sm text-slate-600">Manage prices, availability and catalogue visibility.</p>
        </div>

        <button
          type="button"
          onClick={() => setEditingVehicle(null)}
          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0F3D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16523F]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Vehicle</span>
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
        <input
          type="search"
          aria-label="Filter inventory"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by registration, make, model or lot"
          className="w-full rounded-md border border-[#D1D5DB] bg-white py-2 pl-9 pr-3 text-sm text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
        />
      </div>

      {inventoryQuery.isLoading && (
        <div className="flex items-center gap-2 py-8 text-sm text-[#4B5563]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F3D2E]" />
          <span>Loading vehicle inventory...</span>
        </div>
      )}

      {inventoryQuery.isError && (
        <button className="btn" onClick={() => inventoryQuery.refetch()}>
          Retry loading inventory
        </button>
      )}
      {!inventoryQuery.isLoading && !inventoryQuery.isError && filtered.length === 0 && (
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#111827]">
            {vehicles.length ? 'No matching vehicles' : 'No vehicles in inventory yet.'}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            {vehicles.length
              ? 'Try a different search.'
              : 'Use Add Vehicle to create your first listing.'}
          </p>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] bg-white">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                <th className="px-4 py-3">Vehicle &amp; VRM</th>
                <th className="px-4 py-3">Provenance</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Flags</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filtered.map((v) => {
                const isBusy = busyId === v.id;
                return (
                  <tr key={v.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-18 shrink-0 overflow-hidden rounded border border-[#E5E7EB] bg-[#F3F4F6]">
                          {v.coverThumbUrl || v.coverUrl ? (
                            <img
                              src={v.coverThumbUrl || v.coverUrl}
                              alt={v.vrm}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#111827]">
                            {v.year} {v.make} {v.model}
                          </p>
                          {v.auctionAt && v.status !== 'Sold' && (
                            <span className="text-slate-600">{dateLabel(v.auctionAt)}</span>
                          )}
                          <div className="mt-1 flex items-center gap-2">
                            <VrmPlate vrm={v.vrm} size="sm" />
                            <span className="font-mono text-[11px] text-[#6B7280]">{v.lotNumber}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-[#4B5563]">
                      <p className="font-medium text-[#111827]">
                        {v.hpiStatus} · {v.ulezStatus}
                      </p>
                      <p className="mt-0.5 text-[11px]">
                        {formatMileage(v.mileage)} · MOT {v.motExpiry} · {v.auctionGrade}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-bold tabular-nums text-[#111827]">{formatGBP(v.priceGbp)}</p>
                      <p className="text-[11px] text-[#6B7280]">{v.pricingBasis}</p>
                    </td>

                    <td className="px-4 py-3">
                      <select
                        aria-label={`Status for ${v.vrm}`}
                        disabled={isBusy}
                        value={v.status}
                        onChange={(e) =>
                          void handleQuickPatch(v.id, {
                            status: e.target.value as VehicleStatus,
                          })
                        }
                        className="rounded border border-[#D1D5DB] bg-white px-2 py-1 text-xs font-semibold text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
                      >
                        <option value="Upcoming">Upcoming</option>
                        <option value="Available">Available</option>
                        <option value="Under Offer">Under Offer</option>
                        <option value="Sold">Sold</option>
                      </select>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleQuickPatch(v.id, { featured: !v.featured })}
                          title="Toggle Featured"
                          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold ${
                            v.featured
                              ? 'border-[#0F3D2E] bg-[#EDF4F1] text-[#0F3D2E]'
                              : 'border-[#E5E7EB] bg-white text-[#6B7280]'
                          }`}
                        >
                          <Star className="h-3 w-3" />
                          <span>Featured</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleQuickPatch(v.id, { published: !v.published })}
                          title="Toggle Published"
                          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold ${
                            v.published
                              ? 'border-[#0F3D2E] bg-[#0F3D2E] text-white'
                              : 'border-[#D1D5DB] bg-[#F7F8FA] text-[#4B5563]'
                          }`}
                        >
                          {v.published ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          <span>{v.published ? 'Live' : 'Draft'}</span>
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right">
                      {confirmDeleteId === v.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(v)}
                            className="rounded bg-[#B91C1C] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#991B1B]"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded border border-[#D1D5DB] px-2 py-1 text-[11px] font-medium text-[#4B5563]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingVehicle(v)}
                            className="inline-flex items-center gap-1 rounded border border-[#D1D5DB] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111827] hover:border-[#0F3D2E] hover:text-[#0F3D2E]"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            aria-label={'Delete ' + v.vrm}
                            onClick={() => setConfirmDeleteId(v.id)}
                            className="inline-flex items-center gap-1 rounded border border-[#FECACA] bg-white px-2 py-1 text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {inventoryQuery.hasNextPage && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={inventoryQuery.isFetchingNextPage}
            onClick={() => void inventoryQuery.fetchNextPage()}
            className="rounded-md border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:border-[#0F3D2E]"
          >
            {inventoryQuery.isFetchingNextPage ? 'Loading...' : 'Load More Inventory'}
          </button>
        </div>
      )}

      {editingVehicle !== undefined && (
        <VehicleEditorModal
          vehicle={editingVehicle}
          onClose={() => setEditingVehicle(undefined)}
          onSaved={() => {
            setEditingVehicle(undefined);
            void invalidateAllVehicleQueries();
          }}
        />
      )}
    </div>
  );
};
