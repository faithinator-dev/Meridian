import type { ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, ExternalLink, Loader2 } from 'lucide-react'
import { buildTxExplorerUrl } from '@/onchain-facts'
import { CHAIN_ID } from '@/lib/chain'
import { cleanAmountInput } from '@/lib/format'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`card rounded-3xl p-5 ${className}`}>{children}</section>
}

export function Row({ label, value, tone }: { label: string; value: ReactNode; tone?: 'danger' | 'success' }) {
  const color = tone === 'danger' ? 'var(--danger)' : tone === 'success' ? 'var(--success)' : 'var(--ink)'
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <span style={{ color: 'var(--muted)' }}>{label}</span>
      <span className="text-right font-medium tabular-nums" style={{ color }}>
        {value}
      </span>
    </div>
  )
}

export function AmountInput({
  value,
  onChange,
  suffix,
  decimals,
  hint,
  onMax,
  maxLabel,
  readOnly,
}: {
  readOnly?: boolean
  value: string
  onChange: (v: string) => void
  suffix: string
  decimals: number
  hint?: string
  onMax?: () => void
  maxLabel?: string
}) {
  return (
    <div className="inner rounded-2xl p-4">
      <div className="flex items-baseline gap-2">
        <input
          inputMode="decimal"
          aria-label={`Amount in ${suffix}`}
          value={value}
          readOnly={readOnly}
          onChange={(e) => {
            const next = cleanAmountInput(e.target.value, decimals)
            if (next !== null) onChange(next)
          }}
          placeholder="0.00"
          className="display w-full bg-transparent text-4xl font-bold tabular-nums outline-none placeholder:text-slate-300"
          style={{ color: 'var(--ink)' }}
        />
        <span className="text-sm font-semibold" style={{ color: 'var(--subtle)' }}>
          {suffix}
        </span>
      </div>
      {(hint || onMax) && (
        <div className="mt-2 flex items-center justify-between text-xs">
          <span style={{ color: 'var(--subtle)' }}>{hint}</span>
          {onMax && (
            <button type="button" onClick={onMax} className="min-h-[44px] font-semibold" style={{ color: 'var(--accent-hover)' }}>
              {maxLabel ?? 'Max'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function Notice({ tone, children }: { tone: 'warn' | 'danger' | 'info' | 'success'; children: ReactNode }) {
  const color = tone === 'danger' ? 'var(--danger)' : tone === 'warn' ? 'var(--warn)' : tone === 'success' ? 'var(--success)' : 'var(--ink-2)'
  return (
    <div
      className="flex items-start gap-2 rounded-2xl px-3.5 py-3 text-xs leading-relaxed"
      style={{ background: 'var(--surface-muted)', color }}
      role={tone === 'danger' ? 'alert' : undefined}
    >
      {tone === 'success' ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" />}
      <div className="text-pretty">{children}</div>
    </div>
  )
}

export function TxStatus({
  hash,
  isConfirming,
  isSuccess,
  reverted,
  successText,
}: {
  hash?: `0x${string}`
  isConfirming: boolean
  isSuccess: boolean
  reverted: boolean
  successText: string
}) {
  if (!hash) return null
  const url = buildTxExplorerUrl(CHAIN_ID, hash)
  return (
    <div className="inner rounded-2xl p-4 text-sm" aria-live="polite">
      {isConfirming && (
        <div className="flex items-center gap-2" style={{ color: 'var(--ink-2)' }}>
          <Loader2 className="size-4 animate-spin" /> Waiting for confirmation...
        </div>
      )}
      {isSuccess && (
        <div className="font-semibold" style={{ color: 'var(--success)' }}>
          {successText}
        </div>
      )}
      {reverted && (
        <div className="font-semibold" style={{ color: 'var(--danger)' }}>
          The transaction failed onchain.
        </div>
      )}
      <a href={url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs" style={{ color: 'var(--accent-hover)' }}>
        View on explorer <ExternalLink className="size-3" />
      </a>
    </div>
  )
}

export function Spinner() {
  return <Loader2 className="size-4 animate-spin" />
}
