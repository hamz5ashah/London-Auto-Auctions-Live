export const UK_VAT_RATE = 0.2;

export function formatGBP(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatMileage(miles: number): string {
  return `${new Intl.NumberFormat('en-GB').format(miles)} miles`;
}

export interface VehicleFeeEstimate {
  vehiclePrice: number;
  buyersPremium: number;
  buyersPremiumRate: number;
  onlineFee: number;
  vatOnFees: number;
  totalPayable: number;
}

export function calculateVehicleFeeEstimate(
  vehiclePriceGbp: number,
  buyersPremiumRatePercent: number,
  onlineFeeGbp: number
): VehicleFeeEstimate {
  const vehiclePrice = Math.max(0, Math.round(vehiclePriceGbp));
  const rate = Math.max(0, Math.min(25, buyersPremiumRatePercent));
  const rawPremium = Math.round(vehiclePrice * (rate / 100));
  const buyersPremium = vehiclePrice > 0 ? Math.max(350, rawPremium) : 0;
  const onlineFee = Math.max(0, Math.round(onlineFeeGbp));
  const vatOnFees = Math.round((buyersPremium + onlineFee) * UK_VAT_RATE);
  const totalPayable = vehiclePrice + buyersPremium + onlineFee + vatOnFees;

  return {
    vehiclePrice,
    buyersPremium,
    buyersPremiumRate: rate,
    onlineFee,
    vatOnFees,
    totalPayable,
  };
}
