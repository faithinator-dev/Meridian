# Fintech Platform Blueprint, Part 2: Architecture, Security, Compliance, Roadmap

Not legal advice. **[DECIDE]** marks choices that depend on launch country or business model. **[COUNSEL]** marks items needing a licensed lawyer. All costs are rough planning ranges.

## 1. System architecture

Start as a **modular monolith** with clean service boundaries, plus separate deployments only for the parts that must be isolated (ledger, custody signing, KYC data). Microservices at MVP add cost and failure modes without benefit.

```
Mobile app / Web app / Merchant dashboard / Admin console
                     |
             API gateway (authn, rate limits, WAF)
                     |
 +-----------+-------------+-------------+--------------+
 | Identity  | Wallet and  | Conversion  | Merchant     |
 | and KYC   | Ledger      | and Pricing | Payments     |
 +-----------+-------------+-------------+--------------+
 | Payout &  | Custody     | Risk, AML & | Notifications|
 | Pay-in    | Gateway     | Monitoring  | and Support  |
 +-----------+-------------+-------------+--------------+
                     |
     Event bus (outbox pattern) + Postgres + object store
                     |
 Partners: bank/PSP, KYC vendor, liquidity provider,
 custodian, sanctions and chain analytics, SMS/email
```

**Key services**
- **Identity and KYC**: users, devices, sessions, KYC cases, document storage, risk rating.
- **Ledger**: double-entry, immutable, source of truth for balances. The most important component.
- **Conversion and pricing**: quotes, rate sources, spread, quote expiry, order routing to providers.
- **Pay-in and payout**: virtual accounts, bank and mobile money integrations, payout status tracking.
- **Custody gateway**: the only service that talks to wallets and signing. Policy engine (limits, allowlists, approvals) in front of the custodian.
- **Merchant payments**: merchants, links, intents, settlement batches, refunds, webhooks.
- **Risk and AML**: rules engine, sanctions screening, chain analytics, case management.
- **Reconciliation**: matches ledger to bank statements, provider reports, and onchain balances.
- **Notifications and support**: push, SMS, email, ticketing integration, audit log viewer.

## 2. Ledger and database design

- **Double-entry**: every movement is a set of balanced debit and credit entries in one database transaction. Never store a mutable "balance" as the source of truth; derive it, or maintain a verified cache.
- **Core tables**: `accounts` (user wallets, merchant wallets, platform revenue, provider settlement, suspense, safeguarding), `journals`, `entries` (append-only), `holds`, `transfers`, `quotes`, `orders`, `payouts`, `settlements`.
- **Idempotency**: every external request carries an idempotency key. Duplicate calls return the original result.
- **Amounts**: integers in minor units plus an explicit currency or asset code and decimals. USDC has 6 decimals as an ERC-20. On Arc, native gas USDC uses a different decimal count, so convert only with a shared helper. Never use floats.
- **State machines**: each transaction type has explicit states (created, pending checks, in review, processing, completed, failed, reversed) with allowed transitions enforced in code.
- **Database**: PostgreSQL with serializable or row-locked writes on the ledger, read replicas for reporting, point-in-time recovery, encryption at rest, per-environment separation. Immutable audit log to write-once storage.
- **PII separation**: keep KYC documents and personal data in a separate store with strict access, and reference by ID in the ledger. This eases erasure and breach containment.
- **Outbox pattern**: write events in the same transaction as state changes, publish after commit, so notifications and downstream jobs never drift.

## 3. Integrations and APIs

| Need | Options | Notes |
|---|---|---|
| Fiat pay-in and payout | Licensed local bank, PSP, or aggregator | Dedicated virtual accounts per user |
| KYC and KYB | Specialist identity vendors | Liveness, document check, local ID database lookup |
| Sanctions, PEP, adverse media | Screening vendor | Screen at onboarding and continuously |
| Chain analytics | Wallet and transaction risk vendor | Screen every external address |
| Stablecoin issuance and redemption | Circle Mint (if eligible), or liquidity provider | Refer to current Circle docs for access and limits |
| Custody and wallets | Regulated custodian, MPC provider, or Circle developer-controlled wallets | Decision in section 5 |
| Cross-chain USDC | CCTP, Gateway, Bridge Kit | Phase 3 |
| Messaging | SMS, push, email providers | Multi-vendor failover for OTP |

