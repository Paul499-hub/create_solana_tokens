import { address,  } from "@solana/kit";
import orderMints from "./../helpers/orderMints.ts"
import { Address, createKeyPairSignerFromBytes, createSolanaRpc } from "@solana/kit";
import { fetchMint } from "@solana-program/token";
import { createSplashPool, setWhirlpoolsConfig, setRpc as setRpcActions, setPayerFromBytes } from "@orca-so/whirlpools";
import { fetchWhirlpool } from "@orca-so/whirlpools-client";
import { sqrtPriceToPrice } from "@orca-so/whirlpools-core";
import { setRpc } from "@orca-so/tx-sender";

// What is a SplashPool?
// SplashPools are built on top of Orca's CLMM, but behave similar to a Constant Product AMM.
// - it is a Whirlpool with a specific tick_spacing. SplashPool can be handled as Whirlpool.
// - it has only 2 TickArrays (simple, low cost), which are initialized in the createSplashPool function.
// - it allows FullRange positions only (similar to Constant Product AMM)
export default async function create_splash_liquidity_pool_env() {

    // 👇  Initialize a connection to the RPC and read in private key
    const rpc_str = process.env.SOLANA_RPC ?? (()=>{throw new Error('no env.SOLANA_RPC ❌')})();

    // 👇  Initialize secret key from payer/authority wallet
    const wallet_pk = process.env.WALLET_PRIVATE_KEY ?? (()=>{throw new Error('no env.WALLET_PRIVATE_KEY ❌')})();
    const pkArray : number[] = JSON.parse(wallet_pk)

    // 👇 setup orca config 
    const orca_net = (process.env.ORCA_CONFIG_NET ??
    (() => {
        throw new Error("no env.ORCA_CONFIG_NET ❌");
    })()) as "solanaMainnet" | "solanaDevnet" | "eclipseMainnet" | "eclipseTestnet";
    await setWhirlpoolsConfig(orca_net);
    const rpc = createSolanaRpc(rpc_str);
    await setRpc(rpc_str);
    await setRpcActions(rpc_str);
    await setPayerFromBytes(new Uint8Array(pkArray));
    const signer = await createKeyPairSignerFromBytes(new Uint8Array(pkArray));
    console.log('wallet address:', signer.address);

    // 👇  Define custom token mint addres AND pair target token variables
    const custom_token_mint_address = process.env.CUSTOM_TOKEN_MINT_ADDRESS ?? (()=>{throw new Error('evn.CUSTOM_TOKEN_MINT_ADDRESS  ❌') })();
    const pair_target_token_mint_address = process.env.ORCA_PAIR_TARGET ?? (()=>{throw new Error('evn.ORCA_PAIR_TARGET (address of mint token to pair to) ❌') })();

    // 👇 Convert to Solana Kit Address objects
    const customTokenMint: Address = address(custom_token_mint_address);
    const pairTargetTokenMint: Address = address(pair_target_token_mint_address);

    // 👇 Token A and Token B Mint has to be cardinally ordered, for example, SOL/USDC can be created, but USDC/SOL cannot be created
    const [tokenAddressA, tokenAddressB] = orderMints(customTokenMint, pairTargetTokenMint);

    // 👇 Fetch token mint infos
    const tokenA = await fetchMint(rpc, tokenAddressA);
    const tokenB = await fetchMint(rpc, tokenAddressB);
    const decimalA = tokenA.data.decimals;
    const decimalB = tokenB.data.decimals;
    console.log("tokenA:", tokenAddressA, "decimalA:", decimalA);
    console.log("tokenB:", tokenAddressB, "decimalB:", decimalB);

    // 👇 Set the price of token A in terms of token B. If 0.01 -----------> 1 token_A = 0.01 token_B
    let initialPrice = 0.01;

    // 👇 Create a new pool
    const { poolAddress, callback: sendTx } = await createSplashPool(
        tokenAddressA,
        tokenAddressB,
        initialPrice
    );
    const signature = await sendTx();

    // 👇 Fetch pool data to verify the initial price and tick
    const pool = await fetchWhirlpool(rpc, poolAddress);
    const poolData = pool.data;
    const poolInitialPrice = sqrtPriceToPrice(poolData.sqrtPrice, decimalA, decimalB);
    const poolInitialTick = poolData.tickCurrentIndex;

    // 👇 Print operation data
    console.log("txId:", signature);
    console.log(
        "poolAddress:", poolAddress.toString(),
        "\n  tokenA:", poolData.tokenMintA.toString(),
        "\n  tokenB:", poolData.tokenMintB.toString(),
        "\n  tickSpacing:", poolData.tickSpacing,
        "\n  initialPrice:", poolInitialPrice,
        "\n  initialTick:", poolInitialTick
    );

    // 👇 Return pool address
    return { p_a: poolAddress.toString() }
}

create_splash_liquidity_pool_env().catch((e) => console.error("error:", e));