import { useCallback, useEffect, useState } from 'react'
import { parseAbiItem } from 'viem'
import { useAccount, usePublicClient } from 'wagmi'
import { CHAIN_ID, USDC_ADDRESS } from '@/lib/chain'

const TRANSFER = parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 value)')

/** Bounded lookback so we never scan from genesis. */
const LOOKBACK_BLOCKS = 10_000n
const CHUNK = 2_000n

export interface ActivityItem {
  hash: `0x${string}`
  from: `0x${string}`
  to: `0x${string}`
  raw: bigint
  block: bigint
  logIndex: number
  timestamp?: number
  direction: 'in' | 'out'
}

interface State {
  items: ActivityItem[]
  loading: boolean
  scanned?: { from: bigint; to: bigint }
  partial: boolean
}

/** Recent USDC transfers to or from the connected wallet, read straight from chain logs. */
export function useActivity() {
  const { address } = useAccount()
  const client = usePublicClient({ chainId: CHAIN_ID })
  const [state, setState] = useState<State>({ items: [], loading: false, partial: false })

  const load = useCallback(async () => {
    if (!client || !address) return
    setState((s) => ({ ...s, loading: true }))
    try {
      const head = await client.getBlockNumber()
      const start = head > LOOKBACK_BLOCKS ? head - LOOKBACK_BLOCKS : 0n
      const ranges: Array<[bigint, bigint]> = []
      for (let from = start; from <= head; from += CHUNK) {
        const to = from + CHUNK - 1n > head ? head : from + CHUNK - 1n
        ranges.push([from, to])
      }
      const fetchSide = async (side: 'from' | 'to') => {
        const out: ActivityItem[] = []
        let failed = false
        for (const [fromBlock, toBlock] of ranges) {
          try {
            const logs = await client.getLogs({
              address: USDC_ADDRESS,
              event: TRANSFER,
              args: side === 'from' ? { from: address } : { to: address },
              fromBlock,
              toBlock,
            })
            for (const log of logs) {
              if (!log.args.from || !log.args.to || log.args.value === undefined) continue
              out.push({
                hash: log.transactionHash,
                from: log.args.from,
                to: log.args.to,
                raw: log.args.value,
                block: log.blockNumber,
                logIndex: log.logIndex,
                direction: side === 'from' ? 'out' : 'in',
              })
            }
          } catch {
            failed = true
          }
        }
        return { out, failed }
      }
      const [sentSide, receivedSide] = await Promise.all([fetchSide('from'), fetchSide('to')])
      const partial = sentSide.failed || receivedSide.failed
      const seen = new Set<string>()
      const merged = [...sentSide.out, ...receivedSide.out]
        .filter((i) => {
          const key = `${i.hash}:${i.logIndex}`
          if (seen.has(key)) return false
          seen.add(key)
          return true
        })
        .sort((a, b) => (a.block === b.block ? b.logIndex - a.logIndex : a.block > b.block ? -1 : 1))
        .slice(0, 25)

      const blocks = [...new Set(merged.slice(0, 12).map((i) => i.block))]
      const stamps = new Map<bigint, number>()
      await Promise.all(
        blocks.map(async (blockNumber) => {
          try {
            const block = await client.getBlock({ blockNumber })
            stamps.set(blockNumber, Number(block.timestamp) * 1000)
          } catch {
            // timestamp is optional
          }
        }),
      )
      setState({
        items: merged.map((i) => ({ ...i, timestamp: stamps.get(i.block) })),
        loading: false,
        scanned: { from: start, to: head },
        partial,
      })
    } catch {
      setState((s) => ({ ...s, loading: false, partial: true }))
    }
  }, [client, address])

  useEffect(() => {
    const id = setTimeout(() => void load(), 0)
    return () => clearTimeout(id)
  }, [load])

  return { ...state, refresh: load }
}
