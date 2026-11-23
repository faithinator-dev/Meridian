import { useCallback, useEffect, useState } from 'react'
import type { TierId } from './policy'

/** Small localStorage-backed state hook. Values must be JSON-serializable. */
export function useLocalState<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // storage unavailable (private mode): state stays in memory only
    }
  }, [key, value])

  const set = useCallback((next: T | ((prev: T) => T)) => setValue(next), [])
  return [value, set]
}

export interface SentReceipt {
  hash: `0x${string}`
  from: `0x${string}`
  to: `0x${string}`
  /** Raw 6-decimal USDC as a decimal string. */
  raw: string
  memo: string
  at: number
}

export type Contacts = Record<string, string>

export const KEYS = {
  tier: (addr: string) => `meridian:tier:${addr.toLowerCase()}`,
  receipts: 'meridian:receipts:v1',
  contacts: (addr: string) => `meridian:contacts:${addr.toLowerCase()}`,
  links: (addr: string) => `meridian:links:${addr.toLowerCase()}`,
} as const

export type { TierId }
