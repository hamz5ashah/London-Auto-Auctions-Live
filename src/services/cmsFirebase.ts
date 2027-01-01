import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';
import { db, functions, handleFirestoreError, OperationType, storage } from '../firebase';
import type {
  AdPlacement,
  AdSlot,
  AdSlotMode,
  Enquiry,
  EnquiryStatus,
  Guide,
  GuideInput,
  HpiStatus,
  SiteSettings,
  SiteSettingsInput,
  Sponsor,
  SponsorInput,
  Vehicle,
  VehicleAuctionSheet,
  VehicleImage,
  VehicleInput,
  VehicleStatus,
} from '../types/cms';
import {
  processAuctionSheet,
  processBannerOrCoverImage,
  processVehiclePhoto,
} from '../utils/imagePipeline';
import {
  SEED_AD_SLOTS,
  SEED_GUIDES,
  SEED_SITE_SETTINGS,
  SEED_SPONSORS,
  SEED_VEHICLES,
} from '../data/seedUkInventory';

export const VEHICLES_PAGE_SIZE = 12;
export const ENQUIRIES_PAGE_SIZE = 20;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  companyName: '[Company Name]',
  tagline: 'UK Motor Auction Stock Catalogue',
  phone: '[UK Telephone]',
  email: '[enquiries@example.co.uk]',
  addressEnfield: '[Site 1 Address & Postcode]',
  addressHeathrow: '[Site 2 Address & Postcode]',
  addressDartford: '[Site 3 Address & Postcode]',
  openingHours: '[Opening Hours — e.g. Mon–Fri 08:30–18:00]',
  defaultBuyersPremiumNote:
    'Buyer’s Premium and administration fees apply. Check each vehicle’s fee estimator for details.',
  adsenseClientId: '',
  gaMeasurementId: '',
  updatedAtMs: 0,
};

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return Date.now();
}

