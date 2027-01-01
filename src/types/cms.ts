export type HpiStatus = 'HPI Clear' | 'Cat N' | 'Cat S';
export type UlezStatus = 'ULEZ Compliant' | 'ULEZ Exempt' | 'Non-ULEZ';
export type V5cStatus = 'V5C Present' | 'V5C Applied For (V62)';
export type FuelType = 'Petrol' | 'Diesel' | 'Plug-in Hybrid' | 'Hybrid' | 'Electric';
export type AuctionGrade = 'Grade 1' | 'Grade 2' | 'Grade 3' | 'Grade 4';
export type PricingBasis = 'Guide Price' | 'Reserve Met' | 'Near Reserve' | 'Buy It Now' | 'Hammer Sold';
export type VehicleStatus = 'Upcoming' | 'Available' | 'Under Offer' | 'Sold';

export interface VehicleImage {
  id: string;
  url: string;
  thumbUrl: string;
  storagePath: string;
  thumbStoragePath: string;
  caption: string;
  width: number;
  height: number;
}

export interface VehicleAuctionSheet {
  url: string;
  thumbUrl: string;
  storagePath: string;
  thumbStoragePath: string;
  width: number;
  height: number;
  uploadedAtMs: number;
}

export interface Vehicle {
  id: string;
  vrm: string;
  make: string;
  model: string;
  trim: string;
  year: number;
  mileage: number;
  colour: string;
  fuelType: FuelType;
  transmission: string;
  engineSize: string;
  hpiStatus: HpiStatus;
  hpiNote: string;
  ulezStatus: UlezStatus;
  motExpiry: string;
  v5cStatus: V5cStatus;
  keysCount: number;
  lotNumber: string;
  auctionGrade: AuctionGrade;
  location: string;
  serviceHistory: string;
  description: string;
  pricingBasis: PricingBasis;
  priceGbp: number;
  buyersPremiumRate: number;
  onlineFeeGbp: number;
  status: VehicleStatus;
  featured: boolean;
  published: boolean;
  isSample?: boolean;
  auctionAt?: string;
  soldOn?: string;
  viewingSlots?: string[];
  coverUrl: string;
  coverThumbUrl: string;
  images: VehicleImage[];
  auctionSheet: VehicleAuctionSheet | null;
  createdAtMs: number;
  updatedAtMs: number;
}

export type VehicleInput = Omit<Vehicle, 'id' | 'createdAtMs' | 'updatedAtMs'>;

export interface Guide {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  bodyMarkdown: string;
  coverUrl: string;
  coverStoragePath: string;
  readMinutes: number;
  published: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export type GuideInput = Omit<Guide, 'id' | 'createdAtMs' | 'updatedAtMs'>;

export type AdPlacement = 'guides_top' | 'catalogue_mid';

export interface Sponsor {
  id: string;
  name: string;
  headline: string;
  subtext: string;
  ctaLabel: string;
  targetUrl: string;
  placement: AdPlacement;
  bannerUrl: string;
  bannerStoragePath: string;
  startDate: string;
  endDate: string;
  active: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export type SponsorInput = Omit<Sponsor, 'id' | 'createdAtMs' | 'updatedAtMs'>;

export type AdSlotMode = 'direct' | 'adsense' | 'off';

export interface AdSlot {
  slotId: AdPlacement;
  label: string;
  visibility: 'public';
  mode: AdSlotMode;
  adsenseSlotId: string;
  reservedHeightPx: number;
  updatedAtMs: number;
}

export type EnquiryStatus = 'New' | 'Replied' | 'Archived' | 'Confirmed' | 'Declined';

export interface Enquiry {
  id: string;
  vehicleId: string;
  vehicleTitle: string;
  appointment?: string;
  delivery?: string;
  vrm: string;
  fullName: string;
  email: string;
  phone: string;
  message: string;
  status: EnquiryStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SiteSettings {
  companyName: string;
  tagline: string;
  brandIcon?: string;
  heroImage?: string;
  companyNumber?: string;
  registeredOffice?: string;
  biddingInfo?: string;
  retention?: string;
  termsText?: string;
  privacyText?: string;
  phone: string;
  email: string;
  addressEnfield: string;
  addressHeathrow: string;
  addressDartford: string;
  openingHours: string;
  defaultBuyersPremiumNote: string;
  adsenseClientId: string;
  gaMeasurementId: string;
  updatedAtMs: number;
}

export type SiteSettingsInput = Omit<SiteSettings, 'updatedAtMs'>;

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'owner';
  active: boolean;
}

export interface CookiePreferences {
  essential: true;
  analytics: boolean;
  advertising: boolean;
  decidedAt: string | null;
}

export interface VehicleFeeEstimate {
  vehiclePrice: number;
  buyersPremium: number;
  buyersPremiumRate: number;
  onlineFee: number;
  vatOnFees: number;
  totalPayable: number;
}
