import { Connection, PublicKey } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";

import { fileURLToPath } from "url";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

//  👇 Print script start, configure project_root location, and load .env
console.log('\n\n\n\n\n\n[script_launched]\n')

//  👇  get current directory 
const __dirname = path.dirname(fileURLToPath(import.meta.url));

//  👇  .env CHECK + load
const envPath = path.resolve(__dirname, "./../.env") ?? (()=>{ throw new Error('no ./../.env ❌')})();
dotenv.config({path: envPath})

// Connect to Devnet
const rpc = process.env.SOLANA_RPC ?? (()=>{ throw new Error('no ./../.env ❌')})();
const connection = new Connection(rpc);

// Your pool token accounts
const a_mint = process.env.CUSTOM_TOKEN_MINT_ADDRESS ?? (()=>{ throw new Error('no ./../.env ❌')})();
const b_mint = process.env.ORCA_PAIR_TARGET ?? (()=>{ throw new Error('no ./../.env ❌')})();
const tokenAAccount = new PublicKey(a_mint);
const tokenBAccount = new PublicKey(b_mint);

async function getPoolBalances() {
    const tokenAInfo = await connection.getTokenAccountBalance(tokenAAccount);
    // const tokenBInfo = await connection.getTokenAccountBalance(tokenBAccount);

    // const balanceA = parseFloat(tokenAInfo.value.amount);
    // const balanceB = parseFloat(tokenBInfo.value.amount);

    // const priceAinB = balanceB / balanceA;

    // console.log("Token A balance (CUSTOM SPL TOKEN):", balanceA);
    // console.log("Token B balance:", balanceB);
    // console.log(`1 (CUSTOM TOKEN) is worth ${priceAinB} PAIR TARGET TOKENS.`, );
}

getPoolBalances();