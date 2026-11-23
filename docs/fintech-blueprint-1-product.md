# Fintech Platform Blueprint, Part 1: Product, Money Flows, Rails

This is a planning document, not legal advice. Items marked **[DECIDE]** depend on the launch country or business model. Items marked **[COUNSEL]** need a licensed lawyer in the launch jurisdiction. Cost and timeline numbers are rough planning ranges, not quotes.

## 1. Assumptions

1. One launch market first, with one fiat currency and one corridor. Working assumption: **Nigeria (NGN) with USDC as the only crypto asset**. Swap in your real market; the structure holds.
2. You are a startup, not yet licensed. You launch through **licensed partners** (bank or PSP for fiat, regulated custodian or liquidity provider for crypto) before seeking your own licenses.
3. Retail consumers and small merchants first. No enterprise treasury, no lending, no cards issuing at MVP.
4. Stablecoin-first. Volatile assets (BTC, ETH) add custody, pricing, and listing risk, and wait until after the MVP.
5. You never hold customer private keys yourself at MVP. Keys sit with a regulated custodian or an MPC wallet provider.
6. Funds legally belong to customers. You hold them in safeguarded or trust accounts, never in your operating account.
7. Team can hire in the launch market and has at least one compliance lead (MLRO) from day one.

## 2. Account types

| Account type | Who | Limits (tiered by KYC) | Key features |
|---|---|---|---|
| Individual Tier 1 | Phone and email verified, ID number checked | Low daily cap, no crypto off-ramp | Wallet, P2P in fiat, receive only |
| Individual Tier 2 | Government ID, selfie liveness, address | Mid caps | Full buy/sell USDC, P2P, merchant pay |
| Individual Tier 3 | Enhanced due diligence (source of funds) | High caps | Higher limits, external crypto withdrawal |
| Merchant (small) | Registered business or sole trader, KYB | Per-license caps | Checkout, payment links, settlement in fiat or USDC |
| Merchant (verified) | Full KYB, beneficial owners, director checks | High | API, webhooks, multi-user, payouts |
| Internal and admin | Ops, compliance, support | Role-based | Case tools, approvals, no direct fund access |

Tiering is the main lever for staying compliant: every limit is tied to the verification level, and limits are config, not code.

## 3. Core user journeys

**Individual**
1. Sign up (phone OTP, email), set passcode and biometrics, enroll a device.
2. KYC: ID document, selfie liveness, database check, sanctions and PEP screening, risk score.
3. Fund wallet: bank transfer into a dedicated virtual account, card, or mobile money **[DECIDE]**.
4. Convert: see a quote (rate, fee, total, expiry), confirm, receive USDC or fiat.
5. Send: find a user by phone, username, or QR code, confirm name, send, both parties notified.
6. Pay merchant: scan QR or open payment link, review, pay from fiat or USDC balance, get receipt.
7. Withdraw: to a verified bank account, or to an external crypto address (allowlisted, with cooling period).
8. Get help: in-app chat, dispute a transaction, track status.

**Merchant**
1. Apply, submit KYB documents, wait for review.
2. Create payment links, QR codes, or integrate checkout via API.
3. Receive payments, view dashboard, get webhooks.
4. Settle daily to a bank account (T+1 default) or hold USDC.
5. Handle refunds, disputes, and statements.

**Operations and compliance**
1. Review KYC queue, alerts, and flagged transactions.
2. File suspicious activity reports, freeze accounts, respond to law enforcement requests.
3. Reconcile daily, approve large manual actions with two-person control.

## 4. Feature scope by phase

| Feature | MVP | Phase 2 | Phase 3 |
|---|---|---|---|
| Wallets (fiat + USDC) | Yes | Yes | Yes |
| KYC tiers 1 and 2 | Yes | Tier 3 | Yes |
| Fiat in and out (bank transfer) | Yes | Cards, mobile money | More countries |
| Buy and sell USDC | Yes | More stablecoins | BTC, ETH |
| P2P transfers (same platform) | Yes | Request money, split | Recurring |
| Merchant payments (links, QR) | Yes | API checkout, plugins | Subscriptions, POS |
| External crypto send and receive | Withdraw only, allowlist | Deposits, more chains | Cross-chain |
| Disputes and refunds | Basic | Automated workflows | Chargeback tooling |
| Cross-border corridors | No | 1 to 2 corridors | Many |
| Own licenses | Partner-led | Apply | Hold |

## 5. Currencies, assets, payment methods

**Fiat [DECIDE]**: start with the launch currency only (for example NGN). Add USD holding account only if your partner bank supports it and the regulator permits it. Add GHS, KES, ZAR, and others by market, each one requiring its own rails and licensing.

**Crypto**: MVP is USDC only, on one low-fee network (for example Arc, where USDC is the native gas asset, or another chain your custodian supports). Later: EURC, then BTC and ETH through a custodian, then other chains via Circle CCTP or Gateway for cross-chain moves. Never list an asset without a documented listing policy (liquidity, issuer risk, sanctions exposure, regulatory status).

