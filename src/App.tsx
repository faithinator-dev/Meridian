import { useState } from 'react'
import { ArrowRightLeft, Send, Store, Wallet } from 'lucide-react'
import { Header } from '@/components/Header'
import { BalanceCard } from '@/components/BalanceCard'
import { PolicyPanel } from '@/components/PolicyPanel'
import { ActivityList } from '@/components/ActivityList'
import { SendPanel } from '@/components/SendPanel'
import { MerchantPanel } from '@/components/MerchantPanel'
import { ConvertPanel } from '@/components/ConvertPanel'
import { PayPage } from '@/components/PayPage'
import { Home } from '@/components/home/Home'
import { usePolicy } from '@/hooks/usePolicy'

type Tab = 'wallet' | 'send' | 'merchant' | 'convert'

const TABS: Array<{ id: Tab; label: string; icon: typeof Wallet }> = [
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'send', label: 'Send', icon: Send },
  { id: 'merchant', label: 'Merchant', icon: Store },
  { id: 'convert', label: 'Convert', icon: ArrowRightLeft },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('wallet')
  const isPayRoute = window.location.pathname === '/pay'
  const [screen, setScreen] = useState<'home' | 'app'>(isPayRoute ? 'app' : 'home')
  const policy = usePolicy()
  const lastReceipt = policy.receipts[0]?.hash

  if (screen === 'home') {
    return (
      <Home
        open={(next: Tab) => {
          setTab(next)
          setScreen('app')
          window.scrollTo({ top: 0 })
        }}
      />
    )
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-md px-4 pb-24 pt-4">
      <Header onHome={isPayRoute ? undefined : () => setScreen('home')} />
      {isPayRoute ? (
        <PayPage policy={policy} />
      ) : (
        <>
          <nav className="card mb-4 grid grid-cols-4 gap-1 rounded-2xl p-1" aria-label="Sections">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id
              return (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors"
                  style={{ background: active ? 'var(--accent)' : 'transparent', color: active ? '#fff' : 'var(--ink-2)' }}
                >
                  <Icon className="size-4" />
                  {label}
                </button>
              )
            })}
          </nav>

          <div className="space-y-4">
            {tab === 'wallet' && (
              <>
                <BalanceCard tier={policy.tier} />
                <div className="grid grid-cols-2 gap-2">
                  <button className="btn-primary flex items-center justify-center gap-2" onClick={() => setTab('send')}>
                    <Send className="size-4" /> Send
                  </button>
                  <button className="btn-ghost flex items-center justify-center gap-2" onClick={() => setTab('merchant')}>
                    <Store className="size-4" /> Get paid
                  </button>
                </div>
                <PolicyPanel tier={policy.tier} tierId={policy.tierId} setTierId={policy.setTierId} spentToday={policy.spentToday} />
                <ActivityList receipts={policy.receipts} refreshKey={lastReceipt} />
              </>
            )}
            {tab === 'send' && <SendPanel policy={policy} />}
            {tab === 'merchant' && <MerchantPanel />}
            {tab === 'convert' && <ConvertPanel tier={policy.tier} />}
          </div>

          <p className="mt-6 text-center text-[11px] text-pretty" style={{ color: 'var(--subtle)' }}>
            Testnet prototype. Tiers, quotes and limits demonstrate the product policy and are not real KYC or real fiat. Balances and transfers are live on Arc Testnet.
          </p>
        </>
      )}
    </div>
  )
}
