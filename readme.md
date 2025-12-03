## Project Description: DevToken V4 - Solana Token & Liquidity Pool Orchestrator
This is an automated orchestration system for managing Solana SPL tokens and DeFi operations on the Solana blockchain. It chains together multiple independent packages to create a complete token lifecycle workflow: wallet generation, token creation, liquidity pool management on Orca.

## In Short
Create and mint custom tokens to solana test network (easy to swap with real one)
Also has ability to create a liquidity pools using orca, so tokens become tradable within orca.
![Alt text](./Capture.PNG)

### What it does
- Wallet Management - Generate new Solana wallets or expose existing private keys
- Token Creation - Create custom SPL tokens with metadata (via Pinata)
- SOL Airdrops - Request SOL from devnet faucet for transaction fees
- Token Minting - Mint custom tokens to your wallet
- Liquidity Pools - Create concentrated liquidity pools on Orca DEX
- Position Management - Open and manage liquidity positions
- Balance Tracking - Monitor wallet token balances in real-time with USD conversion

### Architecture:
- Monorepo (pnpm workspaces) with independent packages under /packages/
- Orchestrator Pattern - Main orchestrator.ts sequentially invokes sub-packages via `pnpm --filter`
- IPC via stdin/stdout - Packages communicate through JSON (input → processing → JSON output)
- Docker

### Docker install 
`Install image`
docker build -t devtoken-image .  

`Launch container`
docker run -it --rm -v ${PWD}:/devtoken -p 4211:4211 devtoken-image bash

`Launch entry script`
pnpm execute_chain

`Control entry script's mode (what actions you want project to do create wallet, create token mint) with if(1) or if(0) inside orchestrator.ts`

- You will also need to generate `.env` INSIDE /packages folder
- Just launch the project with  `pnpm execute_chain` and solve missing keys (you will be told what is missing exactly) 