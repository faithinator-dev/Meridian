import { useEffect, useMemo, useState } from 'react'
import { ArrowDownUp, Lock } from 'lucide-react'
import { Card, AmountInput, Notice, Row } from './ui'
import { FEE_MODEL, FIAT_CURRENCIES, type FiatCode, type Tier } from '@/lib/policy'
import { formatFiat, parseFiat, quoteBuy, quoteSell, type Direction, type Quote } from '@/lib/quote'
import { Amount, parseAmount } from '@/onchain-money'
import { CHAIN_ID, USDC_DECIMALS_ONCHAIN } from '@/lib/chain'
import { cleanAmountInput, fmtUsdc } from '@/lib/format'

interface LockedQuote {
  quote: Quote
  currency: FiatCode
  expiresAt: number
}

export function ConvertPanel({ tier }: { tier: Tier }) {
  const [direction, setDirection] = useState<Direction>('buy')
  const [currency, setCurrency] = useState<FiatCode>('NGN')
  const [amountText, setAmountText] = useState('')
  const [rate, setRate] = useState('')
  const [locked, setLocked] = useState<LockedQuote>()
  const [accepted, setAccepted] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!locked) return
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [locked])

  const live = useMemo(() => {
    if (!amountText || !rate) return { quote: undefined as Quote | undefined, error: undefined as string | undefined }
    try {
      if (parseUnitsSafe(rate) <= 0n) return { quote: undefined, error: 'Rate must be greater than zero.' }
      if (direction === 'buy') {
        const gross = parseFiat(amountText)
        if (gross <= 0n) return { quote: undefined, error: undefined }
        return { quote: quoteBuy(gross, rate, USDC_DECIMALS_ONCHAIN), error: undefined }
      }
      const usdc = parseAmount(CHAIN_ID, amountText)
      if (!usdc.isPositive()) return { quote: undefined, error: undefined }
      return { quote: quoteSell(usdc, rate), error: undefined }
    } catch {
      return { quote: undefined, error: 'Check the amount and rate. Use plain numbers, up to 2 decimals for fiat and 6 for rate.' }
    }
  }, [amountText, rate, direction])

  const quote = locked ? locked.quote : live.quote
  const secondsLeft = locked ? Math.max(0, Math.ceil((locked.expiresAt - now) / 1000)) : 0
  const expired = Boolean(locked) && secondsLeft === 0

  const limitIssue = (() => {
    if (!quote) return undefined
    if (quote.direction === 'sell' && !tier.canCashOut) return `${tier.name} cannot cash out to fiat. Raise your tier on the Wallet tab.`
    const cap = BigInt(tier.perTxUsdc) * 10n ** BigInt(USDC_DECIMALS_ONCHAIN)
    if (quote.usdc.raw > cap) return `${tier.name} allows up to ${tier.perTxUsdc} USDC per conversion.`
    if (quote.direction === 'buy' && quote.usdc.isZero()) return 'Amount is too small to cover the fixed fee.'
    return undefined
  })()

  const flip = () => {
    setDirection((d) => (d === 'buy' ? 'sell' : 'buy'))
    setAmountText('')
    setLocked(undefined)
    setAccepted(false)
  }

  const lock = () => {
    if (!live.quote || limitIssue) return
    setLocked({ quote: live.quote, currency, expiresAt: Date.now() + FEE_MODEL.quoteLifetimeSeconds * 1000 })
    setNow(Date.now())
    setAccepted(false)
  }

  const unlock = () => {
    setLocked(undefined)
    setAccepted(false)
  }

  const isBuy = direction === 'buy'

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="display text-lg font-semibold">Convert</h2>
            <p className="mt-0.5 text-xs text-pretty" style={{ color: 'var(--muted)' }}>
              Quote simulator for the fiat on and off ramp. It shows how rate, spread, fees and limits combine. No fiat or USDC moves.
            </p>
          </div>
          <span className="label shrink-0 pt-1">Simulation</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label" htmlFor="ccy">
              Currency
            </label>
            <select
              id="ccy"
              className="field mt-1"
              value={currency}
              disabled={Boolean(locked)}
              onChange={(e) => setCurrency(e.target.value as FiatCode)}
            >
              {FIAT_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="rate">
              Reference rate
            </label>
            <input
              id="rate"
              className="field mt-1 tabular-nums"
              inputMode="decimal"
              placeholder={`${currency} per 1 USDC`}
              value={rate}
              disabled={Boolean(locked)}
              onChange={(e) => {
                const next = cleanAmountInput(e.target.value, 6)
                if (next !== null) setRate(next)
              }}
            />
          </div>
        </div>
        <p className="-mt-2 text-[11px]" style={{ color: 'var(--subtle)' }}>
          Enter the mid-market rate from your own source. This prototype has no live FX feed, so it never invents a price.
        </p>

        <div className="relative space-y-2">
          <div className="inner rounded-2xl p-1">
            <AmountInput
              value={amountText}
              onChange={(v) => {
                setAmountText(v)
                setLocked(undefined)
                setAccepted(false)
              }}
              suffix={isBuy ? currency : 'USDC'}
              decimals={isBuy ? 2 : USDC_DECIMALS_ONCHAIN}
              readOnly={Boolean(locked)}
              hint={isBuy ? 'You pay' : 'You sell'}
            />
          </div>
          <button
            onClick={flip}
            aria-label="Swap direction"
            className="btn-ghost mx-auto flex !min-h-[44px] w-11 items-center justify-center !rounded-full !px-0"
          >
            <ArrowDownUp className="size-4" />
          </button>
          <div className="inner rounded-2xl p-4">
            <div className="label mb-1">{isBuy ? 'You receive (USDC)' : `You receive (${currency})`}</div>
            <div className="display text-3xl font-bold tabular-nums">
              {quote ? (isBuy ? fmtUsdc(quote.usdc) : formatFiat(quote.fiatNetMinor)) : '0.00'}
              <span className="ml-1.5 text-base font-medium" style={{ color: 'var(--subtle)' }}>
                {isBuy ? 'USDC' : currency}
              </span>
            </div>
          </div>
        </div>

        {live.error && <Notice tone="danger">{live.error}</Notice>}
        {limitIssue && <Notice tone="warn">{limitIssue}</Notice>}

        {quote && (
          <div className="inner rounded-2xl px-4 py-2">
            <Row label="Mid-market rate" value={`${quote.midRate} ${currency}`} />
            <Row label={`Your rate (after ${(FEE_MODEL.spreadBps / 100).toFixed(2)}% spread)`} value={`${trimRate(quote.effectiveRate)} ${currency}`} />
            <Row
              label={`Fee (${(FEE_MODEL.feeBps / 100).toFixed(2)}% + ${formatFiat(BigInt(FEE_MODEL.fixedFeeMinor))})`}
              value={`${formatFiat(quote.feeMinor)} ${currency}`}
            />
            <Row label="Spread cost" value={`${formatFiat(quote.spreadCostMinor)} ${currency}`} />
            <Row label="Total cost" value={`${(quote.totalCostBps / 100).toFixed(2)}%`} tone={quote.totalCostBps > 300 ? 'danger' : undefined} />
            {isBuy ? (
              <Row label="Fiat sent" value={`${formatFiat(quote.fiatGrossMinor)} ${currency}`} />
            ) : (
              <Row label="USDC sold" value={`${fmtUsdc(quote.usdc)} USDC`} />
            )}
          </div>
        )}

        {!locked ? (
          <button className="btn-primary flex items-center justify-center gap-2" disabled={!live.quote || Boolean(limitIssue)} onClick={lock}>
            <Lock className="size-4" /> Lock quote for {FEE_MODEL.quoteLifetimeSeconds}s
          </button>
        ) : accepted ? (
          <div className="space-y-3">
            <Notice tone="success">
              Simulated order accepted. In production this is where the ledger reserves funds, the provider executes, and the payout or USDC credit is tracked to completion.
            </Notice>
            <button className="btn-ghost w-full" onClick={unlock}>
              Start a new quote
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs" style={{ color: expired ? 'var(--danger)' : 'var(--muted)' }}>
              <span>{expired ? 'Quote expired. Rates move, so request a fresh one.' : 'Quote locked'}</span>
              {!expired && <span className="tabular-nums font-semibold">{secondsLeft}s left</span>}
            </div>
            <button className="btn-primary" disabled={expired} onClick={() => setAccepted(true)}>
              Accept quote (simulation)
            </button>
            <button className="btn-ghost w-full" onClick={unlock}>
              {expired ? 'Get a new quote' : 'Cancel'}
            </button>
          </div>
        )}
      </Card>

      <Card>
        <h3 className="display mb-2 text-base font-semibold">What happens in production</h3>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-pretty" style={{ color: 'var(--ink-2)' }}>
          <li>Quote is locked for a short window against two rate sources.</li>
          <li>Tier limits, sanctions and fraud checks run before any money moves.</li>
          <li>A licensed partner moves fiat while custody moves USDC, and the ledger posts balanced entries.</li>
          <li>Daily reconciliation matches ledger, bank and onchain balances.</li>
        </ol>
      </Card>
    </div>
  )
}

function parseUnitsSafe(value: string): bigint {
  return Amount.parse(value, 6).raw
}

function trimRate(rate: string): string {
  const [int, frac = ''] = rate.split('.')
  return frac ? `${int}.${frac.slice(0, 4)}` : int
}
