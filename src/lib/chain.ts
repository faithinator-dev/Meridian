import { arcTestnet } from 'viem/chains'
import { getUsdc, requireChain } from '@/onchain-facts'
import { usdcDecimalsFor } from '@/onchain-money'

export const CHAIN_ID = arcTestnet.id
export const CHAIN_NAME = requireChain(CHAIN_ID).name

const usdcFact = getUsdc(CHAIN_ID)
if (!usdcFact) throw new Error(`USDC is not registered for chain ${CHAIN_ID}`)

export const USDC_ADDRESS = usdcFact.address as `0x${string}`
export const USDC_DECIMALS_ONCHAIN = usdcDecimalsFor(CHAIN_ID)

export function shortAddr(addr: string): string {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

/** Turns wallet and RPC errors into short, actionable copy. Returns null for a user cancel. */
export function parseOnchainError(error: unknown): string | null {
  const e = error as { message?: string; code?: number; shortMessage?: string } | undefined
  const message = (e?.shortMessage ?? e?.message ?? '').toLowerCase()
  if (message.includes('user rejected') || message.includes('user denied') || e?.code === 4001) return null
  if (message.includes('insufficient funds') || message.includes('exceeds balance')) {
    return 'Insufficient balance for this transfer plus network fee.'
  }
  if (message.includes('reverted')) return 'The transfer was rejected by the network. Check the amount and recipient.'
  if (message.includes('network') || message.includes('timeout')) return 'Network issue. Check your connection and retry.'
  return 'Something went wrong. Please try again.'
}
