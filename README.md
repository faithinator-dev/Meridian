# Meridian

A testnet prototype of a USDC wallet for sending money to other people and getting paid by customers, with a fee and limits simulator for fiat conversion. It runs on Arc Testnet with real wallet balances and real transfers.

Built with [Arc Studio](https://studio.arc.io)

## What you can do

- Start from a home page that explains the app, its limits, fees, safeguards and what is live versus simulated.
- See your live USDC balance and recent transfers.
- Send USDC to another wallet, with a first-payment warning and spending limits.
- Create merchant payment links that customers open to pay you, and see incoming payments.
- Preview how a fiat to USDC conversion would be priced: rate, spread, fees, limits, and quote expiry. This part is a simulation and moves no money.
- Switch between simulated verification tiers (1 to 3) to see how limits change.

Planning documents for the full product are in `docs/`.

## Tech stack

React, Vite, TypeScript, Tailwind CSS, wagmi, viem, ConnectKit. Network: Arc Testnet.

## Development

Prerequisites: [Bun](https://bun.sh) and a browser wallet such as MetaMask.

```bash
bun install
bun run dev
```

Other commands: `bun run check` runs lint and typecheck.

Environment variables: None.

You need testnet USDC to try transfers. Use the faucet inside Arc Studio, or Circle's public testnet faucet if you run the app elsewhere.
