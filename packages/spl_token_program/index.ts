
//  👇  imports 
import { PublicKey, Transaction, sendAndConfirmTransaction, Connection, Keypair } from "@solana/web3.js";
import { createCreateMetadataAccountV3Instruction } from "@metaplex-foundation/mpl-token-metadata"; // @2.9.0
import { createMint } from "@solana/spl-token";
import { fileURLToPath } from "url";
import * as dotenv from "dotenv";
import path from "path";
import fs from "fs";
import err_missing from './../_helpers/err_missing.ts';

let o_dict:{state: string, [key: string]:any} = {state:'ok'}

export const METAPLEX_PROGRAM_ID = new PublicKey(
    "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s"
);

//  👇   setup .env 
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, "./../.env") ?? err_missing('no ./../.env ❌', o_dict)
dotenv.config({path: envPath})

//  👇   get deimals + connection string from .env
let decimals = Number( process.env.DECIMALS ?? err_missing('no env.DECIMALS ❌', o_dict) );
const solana_rcp = process.env.SOLANA_RPC  ?? err_missing('no env.SOLANA_RPC. Try https://api.devnet.solana.com  ❌', o_dict)

//  👇   get wallet from private key  
const wallet_secret = process.env.WALLET_PRIVATE_KEY ?? err_missing('no env.WALLET_PRIVATE_KEY ❌', o_dict)
let payer: Keypair;
try {
    payer = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(wallet_secret)));
} catch (error) {
    throw new Error( `${error}` );
}

//  👇  set mintAuthority and freezeAuthority as payer wallet
const mintAuthority = payer.publicKey;
const freezeAuthority = payer.publicKey;
const connection = new Connection(solana_rcp, "confirmed");
const tokenMint = await createMint(
  connection, // connection: web3.Connection
  payer, // payer: web3.Keypair (payer for transaction fees)
  mintAuthority, // mintAuthority: web3.PublicKey (authority to mint tokens)
  freezeAuthority, // freezeAuthority: web3.PublicKey (authority to freeze tokens or null)
  decimals // decimals: number
);

//  👇  ADD METADATA PART
if (false){
  // 👇 Pass new address to output dict
  o_dict.new_token_mint_address = tokenMint.toBase58()

  // 👇 Define metadata
  const metadataData = {
    name: process.env.TOKEN_FULL_NAME ?? err_missing('no env.TOKEN_FULL_NAME ❌', o_dict),
    symbol: process.env.TOKEN_SYMBOL ?? err_missing('no env.TOKEN_SYMBOL ❌', o_dict),
    uri: process.env.UPLOADED_PINATA_META_URL ?? err_missing('no env.UPLOADED_PINATA_META_URL ❌', o_dict),
    sellerFeeBasisPoints: 0,
    creators: null,
    collection: null,
    uses: null,
  };

  // PDA for metadata account (see Metaplex docs for how to find this)
  const [metadataPDA] = PublicKey.findProgramAddressSync(
    [
      Buffer.from("metadata"),
      METAPLEX_PROGRAM_ID.toBuffer(),
      tokenMint.toBuffer(),
    ],
    METAPLEX_PROGRAM_ID
  );

  // Create the instruction
  const createMetadataIx = createCreateMetadataAccountV3Instruction(
    {
      metadata: metadataPDA,
      mint: tokenMint,
      mintAuthority: payer.publicKey,
      payer: payer.publicKey,
      updateAuthority: payer.publicKey,
    },
    {
      createMetadataAccountArgsV3: {
        data: metadataData,
        isMutable: true,
        collectionDetails: null,
      },
    }
  );

  // Send transaction
  const tx = new Transaction().add(createMetadataIx);
  await sendAndConfirmTransaction(connection, tx, [payer]);
}

fs.appendFileSync(envPath, `\nCUSTOM_TOKEN_MINT_ADDRESS=${tokenMint.toBase58()}`)
console.log(JSON.stringify(o_dict))