**Public API design (merchant and internal)**: REST with versioning, idempotency keys, scoped API keys, signed webhooks with retry and replay protection, sandbox environment, consistent error codes, pagination, and rate limits. Webhooks are never the sole source of truth; always offer a query endpoint.

## 4. Security

- **Authentication**: passcode plus biometrics, device binding, OTP only as a fallback (SIM swap risk), step-up authentication for sensitive actions (new payee, withdrawal, limit change).
- **Sessions**: short-lived tokens, rotation, remote logout, jailbreak and root detection, certificate pinning on mobile.
- **Application**: threat modeling per feature, dependency scanning, secrets in a vault, least-privilege access, SAST and DAST in CI, yearly third-party penetration test, bug bounty after launch.
- **Data**: TLS everywhere, encryption at rest, field-level encryption for ID numbers, tokenization of card data (use a PCI-compliant vendor so you never touch raw card numbers).
- **Admin controls**: SSO with hardware keys, role-based access, four-eyes approval for manual ledger adjustments, large payouts, and limit overrides. Every admin action is logged immutably.
- **Infrastructure**: separate production accounts, network segmentation, WAF, DDoS protection, backups tested by restore drills, disaster recovery plan with RPO and RTO targets.
- **Standards to target**: ISO 27001 and SOC 2 over time; PCI DSS if you touch card data **[DECIDE]**.
- **Incident response**: documented runbooks, on-call, regulator and customer notification procedures **[COUNSEL]**.

## 5. Custody options

| Option | Pros | Cons | Fit |
|---|---|---|---|
| Third-party regulated custodian | Fastest, shifts key risk, insurance often available | Fees, vendor dependence, onboarding time | **MVP recommendation** |
| MPC or developer-controlled wallets (for example Circle wallets) | API-driven, per-user addresses, programmable policies | Entity secret and policy management is on you | Good for wallet-per-user designs |
| Self-custody by platform (HSM, multisig) | Full control, lower variable cost | High operational and security burden, licensing implications | Later, if scale justifies |
| Non-custodial (user holds keys) | Lower custody liability | Poor fit for fiat on and off ramp UX, recovery is hard | Optional add-on |

Recommended structure: **omnibus hot wallet** for operational liquidity with strict caps (for example under 5% of total holdings), a **warm or cold segment** at the custodian for the rest, and user balances tracked in the ledger. Per-user deposit addresses help attribution. Proof-of-reserves style daily checks: ledger liabilities must not exceed custody plus bank balances. **[COUNSEL]**: whether you are legally a custodian, and what segregation or safeguarding rules apply.

## 6. Fraud prevention

- **Account takeover**: device fingerprinting, impossible-travel checks, new-device cooling periods, withdrawal delay after credential changes.
- **Authorized push payment scams**: warning screens on first payment to a new recipient, scam-pattern messaging, delay and callback for high-risk transfers.
- **Mule accounts**: link analysis across devices, phones, bank accounts, and addresses; pass-through behavior detection (money in and out within minutes).
- **Synthetic identity and document fraud**: liveness, document forensics, duplicate-face checks.
- **Card fraud**: 3DS, velocity checks, BIN checks, and lower limits for new users.
- **Merchant fraud**: transaction laundering, sudden volume spikes, mismatch between declared and actual business.
- **Rules first, models later**: begin with a transparent rules engine and a manual review queue. Add machine learning when you have labeled data.

## 7. Account recovery

- Recovery requires re-verification, not just OTP: ID selfie match against the KYC record, plus a waiting period (24 to 72 hours) with notices to the old device, email, and phone.
- After recovery, apply reduced limits for several days and block new external withdrawal addresses.
- Platform-held wallets are recoverable by policy, since you control the ledger. For any non-custodial feature, state clearly that lost keys mean lost funds unless a recovery mechanism is built in.
- Support agents never receive credentials, never move funds on request, and use a scripted identity verification flow.

## 8. Regulatory and compliance

**General guidance, not jurisdiction-specific advice. Verify everything with local counsel before launch. [COUNSEL]**

