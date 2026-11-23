import { useEffect } from 'react'
import { ArrowDownLeft, ArrowUpRight, ExternalLink, RefreshCw } from 'lucide-react'
import { Card, Spinner } from './ui'
import { useActivity } from '@/hooks/useActivity'
import { Amount } from '@/onchain-money'
import { buildTxExplorerUrl } from '@/onchain-facts'
import { CHAIN_ID, shortAddr, USDC_DECIMALS_ONCHAIN } from '@/lib/chain'
import { fmtUsdc, timeAgo } from '@/lib/format'
import type { SentReceipt } from '@/lib/storage'
import { useAccount } from 'wagmi'

export function ActivityList({ receipts, refreshKey }: { receipts: SentReceipt[]; refreshKey?: string }) {
  const { isConnected } = useAccount()
  const { items, loading, scanned, partial, refresh } = useActivity()
  const memoByHash = new Map(receipts.map((r) => [r.hash.toLowerCase(), r.memo]))

  // refreshKey changes after a confirmed send; re-scan once
  useEffect(() => {
    if (refreshKey) void refresh()
  }, [refreshKey, refresh])

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="display text-base font-semibold">Activity</h2>
        <button className="btn-ghost flex items-center gap-1.5" onClick={() => void refresh()} disabled={loading || !isConnected}>
          {loading ? <Spinner /> : <RefreshCw className="size-3.5" />} Refresh
        </button>
      </div>

      {!isConnected && (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Connect a wallet to see its USDC transfers.
        </p>
      )}
      {isConnected && !loading && items.length === 0 && (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          No USDC transfers found in the scanned range.
        </p>
      )}

      <ul className="divide-y" style={{ borderColor: 'var(--border)' }}>
        {items.map((item) => {
          const incoming = item.direction === 'in'
          const other = incoming ? item.from : item.to
          const memo = memoByHash.get(item.hash.toLowerCase())
          return (
            <li key={`${item.hash}:${item.logIndex}`} className="flex items-center gap-3 py-3">
              <div
                className="flex size-9 shrink-0 items-center justify-center rounded-full"
                style={{ background: incoming ? 'rgba(26,128,71,0.12)' : 'var(--surface-muted)' }}
              >
                {incoming ? (
                  <ArrowDownLeft className="size-4" style={{ color: 'var(--success)' }} />
                ) : (
                  <ArrowUpRight className="size-4" style={{ color: 'var(--ink-2)' }} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{incoming ? 'Received from' : 'Sent to'}</div>
                <div className="mono truncate text-xs" style={{ color: 'var(--subtle)' }}>
                  {shortAddr(other)}
                  {memo ? ` · ${memo}` : ''}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold tabular-nums" style={{ color: incoming ? 'var(--success)' : 'var(--ink)' }}>
                  {incoming ? '+' : '-'}
                  {fmtUsdc(Amount.fromRaw(item.raw, USDC_DECIMALS_ONCHAIN))}
                </div>
                <a
                  href={buildTxExplorerUrl(CHAIN_ID, item.hash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[24px] items-center gap-1 text-[11px]"
                  style={{ color: 'var(--accent-hover)' }}
                >
                  {item.timestamp ? timeAgo(item.timestamp) : `Block ${item.block.toString()}`} <ExternalLink className="size-3" />
                </a>
              </div>
            </li>
          )
        })}
      </ul>

      {scanned && (
        <p className="mt-3 text-[11px]" style={{ color: 'var(--subtle)' }}>
          Scanned blocks {scanned.from.toString()} to {scanned.to.toString()} ({(scanned.to - scanned.from).toString()} blocks).
          {partial ? ' Some ranges could not be read, so older items may be missing.' : ''}
        </p>
      )}
    </Card>
  )
}
