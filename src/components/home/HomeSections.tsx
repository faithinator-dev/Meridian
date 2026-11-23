import type { ReactNode } from 'react'
import {
  ArrowRightLeft,
  BadgeCheck,
  CircleCheck,
  CircleDashed,
  Link2,
  Send,
  ShieldCheck,
  Store,
  Wallet,
  Zap,
} from 'lucide-react'
import { FEE_MODEL, TIERS } from '@/lib/policy'

export type AppTab = 'wallet' | 'send' | 'merchant' | 'convert'

export function Section({ id, eyebrow, title, intro, children }: { id: string; eyebrow: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 py-14 sm:py-20">
      <div className="mb-8 max-w-2xl">
        <div className="label mb-2">{eyebrow}</div>
        <h2 className="display text-balance text-3xl font-bold sm:text-4xl" style={{ color: 'var(--ink)' }}>
          {title}
        </h2>
        {intro && (
          <p className="mt-3 text-pretty text-base leading-relaxed" style={{ color: 'var(--muted)' }}>
            {intro}
          </p>
        )}
      </div>
      {children}
    </section>
  )
}

const FEATURES: Array<{ tab: AppTab; icon: typeof Wallet; title: string; body: string }> = [
  { tab: 'wallet', icon: Wallet, title: 'Wallet', body: 'Your live USDC balance and recent transfers, read straight from the chain. Gas is paid in the same USDC.' },
  { tab: 'send', icon: Send, title: 'Send money', body: 'Pay anyone with a wallet address. Balance, limit and address checks run before you sign, and a first-payment warning protects against typos.' },
  { tab: 'merchant', icon: Store, title: 'Get paid', body: 'Create payment links for customers. They open a checkout page, review the amount and pay. Funds land in your wallet in seconds.' },
  { tab: 'convert', icon: ArrowRightLeft, title: 'Convert', body: 'Preview a fiat to USDC conversion with rate, spread, fees and a 30 second quote lock. A simulator today, partner rails later.' },
]

export function Features({ open }: { open: (tab: AppTab) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {FEATURES.map(({ tab, icon: Icon, title, body }) => (
        <button
          key={tab}
          onClick={() => open(tab)}
          className="card group rounded-3xl p-6 text-left transition-transform hover:-translate-y-0.5"
        >
          <div className="mb-4 flex size-11 items-center justify-center rounded-2xl" style={{ background: 'var(--surface-muted)' }}>
            <Icon className="size-5" style={{ color: 'var(--ink)' }} />
          </div>
          <h3 className="display text-xl font-semibold">{title}</h3>
          <p className="mt-1.5 text-pretty text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
            {body}
          </p>
          <span className="mt-4 inline-block text-sm font-semibold" style={{ color: 'var(--accent-hover)' }}>
            Open {title.toLowerCase()}
          </span>
        </button>
      ))}
    </div>
  )
}

const STEPS = [
  { n: '01', icon: Wallet, title: 'Connect your wallet', body: 'Use a browser wallet such as MetaMask. Meridian never holds your keys.' },
  { n: '02', icon: Zap, title: 'Add test USDC', body: 'Use Get test USDC in the Arc Studio sidebar. Testnet funds have no real value.' },
  { n: '03', icon: Link2, title: 'Send or get paid', body: 'Send to an address, or create a payment link and share it with a customer.' },
]

export function Steps() {
  return (
    <ol className="grid gap-4 sm:grid-cols-3">
      {STEPS.map(({ n, icon: Icon, title, body }) => (
        <li key={n} className="inner rounded-3xl p-6">
          <div className="flex items-center justify-between">
            <span className="display text-3xl font-bold" style={{ color: 'var(--border-strong)' }}>
              {n}
            </span>
            <Icon className="size-5" style={{ color: 'var(--ink-2)' }} />
          </div>
          <h3 className="display mt-4 text-lg font-semibold">{title}</h3>
          <p className="mt-1 text-pretty text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
            {body}
          </p>
        </li>
      ))}
    </ol>
  )
}

export function Tiers() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {([1, 2, 3] as const).map((id) => {
        const t = TIERS[id]
        return (
          <div key={id} className="card rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="display text-xl font-semibold">{t.name}</h3>
              <BadgeCheck className="size-5" style={{ color: 'var(--ink-2)' }} />
            </div>
            <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
              {t.verification}
            </p>
            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt style={{ color: 'var(--muted)' }}>Per transfer</dt>
                <dd className="font-semibold tabular-nums">{t.perTxUsdc.toLocaleString()} USDC</dd>
              </div>
              <div className="flex justify-between">
                <dt style={{ color: 'var(--muted)' }}>Per 24 hours</dt>
                <dd className="font-semibold tabular-nums">{t.dailyUsdc.toLocaleString()} USDC</dd>
              </div>
              <div className="flex justify-between">
                <dt style={{ color: 'var(--muted)' }}>Cash out to fiat</dt>
                <dd className="font-semibold">{t.canCashOut ? 'Allowed' : 'Locked'}</dd>
              </div>
            </dl>
          </div>
        )
      })}
    </div>
  )
}

