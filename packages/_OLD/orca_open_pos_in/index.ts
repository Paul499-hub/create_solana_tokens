import { fetchConcentratedLiquidityPool, openConcentratedPosition, setPayerFromBytes, setRpc, setWhirlpoolsConfig } from "@orca-so/whirlpools";
import { address, createSolanaRpc, type Address, getAddressEncoder, } from "@solana/kit";
import { fetchMint } from "@solana-program/token";
import assert from "assert";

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


async function main() {

    // 👇  Initialize a connection to the RPC and read in private key
    const rpc_str = process.env.SOLANA_RPC ?? (()=>{throw new Error('no env.SOLANA_RPC ❌')})();

    // 👇  Initialize secret key from payer/authority wallet
    const wallet_pk = process.env.WALLET_PRIVATE_KEY ?? (()=>{throw new Error('no env.WALLET_PRIVATE_KEY ❌')})();
    const pkArray : number[] = JSON.parse(wallet_pk)
    const pkBytes = new Uint8Array(pkArray); // 👈  returns Uint8Array

    // Initialize a connection to the RPC and read in private key
    const rpc = createSolanaRpc(rpc_str);
    await setRpc(rpc_str);
    await setWhirlpoolsConfig("solanaDevnet");
    const signer = await setPayerFromBytes(new Uint8Array(pkArray));
    console.log('signer:', signer.address);

    // Token definition
    // devToken specification
    // https://everlastingsong.github.io/nebula/
    //const devSAMO = { mint: address("Jd4M8bfJG3sAkd82RsGWyEXoaBXQP7njFzBwEaCTuDa"), decimals: 9 };
    //const devUSDC = { mint: address("BRjpCHtyQLNCo8gqRUr8jtdAj5AjPYQaoqbvcZiHok1k"), decimals: 6 };

    // 👇  Initialize secret key from payer/authority wallet
    const custom_token_mint_address = process.env.CUSTOM_TOKEN_MINT_ADDRESS ?? (()=>{throw new Error('evn.CUSTOM_TOKEN_MINT_ADDRESS  ❌') })();
    const pair_target_token_mint_address = process.env.ORCA_PAIR_TARGET ?? (()=>{throw new Error('evn.ORCA_PAIR_TARGET  ❌') })();
    // Convert to Solana Kit Address objects
    const customTokenMint: Address = address(custom_token_mint_address);
    const pairTargetTokenMint: Address = address(pair_target_token_mint_address);

    // Token A and Token B Mint has to be cardinally ordered
    // For example, SOL/USDC can be created, but USDC/SOL cannot be created
    const [tokenAddressA, tokenAddressB] = orderMints(customTokenMint, pairTargetTokenMint);

    // Fetch token mint infos
    const tokenA = await fetchMint(rpc, tokenAddressA);
    const tokenB = await fetchMint(rpc, tokenAddressB);
    const decimalA = tokenA.data.decimals;
    const decimalB = tokenB.data.decimals;
    console.log("tokenA:", tokenAddressA, "decimalA:", decimalA);
    console.log("tokenB:", tokenAddressB, "decimalB:", decimalB);

    // The tick spacing maps to the fee tier of the pool. For more details, see
    // https://dev.orca.so/Architecture%20Overview/Whirlpool%20Parameters#initialized-feetiers
    const tickSpacing = 64; // <------ STORE TICK SPACING NEXT TIME 
    
    // Get devSAMO/devUSDC whirlpool
    const whirlpool = await fetchConcentratedLiquidityPool(
        rpc,
        address(tokenAddressA),
        address(tokenAddressB),
        tickSpacing
    );

    // Get the current price of the pool
    assert(whirlpool.initialized, "whirlpool is not initialized");
    console.log("price:", whirlpool.price);

    // Set price range, amount of tokens to deposit, and acceptable slippage
    const lowerPrice = 0.005;
    const upperPrice = 0.02;
    const devUsdcAmount = 10n;
    const slippage = 100;  // 100 bps = 1%
    console.log('lower & upper price::', lowerPrice, upperPrice);

    // Obtain deposit estimation
    // Create a transaction
    const { quote, positionMint, callback: sendTx } = await openConcentratedPosition(
        whirlpool.address,
        {
            tokenB: devUsdcAmount,
        },
        lowerPrice,
        upperPrice,
        slippage,
    );
    // Send the transaction
    const txHash = await sendTx();

    console.log("Position mint:", positionMint);
    console.log("Quote:");
    console.log("  liquidity amount:", quote.liquidityDelta);
    console.log("  estimated amount of token A to supply without slippage:", Number(quote.tokenEstA) / 10 ** decimalA);
    console.log("  estimated amount of token B to supply without slippage:", Number(quote.tokenEstB) / 10 ** decimalB);
    console.log("  amount of token A to supply if slippage is fully applied:", Number(quote.tokenMaxA) / 10 ** decimalA);
    console.log("  amount of token B to supply if slippage is fully applied:", Number(quote.tokenMaxB) / 10 ** decimalB);
    console.log('TX hash:', txHash);
}

main().catch(e => console.error("error:", e));



// This function is implemented in token.ts in the @orca/whirlpools package
function orderMints(mintA: Address, mintB: Address) {
    const encoder = getAddressEncoder();
    const mint1Bytes = new Uint8Array(encoder.encode(mintA));
    const mint2Bytes = new Uint8Array(encoder.encode(mintB));
    return Buffer.compare(mint1Bytes, mint2Bytes) < 0 ? [mintA, mintB] : [mintB, mintA];
}