**Typical regimes by activity** (examples only):
| Activity | Typical regime |
|---|---|
| Holding customer fiat, payments, transfers | Payment institution, e-money, or money transmitter license |
| Buying and selling crypto for customers | Virtual asset service provider (VASP) or crypto-asset service provider registration or license |
| Safeguarding customer funds | Trust or segregated accounts, safeguarding rules |
| Merchant acquiring | Payment facilitator rules, scheme rules, PCI DSS |

Illustrative examples: the US uses FinCEN MSB registration plus state-by-state money transmitter licenses (and NYDFS BitLicense in New York); the EU uses PSD2 (payment or e-money institutions) plus MiCA for crypto-asset services, with the Travel Rule applying to crypto transfers; the UK requires FCA registration for crypto businesses and authorization for payment services; many African markets are building or updating VASP and payments frameworks, and these are changing quickly. Nigeria, Kenya, Ghana, and South Africa each have different regulators (central bank, securities regulator, financial intelligence unit), and rules have shifted recently, so confirm current status with local counsel before committing to a plan **[DECIDE]**.

**Licensing strategy**
1. **Partner-led launch**: operate under a licensed partner's permissions where the law allows it (agent or program-manager model). Fastest, but you are dependent on the partner and some regulators restrict this for crypto.
2. **Own license**: slower (often 9 to 24 months), expensive, and needs minimum capital, local directors, and a compliance function.
3. **Hybrid**: launch with partners, apply for your own license in parallel.

**Compliance program (required regardless of the route)**
- **KYC and KYB**: risk-based customer due diligence, beneficial ownership, enhanced due diligence for high-risk and PEPs, periodic refresh.
- **AML and CFT program**: board-approved policy, appointed MLRO, annual independent audit, staff training, enterprise risk assessment.
- **Transaction monitoring**: scenario rules (structuring, rapid movement, high-risk geographies, mixers) with alert, investigation, and reporting workflow.
- **Sanctions screening**: at onboarding, on every counterparty name, on every external crypto address, and re-screen when lists update.
- **Suspicious activity reporting**: SAR or STR to the local financial intelligence unit within required timelines, with tipping-off prohibitions.
- **Travel Rule**: collect and transmit originator and beneficiary information for crypto transfers above thresholds, via a Travel Rule network **[COUNSEL]**.
- **Record keeping**: typically 5 to 7 years for KYC and transaction records.
- **Privacy**: lawful basis and consent, data minimization, data residency where required, DPO if required, breach notification, subject access and erasure processes, privacy notices (for example GDPR, NDPA in Nigeria, or local equivalent). Note the tension between AML retention and erasure rights; document the retention basis.
- **Consumer protection**: clear fee disclosure before every transaction, plain-language terms, complaint handling with published timelines, fair treatment of vulnerable customers, advertising rules that avoid promising returns, risk warnings on crypto, and a clear statement that crypto is not insured like bank deposits where that is true.
- **Tax**: reporting obligations (for example crypto reporting frameworks like CARF or local equivalents) and VAT treatment of fees **[COUNSEL]**.

## 9. Reconciliation, monitoring, disputes, support

**Reconciliation (daily, automated, with human sign-off)**
1. Ledger vs bank statements per account.
2. Ledger vs PSP and provider settlement reports.
3. Ledger liabilities vs custody wallet balances onchain.
4. Merchant settlement batches vs payouts sent.
5. Unmatched items go to a **suspense account** with an aging report; anything older than a few days escalates.
Track break counts and value as an operational KPI.

**Operational monitoring**: payout success rate, quote-to-fill time, provider uptime, queue depth, treasury float thresholds, failed webhook rate, with paging for money-impacting issues.

**Disputes and refunds**
- Dispute types: unauthorized transaction, wrong recipient, merchant non-delivery, duplicate charge, failed payout.
- Workflow: intake in app, auto-collect evidence, SLA timers, provisional credit rules **[COUNSEL]**, merchant response window, decision, appeal, regulator-facing complaint record.
- Refund rules: merchant-initiated refunds return to source balance; failed payouts auto-reverse; fees on refunds per published policy.
- On-platform P2P to wrong recipient: platform can request return but cannot force it, except for proven fraud. Disclose this up front.

**Customer support**: in-app chat and email at MVP, phone later; tiered agents with limited tooling; macro responses for the top 20 issues; fraud and compliance escalation paths; status page; target first-response SLAs (for example under 1 hour for payment issues during business hours).

## 10. Phased roadmap

