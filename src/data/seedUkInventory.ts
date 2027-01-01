import type {
  AdSlot,
  GuideInput,
  SiteSettingsInput,
  SponsorInput,
  VehicleInput,
} from '../types/cms';

export interface SeedVehicleRecord extends VehicleInput {
  id: string;
}

export interface SeedGuideRecord extends GuideInput {
  id: string;
}

export interface SeedSponsorRecord extends SponsorInput {
  id: string;
}

export const SEED_VEHICLES: SeedVehicleRecord[] = [
  {
    id: 'veh-lr-defender-110',
    vrm: 'LB23 XTR',
    make: 'Land Rover',
    model: 'Defender 110',
    trim: '3.0 D250 SE Auto 4WD',
    year: 2023,
    mileage: 18420,
    colour: 'Santorini Black Metallic',
    fuelType: 'Diesel',
    transmission: '8-Speed Automatic',
    engineSize: '3.0L I6 MHEV',
    hpiStatus: 'HPI Clear',
    hpiNote: 'Sample listing HPI Clear entry. Buyers should run independent HPI and DVSA checks on real stock.',
    ulezStatus: 'ULEZ Compliant',
    motExpiry: 'Mar 2027',
    v5cStatus: 'V5C Present',
    keysCount: 2,
    lotNumber: 'LOT 104',
    auctionGrade: 'Grade 1',
    location: 'Sample Site — Location 1',
    serviceHistory: 'Sample main dealer service record (2 stamps)',
    description:
      'SAMPLE LISTING — NOT FOR SALE. Example Defender 110 D250 SE entry demonstrating VRM, HPI, ULEZ, MOT, and fee calculator layout.',
    pricingBasis: 'Reserve Met',
    priceGbp: 52400,
    buyersPremiumRate: 4.5,
    onlineFeeGbp: 95,
    status: 'Available',
    featured: true,
    published: true,
    isSample: true,
    coverUrl: '/sample-images/lot_defender_110.webp',
    coverThumbUrl: '/sample-images/lot_defender_110_thumb.webp',
    images: [
      {
        id: 'seed-def-1',
        url: '/sample-images/lot_defender_110.webp',
        thumbUrl: '/sample-images/lot_defender_110_thumb.webp',
        storagePath: '',
        thumbStoragePath: '',
        caption: 'Front three-quarter view (sample image)',
        width: 1280,
        height: 720,
      },
    ],
    auctionSheet: null,
  },
  {
    id: 'veh-porsche-macan-s',
    vrm: 'YK22 MPN',
    make: 'Porsche',
    model: 'Macan S',
    trim: '2.9T V6 PDK 4WD',
    year: 2022,
    mileage: 22950,
    colour: 'Volcano Grey Metallic',
    fuelType: 'Petrol',
    transmission: '7-Speed PDK',
    engineSize: '2.9L V6 Twin-Turbo',
    hpiStatus: 'HPI Clear',
    hpiNote: 'Sample listing HPI Clear entry. Buyers should complete independent HPI and DVSA checks.',
    ulezStatus: 'ULEZ Compliant',
    motExpiry: 'Sep 2026',
    v5cStatus: 'V5C Present',
    keysCount: 2,
    lotNumber: 'LOT 108',
    auctionGrade: 'Grade 1',
    location: 'Sample Site — Location 2',
    serviceHistory: 'Sample Porsche main dealer service record',
    description:
      'SAMPLE LISTING — NOT FOR SALE. Example Macan S catalogue entry included to demonstrate vehicle specs and gallery display.',
    pricingBasis: 'Reserve Met',
    priceGbp: 46800,
    buyersPremiumRate: 4.5,
    onlineFeeGbp: 95,
    status: 'Available',
    featured: true,
    published: true,
    isSample: true,
    coverUrl: '/sample-images/lot_porsche_macan.webp',
    coverThumbUrl: '/sample-images/lot_porsche_macan_thumb.webp',
    images: [
      {
        id: 'seed-macan-1',
        url: '/sample-images/lot_porsche_macan.webp',
        thumbUrl: '/sample-images/lot_porsche_macan_thumb.webp',
        storagePath: '',
        thumbStoragePath: '',
        caption: 'Front three-quarter view (sample image)',
        width: 1280,
        height: 720,
      },
    ],
    auctionSheet: null,
  },
  {
    id: 'veh-bmw-330e-touring',
    vrm: 'BV72 ZWR',
    make: 'BMW',
    model: '330e M Sport',
    trim: '2.0 PHEV Touring Auto (M Sport Pro)',
    year: 2022,
    mileage: 31640,
    colour: 'Portimao Blue Metallic',
    fuelType: 'Plug-in Hybrid',
    transmission: '8-Speed Steptronic',
    engineSize: '2.0L Petrol / 12kWh PHEV',
    hpiStatus: 'HPI Clear',
    hpiNote: 'Sample listing HPI Clear entry for demonstration only.',
    ulezStatus: 'ULEZ Compliant',
    motExpiry: 'Nov 2026',
    v5cStatus: 'V5C Present',
    keysCount: 2,
    lotNumber: 'LOT 112',
    auctionGrade: 'Grade 2',
    location: 'Sample Site — Location 1',
    serviceHistory: 'Sample BMW digital service history (3 visits)',
    description:
      'SAMPLE LISTING — NOT FOR SALE. Example 330e M Sport Touring listing showing plug-in hybrid and ULEZ attributes.',
    pricingBasis: 'Near Reserve',
    priceGbp: 26750,
    buyersPremiumRate: 5.0,
    onlineFeeGbp: 95,
    status: 'Available',
    featured: true,
    published: true,
    isSample: true,
    coverUrl: '/sample-images/lot_bmw_330e_touring.webp',
    coverThumbUrl: '/sample-images/lot_bmw_330e_touring_thumb.webp',
    images: [
      {
        id: 'seed-bmw-1',
        url: '/sample-images/lot_bmw_330e_touring.webp',
        thumbUrl: '/sample-images/lot_bmw_330e_touring_thumb.webp',
        storagePath: '',
        thumbStoragePath: '',
        caption: 'Front three-quarter view (sample image)',
        width: 1280,
        height: 720,
      },
    ],
    auctionSheet: null,
  },
  {
    id: 'veh-mercedes-c220d-cab',
    vrm: 'EY21 KDF',
    make: 'Mercedes-Benz',
    model: 'C220d AMG Line',
    trim: '2.0d Premium Cabriolet 9G-Tronic',
    year: 2021,
    mileage: 38120,
    colour: 'Obsidian Black Metallic',
    fuelType: 'Diesel',
    transmission: '9G-Tronic Auto',
    engineSize: '2.0L Euro 6d Diesel',
    hpiStatus: 'Cat N',
    hpiNote:
      'Sample Category N (Non-Structural) disclosure example. Always confirm insurance history independently on real vehicles.',
    ulezStatus: 'ULEZ Compliant',
    motExpiry: 'Aug 2026',
    v5cStatus: 'V5C Present',
    keysCount: 2,
    lotNumber: 'LOT 117',
    auctionGrade: 'Grade 2',
    location: 'Sample Site — Location 3',
    serviceHistory: 'Sample specialist service invoices',
    description:
      'SAMPLE LISTING — NOT FOR SALE. Example C220d Cabriolet demonstrating how Category N listings are highlighted.',
    pricingBasis: 'Guide Price',
    priceGbp: 19400,
    buyersPremiumRate: 5.0,
    onlineFeeGbp: 95,
    status: 'Available',
    featured: false,
    published: true,
    isSample: true,
    coverUrl: '/sample-images/lot_mercedes_c220d_cabriolet.webp',
    coverThumbUrl: '/sample-images/lot_mercedes_c220d_cabriolet_thumb.webp',
    images: [
      {
        id: 'seed-merc-1',
        url: '/sample-images/lot_mercedes_c220d_cabriolet.webp',
        thumbUrl: '/sample-images/lot_mercedes_c220d_cabriolet_thumb.webp',
        storagePath: '',
        thumbStoragePath: '',
        caption: 'Front three-quarter view (sample image)',
        width: 1280,
        height: 720,
      },
    ],
    auctionSheet: null,
  },
  {
    id: 'veh-audi-q4-etron',
    vrm: 'OE73 VPL',
    make: 'Audi',
    model: 'Q4 e-tron',
    trim: '40 S line 82kWh Auto (Comfort & Sound)',
    year: 2023,
    mileage: 14890,
    colour: 'Glacier White Metallic',
    fuelType: 'Electric',
    transmission: 'Single-Speed Automatic',
    engineSize: '82kWh Electric (204 PS)',
    hpiStatus: 'HPI Clear',
    hpiNote: 'Sample listing HPI Clear entry for electric vehicle demonstration.',
    ulezStatus: 'ULEZ Exempt',
    motExpiry: 'Oct 2026',
    v5cStatus: 'V5C Present',
    keysCount: 2,
    lotNumber: 'LOT 121',
    auctionGrade: 'Grade 1',
    location: 'Sample Site — Location 2',
    serviceHistory: 'Sample EV inspection history',
    description:
      'SAMPLE LISTING — NOT FOR SALE. Example Q4 e-tron entry showing Upcoming status and ULEZ Exempt electric vehicle fields.',
    pricingBasis: 'Guide Price',
    priceGbp: 29950,
    buyersPremiumRate: 5.0,
    onlineFeeGbp: 95,
    status: 'Upcoming',
    featured: false,
    published: true,
    isSample: true,
    coverUrl: '/sample-images/lot_audi_q4_etron.webp',
    coverThumbUrl: '/sample-images/lot_audi_q4_etron_thumb.webp',
    images: [
      {
        id: 'seed-q4-1',
        url: '/sample-images/lot_audi_q4_etron.webp',
        thumbUrl: '/sample-images/lot_audi_q4_etron_thumb.webp',
        storagePath: '',
        thumbStoragePath: '',
        caption: 'Front three-quarter view (sample image)',
        width: 1280,
        height: 720,
      },
    ],
    auctionSheet: null,
  },
  {
    id: 'veh-vw-golf-gti',
    vrm: 'MJ70 FHG',
    make: 'Volkswagen',
    model: 'Golf GTI',
    trim: '2.0 TSI 245 DSG (Mk8)',
    year: 2020,
    mileage: 44310,
    colour: 'Kings Red Metallic',
    fuelType: 'Petrol',
    transmission: '7-Speed DSG',
    engineSize: '2.0L TSI Turbo',
    hpiStatus: 'Cat S',
    hpiNote:
      'Sample Category S (Structural) disclosure example. Always inspect repair documentation and run independent checks on real stock.',
    ulezStatus: 'ULEZ Compliant',
    motExpiry: 'Jan 2027',
    v5cStatus: 'V5C Present',
    keysCount: 1,
    lotNumber: 'LOT 125',
    auctionGrade: 'Grade 3',
    location: 'Sample Site — Location 3',
    serviceHistory: 'Sample service invoices',
    description:
      'SAMPLE LISTING — NOT FOR SALE. Example Golf GTI demonstrating Category S warning styling and Under Offer status.',
    pricingBasis: 'Near Reserve',
    priceGbp: 15850,
    buyersPremiumRate: 5.0,
    onlineFeeGbp: 95,
    status: 'Under Offer',
    featured: false,
    published: true,
    isSample: true,
    coverUrl: '/sample-images/lot_vw_golf_gti.webp',
    coverThumbUrl: '/sample-images/lot_vw_golf_gti_thumb.webp',
    images: [
      {
        id: 'seed-gti-1',
        url: '/sample-images/lot_vw_golf_gti.webp',
        thumbUrl: '/sample-images/lot_vw_golf_gti_thumb.webp',
        storagePath: '',
        thumbStoragePath: '',
        caption: 'Front three-quarter view (sample image)',
        width: 1280,
        height: 720,
      },
    ],
    auctionSheet: null,
  },
  {
    id: 'veh-volvo-xc60-recharge',
    vrm: 'LR22 KPV',
    make: 'Volvo',
    model: 'XC60 T6 Recharge',
    trim: '2.0 PHEV R-Design AWD Auto',
    year: 2022,
    mileage: 27400,
    colour: 'Silver Dawn Metallic',
    fuelType: 'Plug-in Hybrid',
    transmission: '8-Speed Geartronic',
    engineSize: '2.0L PHEV AWD',
    hpiStatus: 'HPI Clear',
    hpiNote: 'Sample sold result entry for demonstration only.',
    ulezStatus: 'ULEZ Compliant',
    motExpiry: 'May 2026',
    v5cStatus: 'V5C Present',
    keysCount: 2,
    lotNumber: 'LOT 089',
    auctionGrade: 'Grade 1',
    location: 'Sample Site — Location 1',
    serviceHistory: 'Sample main dealer history',
    description:
      'SAMPLE LISTING — NOT FOR SALE. Example completed sale showing how Sold Results appear in the archive.',
    pricingBasis: 'Hammer Sold',
    priceGbp: 34200,
    buyersPremiumRate: 4.5,
    onlineFeeGbp: 95,
    status: 'Sold',
    featured: false,
    published: true,
    isSample: true,
    coverUrl: '/sample-images/lot_volvo_xc60_recharge.webp',
    coverThumbUrl: '/sample-images/lot_volvo_xc60_recharge_thumb.webp',
    images: [
      {
        id: 'seed-xc60-1',
        url: '/sample-images/lot_volvo_xc60_recharge.webp',
        thumbUrl: '/sample-images/lot_volvo_xc60_recharge_thumb.webp',
        storagePath: '',
        thumbStoragePath: '',
        caption: 'Front three-quarter view (sample image)',
        width: 1280,
        height: 720,
      },
    ],
    auctionSheet: null,
  },
  {
    id: 'veh-range-rover-evoque',
    vrm: 'YK71 MHT',
    make: 'Range Rover',
    model: 'Evoque P300e',
    trim: '1.5 PHEV R-Dynamic SE AWD Auto',
    year: 2021,
    mileage: 33180,
    colour: 'Carpathian Grey Metallic',
    fuelType: 'Plug-in Hybrid',
    transmission: '8-Speed Automatic',
    engineSize: '1.5L PHEV AWD',
    hpiStatus: 'HPI Clear',
    hpiNote: 'Sample sold result entry for demonstration only.',
    ulezStatus: 'ULEZ Compliant',
    motExpiry: 'Oct 2026',
    v5cStatus: 'V5C Present',
    keysCount: 2,
    lotNumber: 'LOT 094',
    auctionGrade: 'Grade 2',
    location: 'Sample Site — Location 1',
    serviceHistory: 'Sample digital service record',
    description:
      'SAMPLE LISTING — NOT FOR SALE. Example sold Range Rover Evoque P300e demonstrating archive presentation.',
    pricingBasis: 'Hammer Sold',
    priceGbp: 25600,
    buyersPremiumRate: 5.0,
    onlineFeeGbp: 95,
    status: 'Sold',
    featured: false,
    published: true,
    isSample: true,
    coverUrl: '/sample-images/lot_range_rover_evoque.webp',
    coverThumbUrl: '/sample-images/lot_range_rover_evoque_thumb.webp',
    images: [
      {
        id: 'seed-evoque-1',
        url: '/sample-images/lot_range_rover_evoque.webp',
        thumbUrl: '/sample-images/lot_range_rover_evoque_thumb.webp',
        storagePath: '',
        thumbStoragePath: '',
        caption: 'Front three-quarter view (sample image)',
        width: 1280,
        height: 720,
      },
    ],
    auctionSheet: null,
  },
];