function mapVehicleDoc(id: string, data: DocumentData): Vehicle {
  return {
    id,
    vrm: String(data.vrm ?? ''),
    make: String(data.make ?? ''),
    model: String(data.model ?? ''),
    trim: String(data.trim ?? ''),
    year: Number(data.year ?? 2020),
    mileage: Number(data.mileage ?? 0),
    colour: String(data.colour ?? ''),
    fuelType: data.fuelType ?? 'Petrol',
    transmission: String(data.transmission ?? ''),
    engineSize: String(data.engineSize ?? ''),
    hpiStatus: data.hpiStatus ?? 'HPI Clear',
    hpiNote: String(data.hpiNote ?? ''),
    ulezStatus: data.ulezStatus ?? 'ULEZ Compliant',
    motExpiry: String(data.motExpiry ?? ''),
    v5cStatus: data.v5cStatus ?? 'V5C Present',
    keysCount: Number(data.keysCount ?? 2),
    lotNumber: String(data.lotNumber ?? ''),
    auctionGrade: data.auctionGrade ?? 'Grade 2',
    location: String(data.location ?? 'London — Enfield'),
    serviceHistory: String(data.serviceHistory ?? ''),
    description: String(data.description ?? ''),
    pricingBasis: data.pricingBasis ?? 'Guide Price',
    priceGbp: Number(data.priceGbp ?? 0),
    buyersPremiumRate: Number(data.buyersPremiumRate ?? 5),
    onlineFeeGbp: Number(data.onlineFeeGbp ?? 95),
    status: data.status ?? 'Available',
    featured: Boolean(data.featured),
    published: Boolean(data.published),
    isSample: Boolean(data.isSample),
    coverUrl: String(data.coverUrl ?? ''),
    coverThumbUrl: String(data.coverThumbUrl ?? ''),
    images: Array.isArray(data.images) ? (data.images as VehicleImage[]) : [],
    auctionSheet: (data.auctionSheet as VehicleAuctionSheet | null) ?? null,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapGuideDoc(id: string, data: DocumentData): Guide {
  return {
    id,
    slug: String(data.slug ?? id),
    title: String(data.title ?? ''),
    summary: String(data.summary ?? ''),
    category: String(data.category ?? 'Buyer Guide'),
    bodyMarkdown: String(data.bodyMarkdown ?? ''),
    coverUrl: String(data.coverUrl ?? ''),
    coverStoragePath: String(data.coverStoragePath ?? ''),
    readMinutes: Number(data.readMinutes ?? 4),
    published: Boolean(data.published),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapSponsorDoc(id: string, data: DocumentData): Sponsor {
  return {
    id,
    name: String(data.name ?? ''),
    headline: String(data.headline ?? ''),
    subtext: String(data.subtext ?? ''),
    ctaLabel: String(data.ctaLabel ?? 'Learn More'),
    targetUrl: String(data.targetUrl ?? '#'),
    placement: (data.placement as AdPlacement) ?? 'guides_top',
    bannerUrl: String(data.bannerUrl ?? ''),
    bannerStoragePath: String(data.bannerStoragePath ?? ''),
    startDate: String(data.startDate ?? ''),
    endDate: String(data.endDate ?? ''),
    active: Boolean(data.active),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapAdSlotDoc(id: string, data: DocumentData): AdSlot {
  return {
    slotId: (data.slotId ?? id) as AdPlacement,
    label: String(data.label ?? id),
    visibility: 'public',
    mode: (data.mode as AdSlotMode) ?? 'direct',
    adsenseSlotId: String(data.adsenseSlotId ?? ''),
    reservedHeightPx: Number(data.reservedHeightPx ?? 108),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapEnquiryDoc(id: string, data: DocumentData): Enquiry {
  return {
    id,
    vehicleId: String(data.vehicleId ?? 'general'),
    vehicleTitle: String(data.vehicleTitle ?? 'General Enquiry'),
    vrm: String(data.vrm ?? 'GENERAL'),
    fullName: String(data.fullName ?? ''),
    email: String(data.email ?? ''),
    phone: String(data.phone ?? ''),
    message: String(data.message ?? ''),
    status: (data.status as EnquiryStatus) ?? 'New',
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

// ---------------------------------------------------------------------------
// Admin Authorisation Verification — strictly relies on admin_users/{uid}
// ---------------------------------------------------------------------------
export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  try {
    const snap = await getDoc(doc(db, 'admin_users', user.uid));
    if (!snap.exists()) return false;
    const data = snap.data();
    return data.active === true && data.role === 'admin';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'admin_users');
  }
}

// ---------------------------------------------------------------------------
// Public Storefront Queries (Cursor Paginated — NEVER fetches full collection)
// ---------------------------------------------------------------------------
export interface VehiclesPageResult {
  items: Vehicle[];
  nextCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export interface FetchVehiclesPageOptions {
  pageSize?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
  statusFilter?: VehicleStatus | 'ALL' | 'ACTIVE_ONLY';
  hpiFilter?: HpiStatus | 'ALL';
  featuredOnly?: boolean;
}

export async function fetchPublishedVehiclesPage(
  options: FetchVehiclesPageOptions = {}
): Promise<VehiclesPageResult> {
  const pageSize = options.pageSize ?? VEHICLES_PAGE_SIZE;
  try {
    const constraints: QueryConstraint[] = [where('published', '==', true)];

    if (options.featuredOnly) {
      constraints.push(where('featured', '==', true));
    }

    if (options.statusFilter === 'ACTIVE_ONLY') {
      constraints.push(where('status', 'in', ['Available', 'Upcoming', 'Under Offer']));
    } else if (options.statusFilter && options.statusFilter !== 'ALL') {
      constraints.push(where('status', '==', options.statusFilter));
    }

    if (options.hpiFilter && options.hpiFilter !== 'ALL') {
      constraints.push(where('hpiStatus', '==', options.hpiFilter));
    }

    constraints.push(orderBy('createdAt', 'desc'));
    if (options.cursor) {
      constraints.push(startAfter(options.cursor));
    }
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(collection(db, 'vehicles'), ...constraints));
    const docs = snap.docs;
    const hasMore = docs.length > pageSize;
    const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;
    const items = pageDocs.map((d) => mapVehicleDoc(d.id, d.data()));

    return {
      items,
      nextCursor: hasMore ? pageDocs[pageDocs.length - 1] ?? null : null,
      hasMore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'vehicles');
  }
}

export async function fetchVehicleById(vehicleId: string): Promise<Vehicle | null> {
  try {
    const snap = await getDoc(doc(db, 'vehicles', vehicleId));
    if (!snap.exists()) return null;
    return mapVehicleDoc(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `vehicles/${vehicleId}`);
  }
}

export async function fetchPublishedGuides(): Promise<Guide[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'guides'),
        where('published', '==', true),
        orderBy('createdAt', 'desc'),
        limit(24)
      )
    );
    return snap.docs.map((d) => mapGuideDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'guides');
  }
}

export async function fetchActiveSponsors(): Promise<Sponsor[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'sponsors'),
        where('active', '==', true),
        orderBy('createdAt', 'desc'),
        limit(12)
      )
    );
    return snap.docs.map((d) => mapSponsorDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'sponsors');
  }
}

