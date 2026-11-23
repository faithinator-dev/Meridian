import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAccount } from 'wagmi'
import { Amount } from '@/onchain-money'
import { TIERS, type Tier, type TierId } from '@/lib/policy'
import { KEYS, useLocalState, type SentReceipt } from '@/lib/storage'
import { USDC_DECIMALS_ONCHAIN } from '@/lib/chain'

const DAY_MS = 24 * 60 * 60 * 1000

export interface PolicyCheck {
  ok: boolean
  reason?: string
}

/** Simulated KYC tier plus the receipts of sends made from this browser. */
export function usePolicy() {
  const { address } = useAccount()
  const key = address ? KEYS.tier(address) : 'meridian:tier:anon'
  const [tierId, setTierId] = useLocalState<TierId>(key, 1)
  const [receipts, setReceipts] = useLocalState<SentReceipt[]>(KEYS.receipts, [])
  const tier: Tier = TIERS[tierId]
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  const mine = useMemo(
    () => receipts.filter((r) => address && r.from.toLowerCase() === address.toLowerCase()),
    [receipts, address],
  )

  const spentToday = useMemo(() => {
    const cutoff = now - DAY_MS
    return mine.filter((r) => r.at >= cutoff).reduce((sum, r) => sum + BigInt(r.raw), 0n)
  }, [mine, now])

  const addReceipt = useCallback(
    (receipt: SentReceipt) =>
      setReceipts((prev) => (prev.some((r) => r.hash === receipt.hash) ? prev : [receipt, ...prev].slice(0, 200))),
    [setReceipts],
  )

  const checkSend = useCallback(
    (amount: Amount): PolicyCheck => {
      const unit = 10n ** BigInt(USDC_DECIMALS_ONCHAIN)
      const perTx = BigInt(tier.perTxUsdc) * unit
      const daily = BigInt(tier.dailyUsdc) * unit
      if (amount.raw > perTx) return { ok: false, reason: `${tier.name} allows up to ${tier.perTxUsdc} USDC per transfer.` }
      if (spentToday + amount.raw > daily) {
        return { ok: false, reason: `This would pass your ${tier.name} daily limit of ${tier.dailyUsdc} USDC.` }
      }
      return { ok: true }
    },
    [tier, spentToday],
  )

  const knownRecipients = useMemo(() => new Set(mine.map((r) => r.to.toLowerCase())), [mine])

  return { tier, tierId, setTierId, spentToday, checkSend, addReceipt, receipts: mine, knownRecipients }
}
