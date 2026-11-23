import { useCallback, useEffect } from 'react'
import { erc20Abi } from 'viem'
import { useAccount, useReadContract, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { Amount } from '@/onchain-money'
import { CHAIN_ID, USDC_ADDRESS, USDC_DECIMALS_ONCHAIN } from '@/lib/chain'

/** Live ERC-20 USDC balance (the single USDC view on Arc). */
export function useUsdcBalance() {
  const { address } = useAccount()
  const query = useReadContract({
    address: USDC_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    chainId: CHAIN_ID,
    query: { enabled: Boolean(address), refetchInterval: 15_000 },
  })
  const amount = query.data !== undefined ? Amount.fromRaw(query.data, USDC_DECIMALS_ONCHAIN) : undefined
  return { amount, isLoading: query.isLoading, refetch: query.refetch }
}

/** USDC transfer with chain guard and receipt tracking. */
export function useUsdcTransfer(onConfirmed?: (hash: `0x${string}`) => void) {
  const { chainId, isConnected } = useAccount()
  const { switchChain, isPending: isSwitching } = useSwitchChain()
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()
  const receipt = useWaitForTransactionReceipt({ hash, chainId: CHAIN_ID })

  const wrongChain = isConnected && chainId !== CHAIN_ID

  const send = useCallback(
    (to: `0x${string}`, amount: Amount) => {
      if (wrongChain) {
        switchChain({ chainId: CHAIN_ID })
        return
      }
      writeContract({
        address: USDC_ADDRESS,
        abi: erc20Abi,
        functionName: 'transfer',
        args: [to, amount.raw],
        chainId: CHAIN_ID,
      })
    },
    [wrongChain, switchChain, writeContract],
  )

  const switchNow = useCallback(() => switchChain({ chainId: CHAIN_ID }), [switchChain])

  const confirmedHash = receipt.isSuccess ? hash : undefined
  useEffect(() => {
    if (confirmedHash && onConfirmed) onConfirmed(confirmedHash)
    // onConfirmed is intentionally excluded: fire once per confirmed hash
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmedHash])

  return {
    send,
    switchNow,
    reset,
    hash,
    wrongChain,
    isSwitching,
    isPending,
    isConfirming: receipt.isLoading,
    isSuccess: receipt.isSuccess,
    reverted: receipt.isError,
    error,
  }
}
