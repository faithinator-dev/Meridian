/**
 * Compliance policy for the prototype. Tiers mirror the blueprint in docs/.
 * Limits are configuration, not logic: change numbers here, never in components.
 * All amounts are whole USDC (the app converts with @/onchain-money before use).
 */

export type TierId = 1 | 2 | 3

export interface Tier {
  id: TierId
  name: string
  verification: string
  perTxUsdc: number
  dailyUsdc: number
  canCashOut: boolean
}

export const TIERS: Record<TierId, Tier> = {
  1: {
    id: 1,
    name: 'Tier 1',
    verification: 'Phone and email verified',
    perTxUsdc: 25,
    dailyUsdc: 50,
    canCashOut: false,
  },
  2: {
    id: 2,
    name: 'Tier 2',
    verification: 'Government ID, selfie, address',
    perTxUsdc: 250,
    dailyUsdc: 1000,
    canCashOut: true,
  },
  3: {
    id: 3,
    name: 'Tier 3',
    verification: 'Enhanced due diligence',
    perTxUsdc: 2500,
    dailyUsdc: 10000,
    canCashOut: true,
  },
}

/** Conversion fee model used by the quote simulator. Illustrative, not a price list. */
export const FEE_MODEL = {
  spreadBps: 75,
  feeBps: 50,
  fixedFeeMinor: 50,
  quoteLifetimeSeconds: 30,
} as const

export const FIAT_CURRENCIES = [
  { code: 'NGN', name: 'Nigerian naira' },
  { code: 'GHS', name: 'Ghanaian cedi' },
  { code: 'KES', name: 'Kenyan shilling' },
  { code: 'ZAR', name: 'South African rand' },
  { code: 'USD', name: 'US dollar' },
  { code: 'EUR', name: 'Euro' },
] as const

export type FiatCode = (typeof FIAT_CURRENCIES)[number]['code']