**Payment methods (in)**: bank transfer to a per-user virtual account (lowest cost, lowest fraud), instant bank rails, debit cards (higher fee and chargeback risk), mobile money in markets where it dominates **[DECIDE]**.

**Payment methods (out)**: bank payout, mobile money payout, external wallet withdrawal.

Card acceptance and chargebacks are the riskiest fiat method. Delay cards until fraud tooling exists.

## 6. Fiat to crypto (on-ramp) flow

1. User requests a quote for amount X. System fetches the rate from the liquidity provider, adds spread and fee, locks the quote for 15 to 30 seconds.
2. User confirms. Ledger creates a pending transaction and reserves the fiat funds.
3. Compliance checks run synchronously: KYC tier limit, sanctions, velocity, fraud score. Fail means decline, hold means manual review.
4. System buys USDC from the provider (or sells from inventory), receives it into the platform's custody wallet.
5. Ledger posts the final entries: user fiat down, user USDC up, fee revenue up, provider settlement liability recorded.
6. User sees the balance. Receipt is generated and the audit trail stored.

If the provider buy fails after the fiat is reserved, the reservation is released automatically and the user is notified. No path may leave funds in limbo without an alert.

## 7. Crypto to fiat (off-ramp) flow

1. Quote for selling USDC, same quote-lock logic.
2. Debit user's USDC, check balance and limits, run sanctions and Travel Rule checks if the funds came from an external wallet.
3. Sell USDC to the provider (or redeem through an issuer partner such as Circle Mint when eligible).
4. Initiate the fiat payout to the verified bank account. Name on the bank account must match the KYC name.
5. Track payout status (pending, sent, failed, returned). On failure, credit back to the fiat wallet, not to the crypto balance, unless the user chooses to rebuy.

Off-ramp is where money laundering risk concentrates. Apply stricter limits, a cooling period on newly added bank accounts, and extra review for deposits that arrived from external crypto addresses shortly before.

## 8. Exchange rates, fees, liquidity, settlement

**Rates**: take a mid-market rate from two or more sources (provider API plus an independent reference), reject quotes that deviate beyond a threshold, and show the user the exact rate and fee before confirmation. Rate display must be consistent with what is charged.

**Fee model (illustrative, tune with a finance model)**:
- Conversion: 0.5% to 1.5% spread plus a small fixed fee, shown as a single total.
- P2P same-currency on-platform: free or near-free (drives adoption).
- Merchant payments: 1% to 2% merchant discount rate, capped.
- Fiat payout: pass-through of the partner's fee plus a margin.
- Network fee for external crypto withdrawal: at cost, shown upfront.

**Liquidity**: MVP does not run a market maker. Use one or two licensed liquidity providers or an OTC desk with an API, plus a pre-funded inventory of USDC and local fiat to give instant UX. Hold a **treasury float** sized to roughly 2 to 3 days of peak volume, and set alerts at low and high thresholds. Rebalance daily.

**Settlement**:
- Customer-facing: instant ledger balance changes after checks pass.
- Provider-facing: fiat settles on bank rails (same-day to T+1), crypto settles onchain in seconds to minutes.
- Mismatch risk: you owe crypto before you receive fiat or vice versa. Limit exposure with prefunding, per-user caps on new accounts, and a hold period for card funding.

## 9. Person-to-person transfers

- Internal transfers are **ledger-only**: two postings in one atomic database transaction, no chain or bank involvement. Instant and cheap.
- Recipient lookup by phone, username, or QR. Show the recipient's verified display name (partially masked) before confirmation to prevent misdirected payments.
- Controls: per-transaction and daily limits by tier, new-recipient delay or step-up, velocity rules, device binding, and confirmation by biometric or passcode.
- Reversal policy: internal transfers are final unless fraud or error is proven. Say so before the user confirms.
- To an external bank or wallet: treated as a payout, with the full off-ramp or withdrawal checks.

## 10. Merchant payments

- **Payment link or QR**: merchant creates it with an amount and reference. Payer scans, reviews, pays from their wallet. Instant confirmation to both.
- **API checkout (Phase 2)**: merchant creates a payment intent, redirects or embeds a hosted page, receives signed webhooks, confirms server-side.
- **Settlement**: daily batch to merchant bank account (or USDC), net of fees, with a statement. New merchants get a rolling reserve or longer settlement window.
- **Refunds**: merchant initiates a full or partial refund from their balance. If the balance is insufficient, the platform may debit future settlements, as stated in merchant terms.
- **Risk**: KYB, business category restrictions (no gambling, adult, weapons, or other prohibited categories unless licensed), per-merchant limits, and monitoring for card testing or mule behavior.

Pay-by-wallet payments are push payments, so there are no card-style chargebacks. You still owe consumers a dispute process **[COUNSEL]**.
