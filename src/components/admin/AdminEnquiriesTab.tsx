import { dateLabel } from '../../utils/catalogue';
import React, { useMemo, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Mail, Phone, Trash2 } from 'lucide-react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  deleteEnquiry,
  ENQUIRIES_PAGE_SIZE,
  fetchEnquiriesAdminPage,
  updateEnquiryStatus,
} from '../../services/cmsFirebase';
import type { EnquiryStatus } from '../../types/cms';
import { VrmPlate } from '../VrmPlate';

export const AdminEnquiriesTab: React.FC = () => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<EnquiryStatus | 'ALL'>('ALL');

  const enquiriesQuery = useInfiniteQuery({
    queryKey: ['admin', 'enquiries', statusFilter],
    queryFn: ({ pageParam }) =>
      fetchEnquiriesAdminPage({
        cursor: pageParam as QueryDocumentSnapshot<DocumentData> | null,
        pageSize: ENQUIRIES_PAGE_SIZE,
        statusFilter,
      }),
    initialPageParam: null as QueryDocumentSnapshot<DocumentData> | null,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor : undefined),
    staleTime: 30 * 1000,
  });

  const enquiries = useMemo(
    () => enquiriesQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [enquiriesQuery.data],
  );

  const handleStatusChange = async (id: string, status: EnquiryStatus) => {
    try {
      await updateEnquiryStatus(id, status);
    } catch {
      window.alert('Status could not be changed. Confirm the slot is still assigned to this request.');
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    await queryClient.invalidateQueries({ queryKey: ['admin', 'enquiries'] });
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this enquiry and release any associated slot? This cannot be undone.'))
      return;
    try {
      await deleteEnquiry(id);
    } catch {
      window.alert('Unable to delete the enquiry. Please try again.');
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    await queryClient.invalidateQueries({ queryKey: ['admin', 'enquiries'] });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-lg font-bold text-[#111827]">
            Buyer Enquiries Inbox ({enquiries.length}
            {enquiriesQuery.hasNextPage ? '+' : ''})
          </h2>
          <p className="text-xs text-[#6B7280]">
            Enquiries submitted through the site’s contact and vehicle forms. Accessible to authorised
            administrators only.
          </p>
        </div>

        <select
          aria-label="Filter enquiries by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as EnquiryStatus | 'ALL')}
          className="rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-xs font-semibold text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="New">New</option>
          <option value="Replied">Replied</option>
          <option value="Archived">Archived</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Declined">Declined</option>
        </select>
      </div>

      {enquiriesQuery.isLoading && (
        <div className="flex items-center gap-2 text-sm text-[#4B5563]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F3D2E]" />
          <span>Loading enquiries...</span>
        </div>
      )}

      {enquiriesQuery.isError && (
        <button className="btn" onClick={() => enquiriesQuery.refetch()}>
          Retry loading enquiries
        </button>
      )}
      {!enquiriesQuery.isError && !enquiriesQuery.isLoading && enquiries.length === 0 && (
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#111827]">No buyer enquiries found.</p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Enquiries submitted from public vehicle and contact pages appear here once received.
          </p>
        </div>
      )}

      <div className="space-y-3">
        {enquiries.map((enq) => (
          <article key={enq.id} className="space-y-3 rounded-lg border border-[#E5E7EB] bg-white p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <VrmPlate vrm={enq.vrm} size="sm" />
                  <span className="font-display text-sm font-bold text-[#111827]">
                    {enq.vehicleTitle}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#4B5563]">
                  <span className="font-semibold text-[#111827]">{enq.fullName}</span>
                  <a
                    href={`mailto:${enq.email}`}
                    className="inline-flex items-center gap-1 text-[#0F3D2E] hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>{enq.email}</span>
                  </a>
                  {enq.phone && (
                    <a
                      href={`tel:${enq.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1 text-[#111827] hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#0F3D2E]" />
                      <span className="tabular-nums">{enq.phone}</span>
                    </a>
                  )}
                  <span className="text-[#6B7280]">
                    {new Date(enq.createdAtMs).toLocaleString('en-GB', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <select
                  aria-label={`Enquiry status for ${enq.fullName}`}
                  value={enq.status}
                  onChange={(e) => void handleStatusChange(enq.id, e.target.value as EnquiryStatus)}
                  className="rounded border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#111827] focus:border-[#0F3D2E] focus:outline-none"
                >
                  <option value="New">New</option>
                  <option value="Replied">Replied</option>
                  {enq.appointment && (
                    <>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Declined">Decline &amp; release slot</option>
                    </>
                  )}
                  <option value="Archived">Archived</option>
                </select>
                <button
                  type="button"
                  onClick={() => void handleDelete(enq.id)}
                  aria-label="Delete enquiry"
                  className="rounded border border-[#FECACA] bg-white p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {enq.appointment && (
              <div className="schedule">
                <strong>Viewing request · {dateLabel(enq.appointment)} London</strong>
                <span>
                  Use the email link to confirm arrangements with the buyer. Declining releases the slot.
                </span>
              </div>
            )}
            {enq.delivery && (
              <span className={enq.delivery === 'failed' ? 'warn' : ''}>
                Staff email · {enq.delivery}
              </span>
            )}
            <p className="rounded-md border border-[#F3F4F6] bg-[#F7F8FA] p-3 text-sm leading-relaxed text-[#374151]">
              {enq.message}
            </p>
          </article>
        ))}
      </div>

      {enquiriesQuery.hasNextPage && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={enquiriesQuery.isFetchingNextPage}
            onClick={() => void enquiriesQuery.fetchNextPage()}
            className="inline-flex items-center gap-2 rounded-md border border-[#D1D5DB] bg-white px-5 py-2 text-xs font-semibold text-[#111827] hover:border-[#0F3D2E] hover:text-[#0F3D2E] disabled:opacity-60"
          >
            {enquiriesQuery.isFetchingNextPage && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{enquiriesQuery.isFetchingNextPage ? 'Loading more...' : 'Load More Enquiries'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
