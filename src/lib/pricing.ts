import { SiteSettings } from "@/types/database";

export type OrderServiceType = "feed" | "instastory";

export interface PricingCalculation {
  unitPrice: number;
  tierLabel: string;
  subtotal: number;
  addonPrice: number;
  total: number;
}

export function getFeedSlideRate(
  slideCount: number,
  settings: SiteSettings
): { unitPrice: number; tierLabel: string } {
  if (slideCount >= 16) {
    return {
      unitPrice: settings.price_tier_16_20 || 12000,
      tierLabel:
        slideCount > 20
          ? "Tier 16–20+ Slide (Custom Hemat)"
          : "Tier 16–20 Slide (Paling Hemat)",
    };
  }
  if (slideCount >= 11) {
    return {
      unitPrice: settings.price_tier_11_15 || 13000,
      tierLabel: "Tier 11–15 Slide",
    };
  }
  if (slideCount >= 6) {
    return {
      unitPrice: settings.price_tier_6_10 || 14000,
      tierLabel: "Tier 6–10 Slide (Paling Laris)",
    };
  }
  return {
    unitPrice: settings.price_tier_1_5 || 15000,
    tierLabel: "Tier 1–5 Slide",
  };
}

export function calculateOrderPrice(
  serviceType: OrderServiceType,
  quantity: number,
  includeAddonFootage: boolean,
  settings: SiteSettings
): PricingCalculation {
  const safeQty = Math.max(1, quantity);
  const addonPrice = includeAddonFootage
    ? settings.price_addon_footage || 15000
    : 0;

  if (serviceType === "instastory") {
    const unitPrice = settings.price_instastory || 15000;
    const subtotal = safeQty * unitPrice;
    return {
      unitPrice,
      tierLabel: "Instastory Kekinian",
      subtotal,
      addonPrice,
      total: subtotal + addonPrice,
    };
  }

  const { unitPrice, tierLabel } = getFeedSlideRate(safeQty, settings);
  const subtotal = safeQty * unitPrice;
  return {
    unitPrice,
    tierLabel,
    subtotal,
    addonPrice,
    total: subtotal + addonPrice,
  };
}
