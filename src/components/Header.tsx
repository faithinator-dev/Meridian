import { ConnectKitButton } from 'connectkit'
import { Wallet } from 'lucide-react'
import { NetworkArc } from '@web3icons/react'
import { CHAIN_NAME, shortAddr } from '@/lib/chain'

export function Header({ onHome }: { onHome?: () => void }) {
  return (
    <header className="flex items-center justify-between gap-3 pb-5 pt-2">
      <button
        type="button"
        onClick={onHome}
        disabled={!onHome}
        aria-label="Back to home"
        className="flex min-h-[44px] items-center gap-2.5 text-left disabled:cursor-default"
      >
        <div className="flex size-9 items-center justify-center rounded-xl" style={{ background: 'var(--accent)' }}>
          <span className="display text-lg font-bold text-white">M</span>
        </div>
        <div>
          <div className="display text-lg font-bold leading-none" style={{ color: 'var(--ink)' }}>
            Meridian
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px]" style={{ color: 'var(--subtle)' }}>
            <NetworkArc variant="branded" size={12} /> {CHAIN_NAME}
          </div>
        </div>
      </button>
      <ConnectKitButton.Custom>
        {({ isConnected, show, address }) => (
          <button
            onClick={show}
            className="btn-ghost flex items-center gap-2"
            aria-label={isConnected ? 'Wallet menu' : 'Connect wallet'}
          >
            <Wallet className="size-4" />
            <span className="mono text-xs">{isConnected && address ? shortAddr(address) : 'Connect'}</span>
          </button>
        )}
      </ConnectKitButton.Custom>
    </header>
  )
}
