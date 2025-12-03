import { address, createSolanaRpc } from "@solana/kit";
import { getWhirlpoolAddress } from "@orca-so/whirlpools-client";
import { sqrtPriceToPrice } from "@orca-so/whirlpools-core";
import { fetchConcentratedLiquidityPool, fetchWhirlpoolsByTokenPair, setWhirlpoolsConfig } from "@orca-so/whirlpools";
import { fetchMint } from "@solana-program/token";

export default async function get_price_all_pools_by_pair() {
    // Initialize a connection to the RPC

    const rpc = createSolanaRpc(process.env.SOLANA_RPC??(()=>{throw new Error('no env.SOLANA_RPC  ❌')})());
    await setWhirlpoolsConfig("solanaDevnet");

    // Token definition
    // devToken specification
    // https://everlastingsong.github.io/nebula/
    
    const custom_token_mint_address = process.env.CUSTOM_TOKEN_MINT_ADDRESS ?? (()=>{throw new Error('no env.CUSTOM_TOKEN_MINT_ADDRESS  ❌')})();
    const pair_target_token_mint_address = process.env.ORCA_PAIR_TARGET ?? (()=>{throw new Error('no env.ORCA_PAIR_TARGET  ❌')})();

    // Fetch mint info for both tokens
    const tokenAMintInfo = await fetchMint(rpc, address(custom_token_mint_address));
    const tokenBMintInfo = await fetchMint(rpc, address(pair_target_token_mint_address));
    
    const tokenA = { mint: address(custom_token_mint_address), decimals: tokenAMintInfo.data.decimals };
    const tokenB = { mint: address(pair_target_token_mint_address), decimals: tokenBMintInfo };

    // Get tokenA/tokenB whirlpool
    const whirlpools = await fetchWhirlpoolsByTokenPair(
        rpc,
        tokenA.mint,
        tokenB.mint,
    );

    // Get the current price of the pool
    const tick_spacing = Number(process.env.TICK_SPACING ??  (()=>{throw new Error('no env.TICK_SPACING  ❌')})());
    const p_a = process.env.ORCA_POOL_ADDRESS ?? (()=>{throw new Error('no env.ORCA_POOL_ADDRESS  ❌')})();
    whirlpools.forEach(whirlpool => {
        if (whirlpool.address==p_a){
            const isInitialized = whirlpool.initialized;
            console.log("Whirlpool:", whirlpool.address);
            console.log("  - tickSpacing:", whirlpool.tickSpacing);
            console.log("  - isInitialized:", isInitialized);
            if (isInitialized) {
                console.log("  - Whirlpool data:")
                console.log("      sqrtPrice_x64:", whirlpool.sqrtPrice);
                console.log("      price: ", whirlpool.price);
            }     
        }
       
    })
}

