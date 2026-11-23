import { Amount, parseUnitsExact, formatUnitsExact } from '@/onchain-money'
import { FEE_MODEL } from './policy'

/**
 * Quote math for the conversion simulator. Everything is bigint.
 * Fiat is carried in minor units (2 decimals). The reference rate is fiat per 1 USDC,
 * scaled by 1e6. USDC is the 6-decimal ERC-20 view, passed in as an Amount.
 */

const RATE_SCALE = 1_000_000n
const BPS = 10_000n
const FIAT_DECIMALS = 2

export type Direction = 'buy' | 'sell'

export interface Quote {
  direction: Direction
  /** Reference (mid) rate, fiat per 1 USDC, as the user typed it. */
  midRate: string
  /** Rate after spread, fiat per 1 USDC. */
  effectiveRate: string
  fiatGrossMinor: bigint
  feeMinor: bigint
  spreadCostMinor: bigint
  fiatNetMinor: bigint
  usdc: Amount
  /** Total cost versus mid-market, in basis points of the gross amount. */
  totalCostBps: number
}

export function parseFiat(value: string): bigint {
  return parseUnitsExact(value, FIAT_DECIMALS)
}

export function formatFiat(minor: bigint): string {
  const whole = formatUnitsExact(minor, FIAT_DECIMALS)
  const [int, frac = ''] = whole.split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${grouped}.${frac.padEnd(FIAT_DECIMALS, '0')}`
}

function feeFor(grossMinor: bigint): bigint {
  return (grossMinor * BigInt(FEE_MODEL.feeBps)) / BPS + BigInt(FEE_MODEL.fixedFeeMinor)
}

/** Fiat in, USDC out. Spread makes the user pay more fiat per USDC. */
export function quoteBuy(fiatGrossMinor: bigint, midRate: string, usdcDecimals: number): Quote {
  const midScaled = parseUnitsExact(midRate, 6)
  if (midScaled <= 0n) throw new Error('Rate must be greater than zero')
  const effScaled = (midScaled * (BPS + BigInt(FEE_MODEL.spreadBps))) / BPS
  const fee = feeFor(fiatGrossMinor)
  const net = fiatGrossMinor > fee ? fiatGrossMinor - fee : 0n
  // usdc raw = (net / 100) / (eff / 1e6) * 10^usdcDecimals
  const raw = (net * 10n ** BigInt(usdcDecimals) * RATE_SCALE) / (effScaled * 10n ** BigInt(FIAT_DECIMALS))
  const usdc = Amount.fromRaw(raw, usdcDecimals)
  // value of the delivered USDC at mid, in fiat minor, to measure spread cost
  const valueAtMid = (raw * midScaled * 10n ** BigInt(FIAT_DECIMALS)) / (RATE_SCALE * 10n ** BigInt(usdcDecimals))
  const spreadCost = net > valueAtMid ? net - valueAtMid : 0n
  const totalCost = fee + spreadCost
  return {
    direction: 'buy',
    midRate,
    effectiveRate: formatUnitsExact(effScaled, 6),
    fiatGrossMinor,
    feeMinor: fee,
    spreadCostMinor: spreadCost,
    fiatNetMinor: net,
    usdc,
    totalCostBps: fiatGrossMinor > 0n ? Number((totalCost * BPS) / fiatGrossMinor) : 0,
  }
}

/** USDC in, fiat out. Spread makes the user receive less fiat per USDC. */
export function quoteSell(usdc: Amount, midRate: string): Quote {
  const midScaled = parseUnitsExact(midRate, 6)
  if (midScaled <= 0n) throw new Error('Rate must be greater than zero')
  const effScaled = (midScaled * (BPS - BigInt(FEE_MODEL.spreadBps))) / BPS
  const unit = 10n ** BigInt(usdc.decimals)
  const fiatAtMid = (usdc.raw * midScaled * 100n) / (RATE_SCALE * unit)
  const gross = (usdc.raw * effScaled * 100n) / (RATE_SCALE * unit)
  const fee = feeFor(gross)
  const net = gross > fee ? gross - fee : 0n
  const spreadCost = fiatAtMid > gross ? fiatAtMid - gross : 0n
  const totalCost = fee + spreadCost
  return {
    direction: 'sell',
    midRate,
    effectiveRate: formatUnitsExact(effScaled, 6),
    fiatGrossMinor: gross,
    feeMinor: fee,
    spreadCostMinor: spreadCost,
    fiatNetMinor: net,
    usdc,
    totalCostBps: fiatAtMid > 0n ? Number((totalCost * BPS) / fiatAtMid) : 0,
  }
}