export function Fees() {
  const rows = [
    { label: 'Send USDC to another wallet', value: 'No Meridian fee', note: 'You pay only the network fee, in USDC.' },
    { label: 'Merchant payment link', value: 'No Meridian fee', note: 'Prototype setting. A live product would charge a merchant rate.' },
    { label: 'Conversion spread (simulated)', value: `${(FEE_MODEL.spreadBps / 100).toFixed(2)}%`, note: 'Applied to the rate you enter.' },
    { label: 'Conversion fee (simulated)', value: `${(FEE_MODEL.feeBps / 100).toFixed(2)}% + ${(FEE_MODEL.fixedFeeMinor / 100).toFixed(2)}`, note: 'Percentage plus a fixed amount in the fiat currency.' },
  ]
  return (
    <div className="card overflow-hidden rounded-3xl">
      {rows.map((r, i) => (
        <div
          key={r.label}
          className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderTop: i === 0 ? undefined : '1px solid var(--border)' }}
        >
          <div>
            <div className="text-sm font-semibold">{r.label}</div>
            <div className="text-xs" style={{ color: 'var(--muted)' }}>
              {r.note}
            </div>
          </div>
          <div className="display text-lg font-semibold tabular-nums">{r.value}</div>
        </div>
      ))}
    </div>
  )
}

const SAFEGUARDS = [
  'Address validation, with self-send and zero-address blocked',
  'Balance check before you sign',
  'Per-transfer and 24 hour limits by verification tier',
  'First-payment warning for new recipients',
  'Merchant address shown on every checkout so customers can verify it',
  'Your keys stay in your own wallet. Meridian cannot move your funds',
]

export function Safeguards() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="card rounded-3xl p-6">
        <div className="mb-4 flex items-center gap-2">
          <ShieldCheck className="size-5" style={{ color: 'var(--success)' }} />
          <h3 className="display text-lg font-semibold">Built-in safeguards</h3>
        </div>
        <ul className="space-y-2.5">
          {SAFEGUARDS.map((s) => (
            <li key={s} className="flex items-start gap-2.5 text-sm" style={{ color: 'var(--ink-2)' }}>
              <CircleCheck className="mt-0.5 size-4 shrink-0" style={{ color: 'var(--success)' }} />
              <span className="text-pretty">{s}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="card rounded-3xl p-6">
        <h3 className="display mb-4 text-lg font-semibold">What is live and what is simulated</h3>
        <ul className="space-y-3 text-sm">
          <Status state="live" text="USDC balance, transfers and activity on Arc Testnet" />
          <Status state="live" text="Merchant payment links and checkout" />
          <Status state="sim" text="Verification tiers and limits (policy demo, not real KYC)" />
          <Status state="sim" text="Fiat conversion quotes (no fiat moves)" />
          <Status state="next" text="Bank pay-in and payout through a licensed partner" />
          <Status state="next" text="Real KYC, sanctions screening and transaction monitoring" />
        </ul>
      </div>
    </div>
  )
}

function Status({ state, text }: { state: 'live' | 'sim' | 'next'; text: string }) {
  const meta = {
    live: { label: 'Live', color: 'var(--success)', Icon: CircleCheck },
    sim: { label: 'Simulated', color: 'var(--warn)', Icon: CircleDashed },
    next: { label: 'Planned', color: 'var(--subtle)', Icon: CircleDashed },
  }[state]
  return (
    <li className="flex items-start gap-2.5">
      <meta.Icon className="mt-0.5 size-4 shrink-0" style={{ color: meta.color }} />
      <span className="text-pretty" style={{ color: 'var(--ink-2)' }}>
        <span className="mr-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: meta.color }}>
          {meta.label}
        </span>
        {text}
      </span>
    </li>
  )
}

const FAQ = [
  { q: 'Is this real money?', a: 'No. Meridian runs on Arc Testnet with test USDC that has no market value. Nothing here touches a bank account or real funds.' },
  { q: 'Who holds my funds?', a: 'You do. Transfers are signed in your own wallet, and Meridian never sees your keys.' },
  { q: 'Why is there no exchange rate?', a: 'The prototype has no live FX feed, so it asks you to enter the reference rate rather than invent one. A live product would pull rates from licensed providers.' },
  { q: 'Can a payment be reversed?', a: 'Not by Meridian. Blockchain transfers are final, which is why the app checks addresses and warns on first payments. A production product would add a dispute process.' },
  { q: 'What is the gas token?', a: 'On Arc, network fees are paid in USDC, so you do not need a second token to send money.' },
  { q: 'Where is the full product plan?', a: 'The product, architecture and compliance blueprint is in the docs folder of this project.' },
]

export function Faq() {
  return (
    <div className="card divide-y overflow-hidden rounded-3xl" style={{ borderColor: 'var(--border)' }}>
      {FAQ.map((f) => (
        <details key={f.q} className="group px-6 py-4">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold">
            {f.q}
            <span className="text-lg transition-transform group-open:rotate-45" style={{ color: 'var(--subtle)' }} aria-hidden>
              +
            </span>
          </summary>
          <p className="mt-1 pb-1 text-pretty text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
            {f.a}
          </p>
        </details>
      ))}
    </div>
  )
}