export const SEED_GUIDES: SeedGuideRecord[] = [
  {
    id: 'guide-uk-hpi-cat-n-cat-s',
    slug: 'understanding-uk-hpi-cat-n-and-cat-s-markers',
    title: 'Understanding HPI Clear, Cat N, and Cat S Markers at UK Motor Auctions',
    summary:
      'A plain-English guide to ABI insurance write-off categories, what checks to run before buying, and how Cat N and Cat S affect resale and insurance.',
    category: 'Provenance & HPI',
    bodyMarkdown: `## Why HPI Provenance Matters Before You Buy

Before committing to any used or auction vehicle in the UK, buyers should carry out an independent HPI and DVSA MOT history check. Understanding the difference between **HPI Clear**, **Category N**, and **Category S** markers helps you value each lot accurately.

### 1. HPI Clear
An HPI Clear marker confirms there is no recorded insurance total loss, no police theft marker, and no undisclosed outstanding finance at the time of sale.

### 2. Category N (Non-Structural Damage)
Category N applies to vehicles an insurer deemed uneconomical to repair where **no structural frame or chassis damage** occurred. Typical examples include bumper assemblies, headlamps, wing panels, or electrical modules.

- Always review the uploaded Auction Sheet and panel paint readings.
- Check whether OEM replacement parts were fitted and verify all ADAS sensors function properly.

### 3. Category S (Structural Damage)
Category S indicates structural damage (such as a crumple zone, sill, or rear quarter frame) that can be safely repaired to manufacturer tolerances.

- Request a four-wheel geometry printout and post-repair MOT certificate.
- Confirm with your motor insurer in advance, as some mainstream policies adjust valuation on Cat S vehicles.

> Never rely on kerbside estimates alone — inspect the high-resolution Auction Sheet on every lot page before submitting an enquiry or placing a bid.`,
    coverUrl: '/sample-images/lot_bmw_330e_touring.webp',
    coverStoragePath: '',
    readMinutes: 5,
    published: true,
  },
  {
    id: 'guide-buyers-premium-vat-v5c',
    slug: 'uk-auction-buyers-premium-vat-and-v5c-explained',
    title: 'Buyer’s Premium, UK VAT on Fees, and V5C Logbook Handover Explained',
    summary:
      'How to calculate your exact landed cost at a British motor auction, why VAT applies to fees only on margin-scheme cars, and what V62 means.',
    category: 'Fees & Paperwork',
    bodyMarkdown: `## Calculating Your True Landed Cost

When bidding or negotiating on an auction vehicle in the United Kingdom, the hammer or guide price is only the starting point. Your final invoice comprises:

- **Vehicle Hammer / Agreed Price** (most used retail cars are sold under the HMRC VAT Margin Scheme, meaning no additional 20% VAT on the car itself unless explicitly marked *+ VAT Commercial*).
- **Buyer’s Premium** (typically 4.5% to 6.0% depending on price band, subject to a £350 minimum).
- **Online Administration / Live Fee** (£95 standard).
- **20% UK VAT on Fees Only** (charged strictly on the Buyer’s Premium and Online Fee).

## V5C Present vs V5C Applied For (V62)

When a lot states **V5C Present**, the physical DVLA logbook is held in our auction office safe and the green New Keeper Slip (V5C/2) is handed over upon cleared BACS funds so you can tax the car immediately via [GOV.UK Vehicle Tax](https://www.gov.uk/vehicle-tax).

When a lot states **V5C Applied For (V62)**, the vendor has surrendered the fleet logbook and we supply the completed DVLA V62 form and bill of sale so you can register and tax the vehicle at a participating Post Office branch.

> Use the live **Total Payable Estimator** on every vehicle page to see your exact Buyer’s Premium and VAT breakdown before committing.`,
    coverUrl: '/sample-images/lot_defender_110.webp',
    coverStoragePath: '',
    readMinutes: 4,
    published: true,
  },
  {
    id: 'guide-ulez-mot-inspection-checklist',
    slug: 'london-ulez-compliance-and-pre-collection-inspection-checklist',
    title: 'London ULEZ Compliance, MOT History & Collection Day Checklist',
    summary:
      'Verify Euro 6 diesel and Euro 4 petrol ULEZ compliance across Greater London and follow our 6-point collection checklist at Enfield, Heathrow, and Dartford.',
    category: 'London Buyers',
    bodyMarkdown: `## Checking London ULEZ Compliance

Since the expansion of the **Ultra Low Emission Zone (ULEZ)** across all 32 London boroughs, verifying emissions compliance before purchase avoids the £12.50 daily TfL charge.

- **Petrol cars:** Generally Euro 4 or newer (registered from January 2006 onwards).
- **Diesel cars:** Generally Euro 6 or newer (registered from September 2015 onwards).
- **Pure Electric (EV):** Fully **ULEZ Exempt**.

## Six-Point Collection Day Checklist

1. Bring photo ID (UK Driving Licence or Passport) matching the invoice name.
2. Confirm temporary drive-away insurance or trade plates are active before leaving the compound.
3. Verify **keys count** and locking wheel nut key against the vehicle listing.
4. Inspect the **V5C/2 New Keeper Slip** and tax the vehicle online prior to driving on public roads.
5. Check fluid levels, tyre pressures, and warning lamps before joining the A10, M4, or M25.
6. Retain your stamped auction invoice and printed HPI/appraisal pack for your service folder.`,
    coverUrl: '/sample-images/lot_audi_q4_etron.webp',
    coverStoragePath: '',
    readMinutes: 4,
    published: true,
  },
];

