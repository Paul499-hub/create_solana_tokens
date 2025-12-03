import create_concentrated_liquidity_pool_env from './level_one_func/cclp.ts';
import create_splash_liquidity_pool_env from './level_one_func/cslps.ts';
import get_price_all_pools_by_pair from "./level_one_func/gpapbp.ts"
import open_concentrated_pos_in from './level_one_func/ocpin.ts';
import increase_liquidity from './level_one_func/iliq.ts'
import err_missing from './../_helpers/err_missing.ts'
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

//  👇  Read input from caller script
let raw='';
process.stdin.on('data', chunk=>raw+=chunk);
process.stdin.on('end', async()=>{
    await main( JSON.parse(raw) )
})

async function main(script_input:any){

    //  👇  define output dict for caller script to read
    let o_dict:{state:string, [ket:string]:any } = {state:'ok'}

    console.log(`--------------- script_input.orca_path: ${script_input.orca_path}`);

    //  👇  get current directory 
    const __dirname = path.dirname(fileURLToPath(import.meta.url));

    //  👇  .env CHECK + load
    const envPath = path.resolve(__dirname, "./../.env") ?? err_missing('no ./../.env ❌', o_dict)
    dotenv.config({path: envPath})

    //  👇  define what function to run
    const launch = script_input.orca_path

    //  👇  creates concentrated liquidity pool + save to .env
    // @ts-ignore
    if (launch==='create_concentrated_liquidity_pool_env'){
        const res = await create_concentrated_liquidity_pool_env() ?? err_missing('missing return create_concentrated_liquidity_pool_env ❌', o_dict)
        //return {p_a: poolAddress.toString(), t_s:poolData.tickSpacing }
        fs.appendFileSync(envPath, `\nORCA_POOL_ADDRESS=${res.p_a}`) // 👈  Save pool address to .env  ORCA_POOL_ADDRESS
        //fs.appendFileSync(envPath, `\nTICK_SPACING=${res.t_s}`) // 👈  Save pool address to .env  ORCA_POOL_ADDRESS
    }

    //  👇  creates Splash liquidity pool + save to .env
    // @ts-ignore
    if (launch==='create_splash_liquidity_pool_env'){
        const res = await create_splash_liquidity_pool_env().catch((e) => console.error("error:", e)) ?? err_missing('missing return create_splash_liquidity_pool_env ❌', o_dict)
        //return {p_a: poolAddress.toString(), t_s:poolData.tickSpacing }
        fs.appendFileSync(envPath, `\nORCA_POOL_ADDRESS=${res.p_a}`) // 👈  Save pool address to .env  ORCA_POOL_ADDRESS
        //fs.appendFileSync(envPath, `\nTICK_SPACING=${res.t_s}`) // 👈  Save pool address to .env  ORCA_POOL_ADDRESS
    }

    //  👇  increase liquidity pool
    // @ts-ignore
    if(launch=='increase_liquidity'){
        await increase_liquidity();
    }

    //  👇  open position in concentrated pool 
    // @ts-ignore
    if (launch==='open_concentrated_pos_in'){
        const resp_dict = await open_concentrated_pos_in(o_dict) ?? err_missing('missing return open_concentrated_pos_in  ❌', o_dict)
        fs.appendFileSync(envPath, `\nPOSITION_MINT=${resp_dict.pos_mint}`);
    }

    //  👇  show all pools by token pair search
    // @ts-ignore
    if (launch=='get_price_all_pools_by_pair'){
        await get_price_all_pools_by_pair().catch(e => console.error("error:", e) ?? err_missing('missing return get_price_all_pools_by_pair  ❌', o_dict) );
    }

    //  👇  pass o_dict to caller
    console.log(JSON.stringify(o_dict))

}

