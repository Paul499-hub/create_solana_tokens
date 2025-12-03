// @solana/kit@2.3.0 solana-kite@1.5.4
import { lamports } from "@solana/kit";
import { connect } from "solana-kite";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

// 👇 Setup sucess output dict for caller script
let success_dict: Record<string,string> = {state:'ok'}

// 👇 Generate new payer wallet + save to .env
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 👇 .env CHECK 
const envPath = path.resolve(__dirname, "./../.env");
if (fs.existsSync(envPath)) {
  success_dict.env_file = `✅ 📄 .env file found at: ${envPath}`
} else {
  const msg = `❌  📄 .env file NOT found at: ${envPath}`
  console.log( JSON.stringify({state:'failed', msg:msg}) )
  process.exit(0);
}
dotenv.config({"path":envPath, debug: false })

// 👇 Check if NETWORK exists in .env
let err_msg = `❌   🌐 no .env.NETWORK    devnet | localnet`
const network = process.env.NETWORK ?? (()=>{  console.log(JSON.stringify({state:'failed', msg:err_msg})); process.exit(0); })();

// 👇 Generate wallet 
async function generate_new_wallet_payer(): Promise<string> { // <------------------ KITE 
  const kite_connection = connect(network); // "devnet"

  // 👇 Check if INITIAL_WALLET_AIRDROP exists in .env
  err_msg = '❌   🪂 no env.INITIAL_WALLET_AIRDROP (multiply by 10**9 cause airdrop is in SOL base units.)'
  let initial_airdrop = BigInt(process.env.INITIAL_WALLET_AIRDROP ?? (()=>{console.log(JSON.stringify({state:'failed', msg:err_msg}));process.exit(0);})());

  // 👇 create wallet using kite
  const wallet = await kite_connection.createWallet({
  //prefix: "be", // Optional: Generate address starting with these characters
  //suffix: "en", // Optional: Generate address ending with these characters
  envFileName: "../.env", // Optional: Save private key to this .env file
  envVariableName: "WALLET_PRIVATE_KEY", // Optional: Environment variable name to store the key
  airdropAmount: lamports(initial_airdrop) // 1 SOL in lamports (1 SOL = 1_000_000_000 lamports)
  });

  // 👇 SAVE new wallet address to .env
  fs.appendFileSync(envPath, `\nWALLET_SOLANA_ADDRESS=${wallet.address}`);
  return wallet.address
}

//  🌱  Step 0: (if not already done) Generate new payer wallet and save it's secret key to .env file so we can use it as transaction signer later.
let payer_wallet_public_string = await generate_new_wallet_payer(); 

// 👇 Pass outer script success_dict 
success_dict.wallet_address = payer_wallet_public_string
console.log(JSON.stringify(success_dict));



// // 📄  Copy/paste .env to golbal .env
// const sourceEnvPath = path.resolve(__dirname, ".env"); //  __dirname is not defined in ES module scope
// const targetEnvPath = path.resolve(__dirname, "../.env");
// fs.copyFileSync(sourceEnvPath, targetEnvPath);
// console.log(`Copied .env to ${targetEnvPath}`);