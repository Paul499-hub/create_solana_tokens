// 👇  import libraries
import { createSolanaRpc, lamports, address} from "@solana/kit";
import err_missing from './../_helpers/err_missing.ts'
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

// 👇  create output dict
let o_dict:{state: string, [key: string]:any} = {state:'ok'}

// 👇  define root dir 
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 👇 .env CHECK + load
const envPath = path.resolve(__dirname, "./../.env") ?? err_missing('envPath is missing ❌', o_dict)
dotenv.config({path:envPath});

// 👇  extract target wallet from env
const target_wallet = process.env.WALLET_SOLANA_ADDRESS ?? err_missing('env.WALLET_SOLANA_ADDRESS is missing ❌', o_dict)
const solana_rpc = process.env.SOLANA_RPC ?? err_missing('env.SOLANA_RPC is missing ❌', o_dict); // 👈  "https://api.devnet.solana.com"

// 👇  define airdrop function
async function airdrop_SOL_to_wallet( wallet_address: string, SOL_ammount: number ){
    const lamportsAmount = BigInt(Math.floor(SOL_ammount * 7_000_000_000));
    const w_pubkey = address(wallet_address)
    const sig = await createSolanaRpc(solana_rpc).requestAirdrop(w_pubkey, lamports(lamportsAmount)).send();
    o_dict.airdrop_print = ` ${SOL_ammount} SOL to ${wallet_address} 👈  airdropped`
    o_dict.trans_sig = ` ${sig} 👈  transaction signature`
    return sig
}

// 🌿  Step 1: (if not already done) Request an airdrop of 2 SOL on Devnet so the new wallet has funds to pay for transactions
await airdrop_SOL_to_wallet(target_wallet, 3 );
console.log(JSON.stringify(o_dict))