export async function fetchAdSlots(): Promise<AdSlot[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'ad_slots'), where('visibility', '==', 'public'), limit(10))
    );
    return snap.docs.map((d) => mapAdSlotDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'ad_slots');
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'general'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    const data = snap.data();
    return {
      companyName: String(data.companyName ?? DEFAULT_SITE_SETTINGS.companyName),
      tagline: String(data.tagline ?? DEFAULT_SITE_SETTINGS.tagline),
      phone: String(data.phone ?? DEFAULT_SITE_SETTINGS.phone),
      email: String(data.email ?? DEFAULT_SITE_SETTINGS.email),
      addressEnfield: String(data.addressEnfield ?? DEFAULT_SITE_SETTINGS.addressEnfield),
      addressHeathrow: String(data.addressHeathrow ?? DEFAULT_SITE_SETTINGS.addressHeathrow),
      addressDartford: String(data.addressDartford ?? DEFAULT_SITE_SETTINGS.addressDartford),
      openingHours: String(data.openingHours ?? DEFAULT_SITE_SETTINGS.openingHours),
      defaultBuyersPremiumNote: String(
        data.defaultBuyersPremiumNote ?? DEFAULT_SITE_SETTINGS.defaultBuyersPremiumNote
      ),
      adsenseClientId: String(data.adsenseClientId ?? ''),
      gaMeasurementId: String(data.gaMeasurementId ?? ''),
      updatedAtMs: toMillis(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_settings/general');
  }
}

export async function submitVehicleEnquiry(payload: {
  vehicleId: string;
  vehicleTitle: string;
  vrm: string;
  fullName: string;
  email: string;
  phone: string;
  message: string;
  website?: string;
}): Promise<string> {
  try {
    const callSubmit = httpsCallable<typeof payload, { enquiryId: string }>(
      functions,
      'submitEnquiry'
    );
    const result = await callSubmit({
      vehicleId: payload.vehicleId.trim() || 'general',
      vehicleTitle: payload.vehicleTitle.trim().slice(0, 140),
      vrm: payload.vrm.trim().toUpperCase().slice(0, 16) || 'GENERAL',
      fullName: payload.fullName.trim().slice(0, 80),
      email: payload.email.trim().slice(0, 160),
      phone: payload.phone.trim().slice(0, 32),
      message: payload.message.trim().slice(0, 1200),
      website: payload.website ?? '',
    });
    return result.data.enquiryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'submitEnquiry');
  }
}

