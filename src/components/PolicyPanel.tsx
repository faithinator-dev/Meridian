import { Card } from './ui'
import { TIERS, type TierId } from '@/lib/policy'
import { Amount } from '@/onchain-money'
import { USDC_DECIMALS_ONCHAIN } from '@/lib/chain'
import { fmtUsdc } from '@/lib/format'
import type { Tier } from '@/lib/policy'

export function PolicyPanel({
  tier,
  tierId,
  setTierId,
  spentToday,
}: {
  tier: Tier
  tierId: TierId
  setTierId: (t: TierId) => void
  spentToday: bigint
}) {
  const spent = Amount.fromRaw(spentToday, USDC_DECIMALS_ONCHAIN)
  const dailyRaw = BigInt(tier.dailyUsdc) * 10n ** BigInt(USDC_DECIMALS_ONCHAIN)
  const pct = dailyRaw > 0n ? Math.min(100, Number((spentToday * 100n) / dailyRaw)) : 0

  return (
    <Card>
      <div className="mb-1 flex items-center justify-between">
        <h2 className="display text-base font-semibold">Verification tier</h2>
        <span className="label">Policy demo</span>
      </div>
      <p className="mb-4 text-xs text-pretty" style={{ color: 'var(--muted)' }}>
        Limits rise with verification. In a live product the tier is set by a KYC provider, not by you. Switch tiers here to see how limits change what you can send.
      </p>

      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Verification tier">
        {([1, 2, 3] as TierId[]).map((id) => (
          <button
            key={id}
            role="radio"
            aria-checked={tierId === id}
            onClick={() => setTierId(id)}
            className="min-h-[44px] rounded-xl border text-sm font-semibold transition-colors"
            style={{
              background: tierId === id ? 'var(--accent)' : 'var(--surface-strong)',
              color: tierId === id ? '#fff' : 'var(--ink)',
              borderColor: tierId === id ? 'var(--accent)' : 'var(--border)',
            }}
          >
            {TIERS[id].name}
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs" style={{ color: 'var(--muted)' }}>
        {tier.verification}
      </p>

      <div className="mt-3 space-y-1 text-sm">
        <div className="flex justify-between">
          <span style={{ color: 'var(--muted)' }}>Per transfer</span>
          <span className="font-medium tabular-nums">{tier.perTxUsdc.toLocaleString()} USDC</span>
        </div>
        <div className="flex justify-between">
          <span style={{ color: 'var(--muted)' }}>Per 24 hours</span>
          <span className="font-medium tabular-nums">{tier.dailyUsdc.toLocaleString()} USDC</span>
        </div>
        <div className="flex justify-between">
          <span style={{ color: 'var(--muted)' }}>Cash out to fiat</span>
          <span className="font-medium">{tier.canCashOut ? 'Allowed' : 'Locked'}</span>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1 flex justify-between text-xs" style={{ color: 'var(--muted)' }}>
          <span>Sent in last 24 hours (this browser)</span>
          <span className="tabular-nums">
            {fmtUsdc(spent)} / {tier.dailyUsdc.toLocaleString()}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full" style={{ background: 'var(--surface-muted)' }}>
          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 90 ? 'var(--danger)' : 'var(--accent)' }} />
        </div>
      </div>
    </Card>
  )
}