**Phase 0 (months 0 to 3): Foundations and legal**
- Pick country, business model, and licensing route with counsel.
- Sign partners: bank or PSP, KYC vendor, liquidity or custody partner, sanctions vendor.
- Hire compliance lead, CTO or lead engineer, product lead.
- Write AML policy, risk assessment, terms, privacy notice.
- Build ledger, identity, and sandbox integrations.

**Phase 1 (months 3 to 9): MVP, closed beta**
- KYC tiers 1 and 2, fiat wallet, USDC wallet, bank pay-in and payout, buy and sell USDC, P2P transfers, payment links and QR for a handful of merchants, admin console with case management, daily reconciliation, basic transaction monitoring.
- Low limits, invite-only (a few hundred to a few thousand users), manual review for everything unusual.
- Penetration test before opening.

**Phase 2 (months 9 to 15): Public launch and merchant growth**
- Raise limits, KYC tier 3, API checkout and webhooks, merchant dashboard, settlement reports, dispute tooling, mobile money or cards if justified, external crypto deposits with chain analytics and Travel Rule.
- Submit your own license application if on the hybrid route.

**Phase 3 (months 15 to 30): Scale**
- More corridors and currencies, more assets, cross-chain USDC via CCTP or Gateway, subscriptions, POS, treasury automation, ML-based fraud, SOC 2 or ISO 27001 certification.

## 11. Team

| Role | MVP headcount |
|---|---|
| Product manager | 1 |
| Backend engineers (ledger, payments) | 3 to 4 |
| Mobile engineers | 2 |
| Web and merchant dashboard engineer | 1 to 2 |
| DevOps and security engineer | 1 to 2 |
| QA | 1 |
| Designer | 1 |
| Compliance lead (MLRO) and analyst | 2 |
| Operations and support | 2 to 4 |
| Legal counsel (external) | retainer |
Total: roughly 14 to 20 people for MVP, fewer if you lean on vendors and launch with a narrower scope.

## 12. Cost and timeline estimates (rough, [DECIDE] by country)

| Item | Range (USD) |
|---|---|
| Legal and licensing advice, policy drafting | 80k to 300k |
| Product and engineering build (6 to 9 months) | 700k to 1.6M |
| Compliance staff and tooling (first year) | 150k to 400k |
| Vendor costs (KYC, screening, analytics, cloud), first year | 100k to 300k |
| Security testing and audits | 40k to 120k |
| Treasury float and minimum capital | 200k to several million, depends on licensing |
| Own license application and capital (if pursued) | 200k to 1M+ plus capital requirements |

Realistic timelines: partner-led closed beta in 6 to 9 months, public launch at 12 to 15 months, own license in 12 to 24 months. Most delays come from banking partners and regulators, not engineering.

## 13. Major risks and mitigations

| Risk | Mitigation |
|---|---|
| Regulatory change or an unlicensed activity finding | Counsel in place from day one, partner-led structure, regulator engagement |
| Loss of banking partner (de-risking) | Two banking partners, clean AML program, low-risk business mix |
| Hack or custody loss | Regulated custodian, hot wallet caps, withdrawal delay and allowlists, insurance where available |
| Fraud and mule abuse | Tiered limits, rules engine, manual review, device signals |
| Liquidity or settlement mismatch | Prefunding, exposure caps, two liquidity providers |
| Stablecoin depeg or issuer risk | Asset policy, limits on exposure, ability to pause conversion |
| Ledger bugs causing wrong balances | Double-entry invariants, property tests, daily reconciliation, kill switches |
| Sanctions breach | Screening at every step, chain analytics, geo-blocking |
| Data breach | Data minimization, PII isolation, incident plan |
| Cost overrun | Narrow scope, vendors over custom builds, gated phases with go or no-go reviews |

## 14. Decisions you must make first

1. Launch country and corridor.
2. Partner-led or own license for the first 12 months.
3. Custody provider and chain.
4. Whether card acceptance is in or out of MVP.
5. Whether merchants settle in fiat only or also USDC.
6. Risk appetite and initial limits.

Once these six are decided, the build can start from the ledger, identity, and a single fiat rail. I can then scaffold the working pieces here: a USDC wallet and P2P transfer app on Arc Testnet, a merchant payment-link flow, and a quote and fee simulator, as a testnet prototype to validate UX before any licensed rollout.
