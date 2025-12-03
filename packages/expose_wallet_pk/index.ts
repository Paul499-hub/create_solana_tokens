import err_missing from './../_helpers/err_missing.ts';
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import path from "path";
import bs58 from "bs58";
import fs from "fs";


//  👇  Read input from caller script
let raw='';
process.stdin.on('data', chunk=>raw+=chunk);
process.stdin.on('end', async ()=>{
    const raw_parsed = JSON.parse(raw);
    console.log(`RAW RAW RAW ${raw}`)
    await main(raw_parsed)
})


async function main(script_input:any){
    
    //  👇  create output dict
    let o_dict:{state: string, [key: string]:any} = {state:'ok'}

    //  👇  get current directory 
    const __dirname = path.dirname(fileURLToPath(import.meta.url));

    //  👇  .env CHECK + load
    const envPath = path.resolve(__dirname, "./../.env") ?? err_missing('no ./../.env ❌', o_dict)
    dotenv.config({path: envPath})

    // 👇  Read your Uint8Array from .env
    const walletUint8ArrayStr = process.env.WALLET_PRIVATE_KEY ?? err_missing('no WALLET_PRIVATE_KEY in .env ❌', o_dict)

    // 👇  Parse to Uint8Array
    const pkArray: number[] = JSON.parse(walletUint8ArrayStr);
    const pkBytes = new Uint8Array(pkArray);

    // 👇  Convert to Base58 string for Phantom
    const phantomBase58 = bs58.encode(pkBytes);

    o_dict.key_print = `Phantom-compatible Base58 key   👉  ${phantomBase58}`
    //o_dict.data_passed = 'hello? |' + JSON.stringify(raw_parsed) + '| ...'
    console.log(JSON.stringify(o_dict))
}

