import { useMemo, useRef, useState } from 'react'
import { isAddress, zeroAddress } from 'viem'
import { useAccount } from 'wagmi'
import { ConnectKitButton } from 'connectkit'
import { toast } from 'sonner'
import { Card, AmountInput, Notice, Row, Spinner, TxStatus } from './ui'
import { useUsdcBalance, useUsdcTransfer } from '@/hooks/useUsdc'
import type { usePolicy } from '@/hooks/usePolicy'
import { Amount, parseAmount } from '@/onchain-money'
import { CHAIN_ID, CHAIN_NAME, parseOnchainError, shortAddr, USDC_DECIMALS_ONCHAIN } from '@/lib/chain'
import { fmtUsdc } from '@/lib/format'
import { KEYS, useLocalState, type Contacts } from '@/lib/storage'

type Policy = ReturnType<typeof usePolicy>

export function SendPanel({
  policy,
  initialTo = '',
  initialAmount = '',
  initialMemo = '',
  title = 'Send USDC',
  cta = 'Send',
  lockRecipient = false,
  lockAmount = false,
  onDone,
}: {
  lockAmount?: boolean
  policy: Policy
  initialTo?: string
  initialAmount?: string
  initialMemo?: string
  title?: string
  cta?: string
  lockRecipient?: boolean
  onDone?: () => void
}) {
  const { address, isConnected } = useAccount()
  const balance = useUsdcBalance()
  const [to, setTo] = useState(initialTo)
  const [amountText, setAmountText] = useState(initialAmount)
  const [memo, setMemo] = useState(initialMemo)
  const [label, setLabel] = useState('')
  const [ack, setAck] = useState(false)
  const [contacts, setContacts] = useLocalState<Contacts>(address ? KEYS.contacts(address) : 'meridian:contacts:anon', {})
  const pending = useRef<{ to: `0x${string}`; raw: bigint; memo: string } | null>(null)

  const transfer = useUsdcTransfer((hash) => {
    const p = pending.current
    if (!p || !address) return
    policy.addReceipt({ hash, from: address, to: p.to, raw: p.raw.toString(), memo: p.memo, at: Date.now() })
    toast.success('Transfer confirmed')
    void balance.refetch()
    if (!lockRecipient && !lockAmount) {
      setAmountText('')
      setMemo('')
      setAck(false)
      setLabel('')
    }
    onDone?.()
  })

  const parsed = useMemo(() => {
    if (!amountText) return { amount: undefined as Amount | undefined, error: undefined as string | undefined }
    try {
      return { amount: parseAmount(CHAIN_ID, amountText), error: undefined }
    } catch {
      return { amount: undefined, error: 'Enter a valid amount.' }
    }
  }, [amountText])

  const toValid = isAddress(to)
  const toLower = to.toLowerCase()
  const isSelf = Boolean(address) && toLower === address?.toLowerCase()
  const isZero = toLower === zeroAddress
  const isNew = toValid && !policy.knownRecipients.has(toLower) && !contacts[toLower]
  const amount = parsed.amount
  const positive = amount?.isPositive() ?? false
  const insufficient = Boolean(amount && balance.amount && amount.gt(balance.amount))
  const policyCheck = amount && positive ? policy.checkSend(amount) : { ok: true as boolean, reason: undefined as string | undefined }

  const recipientError = !to
    ? undefined
    : !toValid
      ? 'That is not a valid wallet address.'
      : isSelf
        ? 'You cannot send to your own wallet.'
        : isZero
          ? 'The zero address is not a valid recipient.'
          : undefined

  const ready =
    isConnected && toValid && !isSelf && !isZero && positive && !insufficient && policyCheck.ok && (!isNew || ack) && !transfer.isPending && !transfer.isConfirming
  const busy = transfer.isPending || transfer.isConfirming

  const recent = useMemo(() => {
    const seen = new Set<string>()
    const out: string[] = []
    for (const r of policy.receipts) {
      const k = r.to.toLowerCase()
      if (!seen.has(k)) {
        seen.add(k)
        out.push(r.to)
      }
      if (out.length >= 3) break
    }
    return out
  }, [policy.receipts])

  const submit = () => {
    if (!amount || !toValid) return
    if (label.trim()) setContacts((c) => ({ ...c, [toLower]: label.trim() }))
    pending.current = { to: to, raw: amount.raw, memo: memo.trim() }
    transfer.send(to, amount)
  }

  const error = transfer.error ? parseOnchainError(transfer.error) : null

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="display text-lg font-semibold">{title}</h2>
        <p className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
          Direct USDC transfer on {CHAIN_NAME}. Settles in seconds and cannot be reversed by Meridian.
        </p>
      </div>

      <div className="space-y-2">
        <label className="label" htmlFor="recipient">
          Recipient wallet
        </label>
        <input
          id="recipient"
          className="field mono text-xs"
          placeholder="0x..."
          value={to}
          readOnly={lockRecipient}
          onChange={(e) => {
            setTo(e.target.value.trim())
            setAck(false)
          }}
          spellCheck={false}
          autoComplete="off"
        />
        {recipientError && (
          <p className="text-xs" style={{ color: 'var(--danger)' }} role="alert">
            {recipientError}
          </p>
        )}
        {!lockRecipient && recent.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {recent.map((r) => (
              <button
                key={r}
                className="btn-ghost mono !min-h-[36px] text-xs"
                onClick={() => {
                  setTo(r)
                  setAck(false)
                }}
              >
                {contacts[r.toLowerCase()] ?? shortAddr(r)}
              </button>
            ))}
          </div>
        )}
        {toValid && contacts[toLower] && (
          <p className="text-xs" style={{ color: 'var(--success)' }}>
            Saved contact: {contacts[toLower]}
          </p>
        )}
      </div>

      <AmountInput
        value={amountText}
        onChange={setAmountText}
        suffix="USDC"
        decimals={USDC_DECIMALS_ONCHAIN}
        readOnly={lockAmount}
        hint={balance.amount ? `Balance: ${fmtUsdc(balance.amount)}` : 'Balance unavailable'}
        onMax={balance.amount && !lockAmount ? () => setAmountText(balance.amount!.toString()) : undefined}
      />
      {parsed.error && (
        <p className="text-xs" style={{ color: 'var(--danger)' }}>
          {parsed.error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <input className="field" placeholder="Note (optional)" maxLength={60} value={memo} onChange={(e) => setMemo(e.target.value)} aria-label="Note" />
        {!lockRecipient && (
          <input
            className="field"
            placeholder="Save contact as"
            maxLength={24}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            aria-label="Save contact name"
          />
        )}
      </div>

      {insufficient && <Notice tone="danger">Insufficient balance. You have {fmtUsdc(balance.amount)} USDC.</Notice>}
      {!policyCheck.ok && <Notice tone="danger">{policyCheck.reason} Raise your verification tier to send more.</Notice>}
      {isNew && toValid && !isSelf && (
        <Notice tone="warn">
          <label className="flex cursor-pointer items-start gap-2">
            <input type="checkbox" className="mt-0.5 size-4" checked={ack} onChange={(e) => setAck(e.target.checked)} />
            <span>
              First payment to {shortAddr(to)}. Blockchain transfers are final. I have checked this address with the recipient.
            </span>
          </label>
        </Notice>
      )}

      {amount && positive && toValid && (
        <div className="inner rounded-2xl px-4 py-2">
          <Row label="Amount" value={`${fmtUsdc(amount)} USDC`} />
          <Row label="Meridian fee" value="0.00 USDC" />
          <Row label="Network fee" value="Paid in USDC at confirmation" />
        </div>
      )}

      {!isConnected ? (
        <ConnectKitButton.Custom>
          {({ show }) => (
            <button className="btn-primary" onClick={show}>
              Connect wallet
            </button>
          )}
        </ConnectKitButton.Custom>
      ) : (
        <button
          className="btn-primary"
          disabled={transfer.wrongChain ? transfer.isSwitching : !ready}
          onClick={transfer.wrongChain ? transfer.switchNow : submit}
        >
          {transfer.wrongChain ? (
            `Switch to ${CHAIN_NAME}`
          ) : transfer.isPending ? (
            <span className="flex items-center justify-center gap-2">
              <Spinner /> Confirm in wallet...
            </span>
          ) : transfer.isConfirming ? (
            <span className="flex items-center justify-center gap-2">
              <Spinner /> Confirming...
            </span>
          ) : (
            cta
          )}
        </button>
      )}

      {error && <Notice tone="danger">{error}</Notice>}
      <TxStatus
        hash={transfer.hash}
        isConfirming={busy && !transfer.isSuccess}
        isSuccess={transfer.isSuccess}
        reverted={transfer.reverted}
        successText="Payment confirmed onchain."
      />
    </Card>
  )
}
