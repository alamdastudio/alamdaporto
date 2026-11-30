import { MemberTierId } from "@/types/database";

export interface MemberTierInfo {
  id: MemberTierId;
  name: string;
  emoji: string;
  minPoints: number;
  nextTierPoints: number | null;
  nextTierName: string | null;
  bonusMultiplier: number; // 1.0 = normal, 1.2 = +20%
  perkLabel: string;
  gradientClass: string;
}

export const WELCOME_BONUS_POINTS = 20;
export const PORTFOLIO_UPLOAD_BONUS_POINTS = 15;

export const MEMBER_TIERS: MemberTierInfo[] = [
  {
    id: "explorer",
    name: "Explorer Member",
    emoji: "🧭",
    minPoints: 0,
    nextTierPoints: 50,
    nextTierName: "Summit Club",
    bonusMultiplier: 1,
    perkLabel: "1 Poin per Rp 10.000 transaksi + Bonus +5 Poin Add-On/Fast Track",
    gradientClass: "from-[#1C1C1C] via-[#232326] to-[#161618]",
  },
  {
    id: "summit",
    name: "Summit Club",
    emoji: "🏔️",
    minPoints: 50,
    nextTierPoints: 150,
    nextTierName: "Peak VIP",
    bonusMultiplier: 1.1,
    perkLabel: "Bonus +10% poin setiap order & prioritas konsultasi konsep",
    gradientClass: "from-[#1E1E21] via-[#26262A] to-[#161618]",
  },
  {
    id: "peak_vip",
    name: "Peak VIP",
    emoji: "👑",
    minPoints: 150,
    nextTierPoints: null,
    nextTierName: null,
    bonusMultiplier: 1.2,
    perkLabel: "Bonus +20% poin setiap order + akses prioritas promo desain",
    gradientClass: "from-[#202024] via-[#2A2A2E] to-[#151517]",
  },
];

export function getMemberTier(lifetimePoints: number): MemberTierInfo {
  if (lifetimePoints >= 150) return MEMBER_TIERS[2];
  if (lifetimePoints >= 50) return MEMBER_TIERS[1];
  return MEMBER_TIERS[0];
}

/**
 * Calculates loyalty points earned for an order:
 * - Base: 1 point per Rp 10.000 (rounded up, min 5 pts)
 * - Extra: +5 bonus pts if Add-On or Fast Track is selected
 * - Multiplied by member tier bonus (1.0x / 1.1x / 1.2x)
 */
export function calculateOrderPoints(
  estimatedTotal: number,
  includeAddon: boolean,
  useFastTrack: boolean,
  lifetimePoints = 0
): number {
  const base = Math.max(5, Math.ceil(estimatedTotal / 10000));
  const extras = (includeAddon ? 5 : 0) + (useFastTrack ? 5 : 0);
  const tier = getMemberTier(lifetimePoints);
  return Math.round((base + extras) * tier.bonusMultiplier);
}

export function generateMemberCode(): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `DAO-${rand}`;
}

export function generateVoucherCode(rewardId: string): string {
  const prefix = rewardId
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 6);
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `VCR-${prefix}-${rand}`;
}
