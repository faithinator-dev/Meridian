import { isAddress } from 'viem'
import { Store } from 'lucide-react'
import { Card, Notice } from './ui'
import { SendPanel } from './SendPanel'
import type { usePolicy } from '@/hooks/usePolicy'
import { parseAmount } from '@/onchain-money'
import { buildAddressExplorerUrl } from '@/onchain-facts'
import { CHAIN_ID, shortAddr } from '@/lib/chain'

type Policy = ReturnType<typeof usePolicy>

/** Customer-facing checkout opened from a merchant payment link. */
export function PayPage({ policy }: { policy: Policy }) {
  const q = new URLSearchParams(window.location.search)
  const to = q.get('to') ?? ''
  const amt = q.get('amt') ?? ''
  const memo = (q.get('memo') ?? '').slice(0, 60)
  const biz = (q.get('biz') ?? '').slice(0, 40)

  let amountOk = false
  try {
    amountOk = parseAmount(CHAIN_ID, amt).isPositive()
  } catch {
    amountOk = false
  }
  const valid = isAddress(to) && amountOk

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-2xl" style={{ background: 'var(--surface-muted)' }}>
            <Store className="size-5" style={{ color: 'var(--ink-2)' }} />
          </div>
          <div className="min-w-0">
            <div className="label">Pay merchant</div>
            <div className="display truncate text-lg font-semibold">{biz || (isAddress(to) ? shortAddr(to) : 'Unknown merchant')}</div>
          </div>
        </div>
        {valid && (
          <>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="display text-5xl font-bold tabular-nums">{amt}</span>
              <span className="text-lg" style={{ color: 'var(--subtle)' }}>
                USDC
              </span>
            </div>
            {memo && (
              <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
                {memo}
              </p>
            )}
            <a
              href={buildAddressExplorerUrl(CHAIN_ID, to)}
              target="_blank"
              rel="noopener noreferrer"
              className="mono mt-3 inline-block break-all text-[11px]"
              style={{ color: 'var(--accent-hover)' }}
            >
              Verify merchant address: {to}
            </a>
          </>
        )}
      </Card>

      {!valid ? (
        <Notice tone="danger">This payment link is incomplete or invalid. Ask the merchant for a new link.</Notice>
      ) : (
        <SendPanel
          policy={policy}
          initialTo={to}
          initialAmount={amt}
          initialMemo={memo}
          title="Review and pay"
          cta={`Pay ${amt} USDC`}
          lockRecipient
          lockAmount
        />
      )}

      <a href="/" className="block text-center text-sm font-medium" style={{ color: 'var(--accent-hover)' }}>
        Open Meridian wallet
      </a>
    </div>
  )
}