// ---------------------------------------------------------------------------
// Firebase Storage Media Pipeline (WebP 1600px/480px + Auction Sheet 2400px/600px)
// ---------------------------------------------------------------------------
function makeMediaId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function uploadVehiclePhotoToStorage(
  vehicleId: string,
  file: File
): Promise<VehicleImage> {
  const { full, thumb } = await processVehiclePhoto(file);
  const mediaId = makeMediaId();
  const storagePath = `vehicles/${vehicleId}/gallery/${mediaId}.${full.extension}`;
  const thumbStoragePath = `vehicles/${vehicleId}/gallery/${mediaId}_thumb.${thumb.extension}`;

  const [fullSnap, thumbSnap] = await Promise.all([
    uploadBytes(ref(storage, storagePath), full.blob, {
      contentType: full.mimeType,
      cacheControl: 'public, max-age=31536000, immutable',
    }),
    uploadBytes(ref(storage, thumbStoragePath), thumb.blob, {
      contentType: thumb.mimeType,
      cacheControl: 'public, max-age=31536000, immutable',
    }),
  ]);

  const [url, thumbUrl] = await Promise.all([
    getDownloadURL(fullSnap.ref),
    getDownloadURL(thumbSnap.ref),
  ]);

  return {
    id: mediaId,
    url,
    thumbUrl,
    storagePath,
    thumbStoragePath,
    caption: file.name.replace(/\.[^.]+$/, '').slice(0, 80),
    width: full.width,
    height: full.height,
  };
}

export async function uploadAuctionSheetToStorage(
  vehicleId: string,
  file: File
): Promise<VehicleAuctionSheet> {
  const { full, thumb } = await processAuctionSheet(file);
  const mediaId = makeMediaId();
  const storagePath = `vehicles/${vehicleId}/sheets/${mediaId}.${full.extension}`;
  const thumbStoragePath = `vehicles/${vehicleId}/sheets/${mediaId}_thumb.${thumb.extension}`;

  const [fullSnap, thumbSnap] = await Promise.all([
    uploadBytes(ref(storage, storagePath), full.blob, {
      contentType: full.mimeType,
      cacheControl: 'public, max-age=31536000, immutable',
    }),
    uploadBytes(ref(storage, thumbStoragePath), thumb.blob, {
      contentType: thumb.mimeType,
      cacheControl: 'public, max-age=31536000, immutable',
    }),
  ]);

  const [url, thumbUrl] = await Promise.all([
    getDownloadURL(fullSnap.ref),
    getDownloadURL(thumbSnap.ref),
  ]);

  return {
    url,
    thumbUrl,
    storagePath,
    thumbStoragePath,
    width: full.width,
    height: full.height,
    uploadedAtMs: Date.now(),
  };
}

export async function uploadMediaImageToStorage(
  folder: 'guides' | 'sponsors',
  file: File
): Promise<{ url: string; storagePath: string }> {
  const processed = await processBannerOrCoverImage(file);
  const mediaId = makeMediaId();
  const storagePath = `${folder}/${mediaId}.${processed.extension}`;
  const snap = await uploadBytes(ref(storage, storagePath), processed.blob, {
    contentType: processed.mimeType,
    cacheControl: 'public, max-age=31536000, immutable',
  });
  const url = await getDownloadURL(snap.ref);
  return { url, storagePath };
}

export async function deleteStorageObjectSafe(storagePath?: string | null): Promise<void> {
  if (!storagePath || !storagePath.trim()) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code !== 'storage/object-not-found') {
      console.warn('Storage file cleanup skipped.');
    }
  }
}

// ---------------------------------------------------------------------------
// Admin CRUD Operations (All guarded by Firestore rules & admin_users/{uid})
// ---------------------------------------------------------------------------
export async function fetchAdminVehiclesPage(
  cursor?: QueryDocumentSnapshot<DocumentData> | null,
  pageSize = 24
): Promise<VehiclesPageResult> {
  try {
    const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(collection(db, 'vehicles'), ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    return {
      items: pageDocs.map((d) => mapVehicleDoc(d.id, d.data())),
      nextCursor: hasMore ? pageDocs[pageDocs.length - 1] ?? null : null,
      hasMore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'vehicles');
  }
}

export async function getTotalVehicleCount(): Promise<number> {
  try {
    const snap = await getCountFromServer(collection(db, 'vehicles'));
    return snap.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'vehicles');
  }
}

export function createNewVehicleId(): string {
  return doc(collection(db, 'vehicles')).id;
}

