
import { getAssociatedTokenAddress, createAssociatedTokenAccountInstruction} from "@solana/spl-token";
import { createAssociatedTokenAccount, mintTo } from '@solana/spl-token';
import { Keypair, PublicKey, Connection } from "@solana/web3.js";
import err_missing from './../_helpers/err_missing.ts';
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import path from "path";
import bs58 from "bs58";

//  👇  create output dict
let o_dict:{state: string, [key: string]:any} = {state:'ok'}

//  👇  get current directory 
const __dirname = path.dirname(fileURLToPath(import.meta.url));

//  👇  .env CHECK + load
const envPath = path.resolve(__dirname, "./../.env") ?? err_missing('no ./../.env ❌', o_dict)
dotenv.config({path: envPath})

const wallet_pk = process.env.WALLET_PRIVATE_KEY ?? err_missing('no env.WALLET_PRIVATE_KEY  ❌', o_dict)
const token_mint_env = process.env.CUSTOM_TOKEN_MINT_ADDRESS ?? err_missing('no env.CUSTOM_TOKEN_MINT_ADDRESS  ❌', o_dict)
const network = process.env.SOLANA_RPC ?? err_missing('no env.SOLANA_RPC  ❌', o_dict)
const ammount = Number( process.env.MINT_AMMOUNT ?? err_missing('no env.MINT_AMMOUNT in full tokens(not base units)  ❌', o_dict));
const decimals = Number(process.env.DECIMALS ?? err_missing('no env.DECIMALS  ❌', o_dict) );
const mint_ammount_recalculated = ammount * 10 ** decimals

// 👇  Variable setup 
const payerSecret = JSON.parse(wallet_pk!); // "[124, 456, 121, ...]"
const payer = Keypair.fromSecretKey(Uint8Array.from(payerSecret));
const authority = payer;                                // 👈  If mint authority is the same as payer
const owner = payer.publicKey;                          // 👈  Owner of the token account
const mint = new PublicKey(token_mint_env!);            // 👈  Token mint address
const connection = new Connection(network, "confirmed");// 👈  Connection

// 👇 Derive the ATA for this wallet + mint
let tokenAccount = await getAssociatedTokenAddress(
  mint,   // token mint
  owner   // owner of the ATA
);

// 👇 Check if it exists
const accountInfo = await connection.getAccountInfo(tokenAccount);

// 👇  Create ATA if account ATA not found for this wallet + token mint 
if (!accountInfo){
    tokenAccount = await createAssociatedTokenAccount(
    connection,        // 👈 connection to the Solana cluster
    payer,             // 👈 payer of the transaction fees
    mint,              // 👈 mint address
    owner,             // 👈 owner of the new token account (usually a wallet address)
  );
}

// 👇  Mint
const signature = await mintTo(
  connection,        // 👈 connection to the Solana cluster
  payer,             // 👈 payer of the transaction fees
  mint,              // 👈 mint address
  tokenAccount,      // 👈 destination token account (the ATA you just created)
  authority,         // 👈 mint authority
  mint_ammount_recalculated,           // 👈 amount to mint (decimal-adjusted)
);
// FUCK YOU WHOEVER READS THIS 🖕🖕🖕🖕🖕🖕🖕🖕🖕🖕🖕🖕🖕🖕🖕🖕🖕
o_dict.ata_print =  `ATA  👉  ${tokenAccount.toBase58()}`
o_dict.minted_print = `Minted  👉  ${ammount} tokens. Signature: ${signature}`
console.log(JSON.stringify(o_dict));


