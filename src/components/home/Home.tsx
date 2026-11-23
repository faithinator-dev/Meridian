import { motion } from 'framer-motion'
import { ArrowRight, Link2, Store } from 'lucide-react'
import { NetworkArc, TokenUSDC } from '@web3icons/react'
import { Faq, Features, Fees, Safeguards, Section, Steps, Tiers, type AppTab } from './HomeSections'
import { CHAIN_NAME } from '@/lib/chain'

const SPECTRAL = 'linear-gradient(90deg, #85b1ed, #b8a6f0, #f0b6a6, #f3d58a, #9ad7b0)'

const NAV = [
  { id: 'features', label: 'Features' },
  { id: 'how', label: 'How it works' },
  { id: 'tiers', label: 'Limits' },
  { id: 'faq', label: 'FAQ' },
]

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function Home({ open }: { open: (tab: AppTab) => void }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 pb-24">
      <nav className="flex items-center justify-between py-5" aria-label="Main">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl" style={{ background: 'var(--accent)' }}>
            <span className="display text-lg font-bold text-white">M</span>
          </div>
          <span className="display text-lg font-bold">Meridian</span>
        </div>
        <div className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <button key={n.id} onClick={() => scrollToId(n.id)} className="min-h-[44px] rounded-xl px-3 text-sm font-medium" style={{ color: 'var(--ink-2)' }}>
              {n.label}
            </button>
          ))}
        </div>
        <button className="btn-primary !w-auto px-5" onClick={() => open('wallet')}>
          Open wallet
        </button>
      </nav>

      <header className="grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-[1.1fr_0.9fr]">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 20 }}>
          <div
            className="mb-5 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold"
            style={{ background: 'var(--surface-strong)', border: '1px solid var(--border)', color: 'var(--ink-2)' }}
          >
            <NetworkArc variant="branded" size={14} /> Live on {CHAIN_NAME}
          </div>
          <h1 className="display text-balance text-5xl font-bold leading-[1.02] sm:text-6xl" style={{ color: 'var(--ink)' }}>
            Move money as easily as a message.
          </h1>
          <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed" style={{ color: 'var(--muted)' }}>
            Send USDC to anyone, get paid with a link, and preview how fiat conversion would be priced. One balance, settled in seconds, with gas paid in USDC.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button className="btn-primary flex !w-auto items-center gap-2 px-6" onClick={() => open('wallet')}>
              Open wallet <ArrowRight className="size-4" />
            </button>
            <button className="btn-ghost !min-h-[48px] px-5" onClick={() => scrollToId('how')}>
              See how it works
            </button>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium" style={{ color: 'var(--muted)' }}>
            <li>Non-custodial</li>
            <li>No Meridian fee on transfers</li>
            <li>Testnet only</li>
          </ul>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 100, damping: 20, delay: 0.1 }}
          aria-hidden
        >
          <div className="card overflow-hidden rounded-3xl">
            <div className="h-1" style={{ background: SPECTRAL }} />
            <div className="p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-2xl" style={{ background: 'var(--surface-muted)' }}>
                  <Store className="size-5" style={{ color: 'var(--ink-2)' }} />
                </div>
                <div>
                  <div className="label">Pay merchant</div>
                  <div className="display text-lg font-semibold">Your business name</div>
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="display text-5xl font-bold tabular-nums">25.00</span>
                <span className="flex items-center gap-1 text-lg" style={{ color: 'var(--subtle)' }}>
                  <TokenUSDC variant="branded" size={20} /> USDC
                </span>
              </div>
              <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
                Order 1042
              </p>
              <div className="mt-6 space-y-2 rounded-2xl p-4 text-sm" style={{ background: 'var(--surface-muted)' }}>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--muted)' }}>Meridian fee</span>
                  <span className="font-medium">0.00 USDC</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--muted)' }}>Settles</span>
                  <span className="font-medium">In seconds</span>
                </div>
              </div>
              <div className="mt-5 flex min-h-[48px] items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-white" style={{ background: 'var(--accent)' }}>
                <Link2 className="size-4" /> Pay 25.00 USDC
              </div>
              <p className="mt-3 text-center text-[11px]" style={{ color: 'var(--subtle)' }}>
                Example checkout. Create your own payment link in the Merchant tab.
              </p>
            </div>
          </div>
        </motion.div>
      </header>

      <Section id="features" eyebrow="Features" title="Everything you need to move USDC" intro="Four tools in one wallet. Pick one to open it.">
        <Features open={open} />
      </Section>

      <Section id="how" eyebrow="How it works" title="From zero to your first payment in three steps">
        <Steps />
      </Section>

      <Section
        id="tiers"
        eyebrow="Limits"
        title="Limits that grow with verification"
        intro="Higher tiers unlock bigger transfers and cash out. In this prototype you can switch tiers yourself to see how limits behave. A live product ties the tier to real identity checks."
      >
        <Tiers />
      </Section>

      <Section id="fees" eyebrow="Pricing" title="Simple, visible fees" intro="You always see the full cost before you confirm.">
        <Fees />
      </Section>

      <Section id="safety" eyebrow="Trust" title="Safe by design, honest about status">
        <Safeguards />
      </Section>

      <Section id="faq" eyebrow="FAQ" title="Questions, answered">
        <Faq />
      </Section>

      <section className="card relative overflow-hidden rounded-3xl p-8 text-center sm:p-12">
        <div className="absolute inset-x-0 top-0 h-1" style={{ background: SPECTRAL }} />
        <h2 className="display text-balance text-3xl font-bold sm:text-4xl">Ready to send your first USDC?</h2>
        <p className="mx-auto mt-3 max-w-md text-pretty text-sm" style={{ color: 'var(--muted)' }}>
          Connect a wallet, add test USDC from the Arc Studio sidebar, and make a payment in under a minute.
        </p>
        <button className="btn-primary mx-auto mt-6 flex !w-auto items-center gap-2 px-7" onClick={() => open('wallet')}>
          Open wallet <ArrowRight className="size-4" />
        </button>
      </section>

      <footer className="mt-10 text-center text-xs text-pretty" style={{ color: 'var(--subtle)' }}>
        Meridian is a testnet prototype. It does not provide financial, legal or compliance services, and test tokens have no value.
      </footer>
    </div>
  )
}