export const SEED_SPONSORS: SeedSponsorRecord[] = [
  {
    id: 'sponsor-sample-partner',
    name: '[Sample Sponsor Name]',
    headline: '[Sample Partner Headline — Replace or Disable in Admin]',
    subtext:
      'This is a placeholder sponsor slot demonstrating fixed-height direct sponsorship placement. Edit or switch off in Dealer Admin.',
    ctaLabel: 'Learn More',
    targetUrl: '/contact',
    placement: 'guides_top',
    bannerUrl: '',
    bannerStoragePath: '',
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    active: true,
  },
];

export const SEED_AD_SLOTS: Omit<AdSlot, 'updatedAtMs'>[] = [
  {
    slotId: 'guides_top',
    label: 'Buyer Guides Header Banner',
    visibility: 'public',
    mode: 'direct',
    adsenseSlotId: '',
    reservedHeightPx: 112,
  },
  {
    slotId: 'catalogue_mid',
    label: 'Catalogue Mid-Feed Banner',
    visibility: 'public',
    mode: 'off',
    adsenseSlotId: '',
    reservedHeightPx: 104,
  },
];

export const SEED_SITE_SETTINGS: SiteSettingsInput = {
  companyName: '[Company Name]',
  tagline: 'UK Motor Auction Stock Catalogue',
  phone: '[UK Telephone]',
  email: '[Enquiries Email]',
  addressEnfield: '[Site 1 Address — Update in Admin]',
  addressHeathrow: '[Site 2 Address — Update in Admin]',
  addressDartford: '[Site 3 Address — Update in Admin]',
  openingHours: '[Opening Hours — e.g. Mon–Fri 09:00–17:30]',
  defaultBuyersPremiumNote:
    'Buyer’s Premium, online administration fee, and UK VAT on fees apply — confirm exact rates before purchase.',
  adsenseClientId: '',
  gaMeasurementId: '',
};
