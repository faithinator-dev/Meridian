import { Amount } from '@/onchain-money'

/** Two decimals for display; shows the exact value when 2 decimals would round a real amount to zero. */
export function fmtUsdc(amount: Amount | undefined): string {
  if (!amount) return '0.00'
  const fixed = amount.toFixed(2)
  if (amount.isPositive() && fixed === '0.00') return amount.toString()
  const [int, frac] = fixed.split('.')
  return `${int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${frac}`
}

export function timeAgo(ms: number): string {
  const diff = Date.now() - ms
  const s = Math.max(0, Math.floor(diff / 1000))
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} h ago`
  return `${Math.floor(h / 24)} d ago`
}

/** Keeps an amount field to digits and one dot, with at most `decimals` fraction digits. */
export function cleanAmountInput(value: string, decimals: number): string | null {
  if (value === '') return ''
  if (!/^\d*\.?\d*$/.test(value)) return null
  const [, frac] = value.split('.')
  if (frac !== undefined && frac.length > decimals) return null
  return value
}
