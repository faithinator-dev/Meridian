import { useEffect, useState } from 'react'
import { useAccount } from 'wagmi'
import { Check, Copy, ExternalLink, Link2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, AmountInput, Notice } from './ui'
import { useActivity } from '@/hooks/useActivity'
import { Amount, parseAmount } from '@/onchain-money'
import { buildTxExplorerUrl } from '@/onchain-facts'
import { CHAIN_ID, shortAddr, USDC_DECIMALS_ONCHAIN } from '@/lib/chain'
import { fmtUsdc, timeAgo } from '@/lib/format'
import { getShareBase } from '@/lib/share'
import { KEYS, useLocalState } from '@/lib/storage'

interface PayLink {
  id: string
  amount: string
  memo: string
  biz: string
  at: number
}

function makeId(): string {
  const bytes = new Uint8Array(4)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function MerchantPanel() {
  const { address, isConnected } = useAccount()
  const [links, setLinks] = useLocalState<PayLink[]>(address ? KEYS.links(address) : 'meridian:links:anon', [])
  const [biz, setBiz] = useLocalState<string>('meridian:biz', '')
  const [amountText, setAmountText] = useState('')
  const [memo, setMemo] = useState('')
  const [base, setBase] = useState<string>()
  const [copied, setCopied] = useState<string>()
  const activity = useActivity()

  useEffect(() => {
    void getShareBase().then(setBase)
  }, [])

  let amountValid = false
  try {
    amountValid = amountText !== '' && parseAmount(CHAIN_ID, amountText).isPositive()
  } catch {
    amountValid = false
  }

  const linkUrl = (l: PayLink): string | undefined => {
    if (!base || !address) return undefined
    const q = new URLSearchParams({ to: address, amt: l.amount })
    if (l.memo) q.set('memo', l.memo)
    if (l.biz) q.set('biz', l.biz)
    q.set('ref', l.id)
    return `${base}/pay?${q.toString()}`
  }

  const create = () => {
    if (!amountValid) return
    setLinks((prev) => [{ id: makeId(), amount: amountText, memo: memo.trim(), biz: biz.trim(), at: Date.now() }, ...prev].slice(0, 20))
    setAmountText('')
    setMemo('')
  }

  const copy = async (l: PayLink) => {
    const url = linkUrl(l)
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopied(l.id)
      setTimeout(() => setCopied(undefined), 1800)
    } catch {
      toast.error('Could not copy. Select the link and copy it manually.')
    }
  }

  const incoming = activity.items.filter((i) => i.direction === 'in')

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div>
          <h2 className="display text-lg font-semibold">Merchant payment links</h2>
          <p className="mt-0.5 text-xs text-pretty" style={{ color: 'var(--muted)' }}>
            Customers pay in USDC straight to your connected wallet. No card network, no chargebacks, settlement in seconds.
          </p>
        </div>

        {!isConnected ? (
          <Notice tone="info">Connect the wallet that should receive payments.</Notice>
        ) : (
          <>
            <div className="inner rounded-2xl px-4 py-3 text-xs">
              <span style={{ color: 'var(--muted)' }}>Payouts go to </span>
              <span className="mono font-medium">{address ? shortAddr(address) : ''}</span>
            </div>
            <input
              className="field"
              placeholder="Business name (shown to customers)"
              maxLength={40}
              value={biz}
              onChange={(e) => setBiz(e.target.value)}
              aria-label="Business name"
            />
            <AmountInput value={amountText} onChange={setAmountText} suffix="USDC" decimals={USDC_DECIMALS_ONCHAIN} hint="Amount to charge" />
            <input
              className="field"
              placeholder="What is it for? (e.g. Order 1042)"
              maxLength={60}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              aria-label="Description"
            />
            <button className="btn-primary flex items-center justify-center gap-2" disabled={!amountValid} onClick={create}>
              <Link2 className="size-4" /> Create payment link
            </button>
          </>
        )}
      </Card>

      {links.length > 0 && (
        <Card>
          <h3 className="display mb-2 text-base font-semibold">Your links</h3>
          <ul className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {links.map((l) => {
              const url = linkUrl(l)
              return (
                <li key={l.id} className="py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold tabular-nums">{l.amount} USDC</div>
                      <div className="truncate text-xs" style={{ color: 'var(--muted)' }}>
                        {l.memo || 'No description'} · {timeAgo(l.at)}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <button className="btn-ghost flex items-center gap-1.5" disabled={!url} onClick={() => void copy(l)} aria-label="Copy payment link">
                        {copied === l.id ? <Check className="size-4" /> : <Copy className="size-4" />}
                        {copied === l.id ? 'Copied' : 'Copy'}
                      </button>
                      {url && (
                        <a className="btn-ghost flex items-center" href={url} target="_blank" rel="noopener noreferrer" aria-label="Open payment page">
                          <ExternalLink className="size-4" />
                        </a>
                      )}
                      <button
                        className="btn-ghost"
                        aria-label="Delete link"
                        onClick={() => setLinks((prev) => prev.filter((x) => x.id !== l.id))}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      <Card>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="display text-base font-semibold">Incoming payments</h3>
          <button className="btn-ghost" onClick={() => void activity.refresh()} disabled={activity.loading || !isConnected}>
            {activity.loading ? 'Scanning...' : 'Refresh'}
          </button>
        </div>
        {incoming.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            {isConnected ? 'No incoming USDC found in the scanned range.' : 'Connect a wallet to see payments.'}
          </p>
        ) : (
          <ul className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {incoming.map((i) => (
              <li key={`${i.hash}:${i.logIndex}`} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <div className="mono text-xs">{shortAddr(i.from)}</div>
                  <a
                    href={buildTxExplorerUrl(CHAIN_ID, i.hash)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px]"
                    style={{ color: 'var(--accent-hover)' }}
                  >
                    {i.timestamp ? timeAgo(i.timestamp) : `Block ${i.block.toString()}`} <ExternalLink className="size-3" />
                  </a>
                </div>
                <span className="font-semibold tabular-nums" style={{ color: 'var(--success)' }}>
                  +{fmtUsdc(Amount.fromRaw(i.raw, USDC_DECIMALS_ONCHAIN))} USDC
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[11px] text-pretty" style={{ color: 'var(--subtle)' }}>
          A plain USDC transfer carries no order reference, so match payments to links by amount and time. A production build would use a payment contract or per-order deposit addresses to reconcile automatically.
        </p>
      </Card>
    </div>
  )
}
