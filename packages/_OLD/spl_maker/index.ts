

import createTokenMintbullshit from "create_spl_token";
import { wload } from "load_wallet_from_env";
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

// 🔥🔥🔥  -------------------------------  Step 3: Create SPL token + metadata  -------------------------------  🔥🔥🔥

//const wallet_KeyPairSigner = await SOLANA_WEB3_MANAGER.get_wallet_from_phantom_privatekey(base58_private_key); // <--- Mainnet get wallet from Phantomwallet show private key
// Load wallet KeyPairSigner object from already saved wallet in .env for future transactions
async function get_wallet_secret_from_env(): Promise<any> // Promise<KeyPairSigner> from @solana/kit
{ 
    const wallet_private_key = process.env.PRIVATE_KEY ?? (()=>{throw new Error('no env.PRIVATE_KEY ❌')})();
    const wallet = await wload(wallet_private_key);
    console.log('✅ Loaded wallet from env. Public key:', wallet.address);
    return wallet;
}
// My version 
async function create_SPL_token_with_metadata_bullshit_v0( // <------------------ KITE 
                                      target_wallet: any,  //KeyPairSigner from @solana/kit
                                      decimals: number, 
                                      name: string,
                                      symbol: string, 
                                      uri: string, 
                                      additionalMetadata?: Record<string, string> | Map<string, string>  // dict with string/string key:value pairs.  like {'website':'www.myproject.com'}
                                  ){
    // Creates a new SPL token with metadata and minting controls. 
    const network = process.env.SOLANA_RPC ?? (()=>{throw new Error('no env.SOLANA_RPC ❌')})();     
    const new_token_mint_address = await createTokenMintbullshit(
        network,       // 'https://api.devnet.solana.com'
        target_wallet, //  Account that will have permission to mint tokens : KeyPairSigner; 
        decimals,      //  Number of decimal places (e.g. 9 decimals means 1 token = 1,000,000,000 base units) : number;
        name,          // Display name of the token : string;
        symbol,        // Short ticker symbol (e.g. "USDC") : string;
        uri,           // URL to token metadata (image, description etc.) : string;
    );
    console.log(`new token mint adress : ${new_token_mint_address.toString()}`)
}

// 🌱 Load required vars
const token_full_name       = process.env.TOKEN_FULL_NAME  ?? (()=>{throw new Error('')})();
const token_symbol          = process.env.TOKEN_SYMBOL ?? (()=>{throw new Error('')})();
const decimals_raw          = process.env.DECIMALS ?? (()=>{throw new Error('')})();
const uploaded_metadata_url = process.env.METADATA_URL ?? (()=>{throw new Error('')})();
const private_key_raw       = process.env.WALLET_PRIVATE_KEY ?? (()=>{throw new Error('')})();

// 🚨 Validation errors collector
let errors: string[] = [];

// 1️⃣ Required presence check
if (!token_full_name) errors.push("📛 TOKEN_NAME is missing");
if (!token_symbol) errors.push("🔣 TOKEN_SYMBOL is missing");
if (!decimals_raw) errors.push("🧮 DECIMALS is missing");
if (!uploaded_metadata_url) errors.push("🌐 METADATA_URL is missing");
if (!private_key_raw) errors.push("🔑 PRIVATE_KEY is missing");

// 2️⃣ Integer check for DECIMALS
let decimals: number = 0; // temporary default
if (decimals_raw) {
  const parsed = Number(decimals_raw);
  if (Number.isInteger(parsed) && parsed >= 0) {
    decimals = parsed; // reassign if valid
  } else {
    errors.push(`🧮 DECIMALS must be a non-negative integer, got: ${decimals_raw}`);
  }
}
// 3️⃣ Private key must be JSON array of integers
let private_key: number[] | null = null;
if (private_key_raw) {
  try {
    const parsed = JSON.parse(private_key_raw);
    if (
      Array.isArray(parsed) &&
      parsed.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)
    ) {
      private_key = parsed;
    } else {
      errors.push("🔑 PRIVATE_KEY must be a JSON array of integers [0–255]");
    }
  } catch (e) {
    errors.push("🔑 PRIVATE_KEY is not valid JSON");
  }
}

// ❌ If any errors, throw a pretty report
if (errors.length > 0) {
  throw new Error(
    "\n\n❌ [ENV VAR VALIDATION FAILED]\n" +
    errors.map((e) => "  " + e).join("\n") +
    "\n====================================\n"
  );
}

// ✅ Safe to use
console.log(
  '\n' +
  '==============================\n' +
  '  🪙 Token Configuration\n' +
  '==============================\n' +
  `  📛 Name:        ${token_full_name}\n` +
  `  🔣 Symbol:      ${token_symbol}\n` +
  `  🧮 Decimals:    ${decimals}\n` +
  `  🌐 Metadata:    ${uploaded_metadata_url}\n` +
  `  🔑 Private Key: [${private_key?.length} bytes loaded]\n` +
  '==============================\n'
);

if (!token_full_name){throw new Error(' never gonna happen. token name missing ') } 
if (!token_symbol){throw new Error(' never gonna happen. token symbol missing ') } 
if (!uploaded_metadata_url){throw new Error(' never gonna happen. metdata missing') } 

const wallet_KeyPairSigner = await get_wallet_secret_from_env(); //  👈   reads PRIVATE_KEY from process.env.PRIVATE_KEY 
const mintPubKey = await create_SPL_token_with_metadata_bullshit_v0(wallet_KeyPairSigner, decimals, token_full_name, token_symbol, uploaded_metadata_url, 
                                                                                    {'website':'www.myproject.com'} // not work yet
);