export async function saveVehicle(
  vehicleId: string,
  input: VehicleInput,
  isNew: boolean
): Promise<void> {
  const normalized: VehicleInput = {
    ...input,
    vrm: input.vrm.trim().toUpperCase(),
    year: Math.round(input.year),
    mileage: Math.max(0, Math.round(input.mileage)),
    keysCount: Math.max(0, Math.min(6, Math.round(input.keysCount))),
    priceGbp: Math.max(100, Math.round(input.priceGbp)),
    buyersPremiumRate: Number(input.buyersPremiumRate),
    onlineFeeGbp: Math.max(0, Math.round(input.onlineFeeGbp)),
  };

  try {
    const docRef = doc(db, 'vehicles', vehicleId);
    if (isNew) {
      await setDoc(docRef, {
        ...normalized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        ...normalized,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `vehicles/${vehicleId}`
    );
  }
}

export async function updateVehicleQuickFlags(
  vehicleId: string,
  patch: Partial<Pick<Vehicle, 'status' | 'featured' | 'published'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'vehicles', vehicleId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `vehicles/${vehicleId}`);
  }
}

export async function deleteVehicleWithMedia(vehicle: Vehicle): Promise<void> {
  try {
    await deleteDoc(doc(db, 'vehicles', vehicle.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `vehicles/${vehicle.id}`);
  }

  const pathsToDelete: string[] = [];
  for (const img of vehicle.images) {
    if (img.storagePath) pathsToDelete.push(img.storagePath);
    if (img.thumbStoragePath) pathsToDelete.push(img.thumbStoragePath);
  }
  if (vehicle.auctionSheet?.storagePath) {
    pathsToDelete.push(vehicle.auctionSheet.storagePath);
  }
  if (vehicle.auctionSheet?.thumbStoragePath) {
    pathsToDelete.push(vehicle.auctionSheet.thumbStoragePath);
  }

  await Promise.all(pathsToDelete.map((p) => deleteStorageObjectSafe(p)));
}

// Guides Admin
export async function fetchAllGuidesAdmin(): Promise<Guide[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'guides'), orderBy('createdAt', 'desc'), limit(50))
    );
    return snap.docs.map((d) => mapGuideDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'guides');
  }
}

export async function saveGuide(
  guideId: string | null,
  input: GuideInput
): Promise<string> {
  const cleanSlug = input.slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const payload = {
    ...input,
    slug: cleanSlug || `guide-${Date.now()}`,
    readMinutes: Math.max(1, Math.min(60, Math.round(input.readMinutes))),
  };
  try {
    if (!guideId) {
      const refDoc = await addDoc(collection(db, 'guides'), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return refDoc.id;
    }
    await updateDoc(doc(db, 'guides', guideId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return guideId;
  } catch (error) {
    handleFirestoreError(
      error,
      guideId ? OperationType.UPDATE : OperationType.CREATE,
      guideId ? `guides/${guideId}` : 'guides'
    );
  }
}

export async function deleteGuideWithMedia(guide: Guide): Promise<void> {
  try {
    await deleteDoc(doc(db, 'guides', guide.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `guides/${guide.id}`);
  }
  await deleteStorageObjectSafe(guide.coverStoragePath);
}

// Sponsors & Ad Slots Admin
export async function fetchAllSponsorsAdmin(): Promise<Sponsor[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'sponsors'), orderBy('createdAt', 'desc'), limit(30))
    );
    return snap.docs.map((d) => mapSponsorDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'sponsors');
  }
}

