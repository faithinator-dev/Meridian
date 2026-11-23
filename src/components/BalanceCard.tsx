import { useAccount, useSwitchChain } from 'wagmi'
import { ConnectKitButton } from 'connectkit'
import { TokenUSDC } from '@web3icons/react'
import { ShieldCheck } from 'lucide-react'
import { Card } from './ui'
import { useUsdcBalance } from '@/hooks/useUsdc'
import { fmtUsdc } from '@/lib/format'
import { CHAIN_ID, CHAIN_NAME } from '@/lib/chain'
import type { Tier } from '@/lib/policy'

export function BalanceCard({ tier }: { tier: Tier }) {
  const { isConnected, chainId } = useAccount()
  const { switchChain, isPending } = useSwitchChain()
  const { amount, isLoading } = useUsdcBalance()
  const wrong = isConnected && chainId !== CHAIN_ID

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <TokenUSDC variant="branded" size={20} />
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
            USDC balance
          </span>
        </div>
        <span
          className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
          style={{ background: 'var(--surface-muted)', color: 'var(--ink-2)' }}
        >
          <ShieldCheck className="size-3" /> {tier.name}
        </span>
      </div>

      <div className="flex items-baseline gap-1.5">
        <span className="display text-5xl font-bold tabular-nums" style={{ color: 'var(--ink)' }}>
          {!isConnected ? '0.00' : isLoading ? '...' : fmtUsdc(amount)}
        </span>
        <span className="text-lg font-medium" style={{ color: 'var(--subtle)' }}>
          USDC
        </span>
      </div>
      <p className="mt-1.5 text-xs" style={{ color: 'var(--muted)' }}>
        {isConnected ? `Live balance on ${CHAIN_NAME}. Gas is paid in the same USDC.` : 'Connect a wallet to see your live balance.'}
      </p>

      {!isConnected && (
        <div className="mt-4">
          <ConnectKitButton.Custom>
            {({ show }) => (
              <button className="btn-primary" onClick={show}>
                Connect wallet
              </button>
            )}
          </ConnectKitButton.Custom>
        </div>
      )}
      {wrong && (
        <button className="btn-primary mt-4" disabled={isPending} onClick={() => switchChain({ chainId: CHAIN_ID })}>
          {isPending ? 'Switching...' : `Switch to ${CHAIN_NAME}`}
        </button>
      )}
      {isConnected && !wrong && amount?.isZero() && (
        <p className="mt-3 text-xs" style={{ color: 'var(--muted)' }}>
          Empty wallet? Use Get test USDC in the Arc Studio sidebar to add testnet funds.
        </p>
      )}
    </Card>
  )
}
