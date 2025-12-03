

import type { KeyPairSigner,Address} from "@solana/kit";
// 👇  ignore typescript errors non-annotated libraries
// @ts-ignore
//import { connect } from "pkite";
import { connect } from "../pkite/src/index.ts" // 👈  import relative ../ or compile
import { address} from "@solana/kit";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import path from "path";


//  👇 Print script start, configure project_root location, and load .env
console.log('\n\n\n\n\n\n[script_launched]\n')

//  👇  get current directory 
const __dirname = path.dirname(fileURLToPath(import.meta.url));

//  👇  .env CHECK + load
const envPath = path.resolve(__dirname, "./../.env") ?? (()=>{ throw new Error('no ./../.env ❌')})();
dotenv.config({path: envPath})

const network = process.env.NETWORK ?? (()=>{throw new Error('no env.NETWORK ❌')})();
const kite_connection = connect(network); // 👈 (mainnet-beta, testnet, devnet, quicknode-mainnet, quicknode-devnet, quicknode-testnet, helius-mainnet, helius-devnet, localnet)
/**
 * ## This function automatically generates ATA - associated token address (mint address + wallet_owner) IF this ATA does not exist already
 * - Then it mints tokens there. It is internally used as `owner` for getCreateAssociatedTokenInstructionAsync...
 * - So tldr; This code only works on sending to other WALLET, will not work if you want to mint tokens to CUSTOM token account. (cause it creates associated token account automatically)
 */
async function mint_n_tokens_to_account(token_address:string, authority_wallet: KeyPairSigner, target_wallet:string, g_ammount: number ){ // <------------------ KITE 
    
    const mintAddress: Address = address(token_address);
    const destination: Address = address(target_wallet);
    const amount = BigInt(g_ammount);
    const signature = await kite_connection.mintTokensClassic(
        mintAddress,                  // 👈  The token mint to create tokens from
        authority_wallet,            // 👈  Account authorized to mint new tokens (must sign)
        amount,                     // 👈  Number of base units to mint (adjusted for decimals)
        destination,               // 👈  address to receive the tokens <-- WRONG, owner
    );
    //  👇  Optionally log the signature
    console.log(`Minted tokens. Signature: ${signature}`);
}
// Load wallet KeyPairSigner object from already saved wallet in .env for future transactions
async function get_wallet_secret_from_env(){ // <------------------ KITE 
    const wallet = await kite_connection.loadWalletFromStrUint8Array( process.env.WALLET_PRIVATE_KEY ?? (()=>{throw Error('no env.WALLET_PRIVATE_KEY ❌')})() );
    console.log('✅ Loaded wallet from env. Public key:', wallet.address);
    return wallet;
}

// ⚡  Step 6: Mint tokens into my wallet (in this case, 1000 tokens)   
const mint_to_wallet_address = process.env.MINT_TARGET ?? (()=>{throw new Error('no env.MINT_TARGET ❌')})();
const mint_ammount = Number(process.env.MINT_AMMOUNT ?? (()=>{throw new Error('no env.MINT_AMMOUNT ❌')})());
const decimals = Number(process.env.DECIMALS ?? (()=>{throw new Error('no env.DECIMALS ❌')})());
const custom_token_mint_address = process.env.CUSTOM_TOKEN_MINT_ADDRESS ?? (()=>{throw new Error('no env.CUSTOM_TOKEN_MINT_ADDRESS ❌')})();
const loaded_wallet = await get_wallet_secret_from_env()
await mint_n_tokens_to_account(custom_token_mint_address, loaded_wallet, mint_to_wallet_address, mint_ammount*10**decimals ) // <---  INSTEAD SEND RAW SPL DIRECTLY TO WALLET IT WILL CREATE TOKEN ACOUNT                      