export async function saveSponsor(
  sponsorId: string | null,
  input: SponsorInput
): Promise<string> {
  try {
    if (!sponsorId) {
      const refDoc = await addDoc(collection(db, 'sponsors'), {
        ...input,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return refDoc.id;
    }
    await updateDoc(doc(db, 'sponsors', sponsorId), {
      ...input,
      updatedAt: serverTimestamp(),
    });
    return sponsorId;
  } catch (error) {
    handleFirestoreError(
      error,
      sponsorId ? OperationType.UPDATE : OperationType.CREATE,
      sponsorId ? `sponsors/${sponsorId}` : 'sponsors'
    );
  }
}

export async function deleteSponsorWithMedia(sponsor: Sponsor): Promise<void> {
  try {
    await deleteDoc(doc(db, 'sponsors', sponsor.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `sponsors/${sponsor.id}`);
  }
  await deleteStorageObjectSafe(sponsor.bannerStoragePath);
}

export async function saveAdSlot(slot: Omit<AdSlot, 'updatedAtMs'>): Promise<void> {
  try {
    const docRef = doc(db, 'ad_slots', slot.slotId);
    const existing = await getDoc(docRef);
    const payload = {
      slotId: slot.slotId,
      label: slot.label.trim(),
      visibility: 'public' as const,
      mode: slot.mode,
      adsenseSlotId: slot.adsenseSlotId.trim(),
      reservedHeightPx: Math.max(60, Math.min(320, Math.round(slot.reservedHeightPx))),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(docRef, {
        label: payload.label,
        mode: payload.mode,
        adsenseSlotId: payload.adsenseSlotId,
        reservedHeightPx: payload.reservedHeightPx,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `ad_slots/${slot.slotId}`);
  }
}

// Enquiries Inbox Admin (Cursor Paginated)
export interface EnquiriesPageResult {
  items: Enquiry[];
  nextCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchEnquiriesAdminPage(options: {
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
  pageSize?: number;
  statusFilter?: EnquiryStatus | 'ALL';
} = {}): Promise<EnquiriesPageResult> {
  const pageSize = options.pageSize ?? ENQUIRIES_PAGE_SIZE;
  try {
    const constraints: QueryConstraint[] = [];
    if (options.statusFilter && options.statusFilter !== 'ALL') {
      constraints.push(where('status', '==', options.statusFilter));
    }
    constraints.push(orderBy('createdAt', 'desc'));
    if (options.cursor) {
      constraints.push(startAfter(options.cursor));
    }
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(collection(db, 'enquiries'), ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    return {
      items: pageDocs.map((d) => mapEnquiryDoc(d.id, d.data())),
      nextCursor: hasMore ? pageDocs[pageDocs.length - 1] ?? null : null,
      hasMore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'enquiries');
  }
}

export async function updateEnquiryStatus(
  enquiryId: string,
  status: EnquiryStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'enquiries', enquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `enquiries/${enquiryId}`);
  }
}

export async function deleteEnquiry(enquiryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'enquiries', enquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `enquiries/${enquiryId}`);
  }
}

// Site Settings Admin
export async function saveSiteSettings(input: SiteSettingsInput): Promise<void> {
  try {
    const docRef = doc(db, 'site_settings', 'general');
    const existing = await getDoc(docRef);
    const payload = {
      ...input,
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(docRef, payload);
    } else {
      await setDoc(docRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_settings/general');
  }
}

// ---------------------------------------------------------------------------
// One-Time Admin-Only "Seed Sample UK Inventory" Action
// ---------------------------------------------------------------------------
export async function seedSampleUkInventory(): Promise<{
  vehiclesCreated: number;
  guidesCreated: number;
  sponsorsCreated: number;
  adSlotsCreated: number;
}> {
  const existingCount = await getTotalVehicleCount();
  if (existingCount > 0) {
    throw new Error(
      'Sample UK inventory can only be seeded once when the catalogue is empty.'
    );
  }

  try {
    const batch = writeBatch(db);

    for (const item of SEED_VEHICLES) {
      const refDoc = doc(db, 'vehicles', item.id);
      const { id: _id, ...fields } = item;
      batch.set(refDoc, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const guide of SEED_GUIDES) {
      const refDoc = doc(db, 'guides', guide.id);
      const { id: _id, ...fields } = guide;
      batch.set(refDoc, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const sponsor of SEED_SPONSORS) {
      const refDoc = doc(db, 'sponsors', sponsor.id);
      const { id: _id, ...fields } = sponsor;
      batch.set(refDoc, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const slot of SEED_AD_SLOTS) {
      const refDoc = doc(db, 'ad_slots', slot.slotId);
      batch.set(refDoc, {
        ...slot,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'site_settings', 'general'), {
      ...SEED_SITE_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      vehiclesCreated: SEED_VEHICLES.length,
      guidesCreated: SEED_GUIDES.length,
      sponsorsCreated: SEED_SPONSORS.length,
      adSlotsCreated: SEED_AD_SLOTS.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedSampleUkInventory');
  }
}
