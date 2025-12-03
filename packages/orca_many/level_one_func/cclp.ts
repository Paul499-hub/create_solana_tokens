import { createConcentratedLiquidityPool, setWhirlpoolsConfig, setRpc as setRpcActions, setPayerFromBytes } from "@orca-so/whirlpools";
import { createKeyPairSignerFromBytes, createSolanaRpc, address, type Address } from "@solana/kit";
import { fetchWhirlpool } from "@orca-so/whirlpools-client";
import { sqrtPriceToPrice } from "@orca-so/whirlpools-core";
import { fetchMint } from "@solana-program/token";
import orderMints from "./../helpers/orderMints.ts"
import { setRpc } from "@orca-so/tx-sender";

// 👇  Define main function 
export default async function create_concentrated_liquidity_pool_env() {

    // 👇  Initialize a connection to the RPC and read in private key
    const rpc_str = process.env.SOLANA_RPC ?? (()=>{throw new Error('no env.SOLANA_RPC ❌')})();

    // 👇  Initialize secret key from payer/authority wallet
    const wallet_pk = process.env.WALLET_PRIVATE_KEY ?? (()=>{throw new Error('no env.WALLET_PRIVATE_KEY ❌')})();
    const pkArray : number[] = JSON.parse(wallet_pk)
    const pkBytes = new Uint8Array(pkArray); // 👈  returns Uint8Array

    // 👇  setup connection and other variables
    const rpc = createSolanaRpc(rpc_str);
    await setRpc(rpc_str);
    await setRpcActions(rpc_str);
    await setPayerFromBytes(new Uint8Array(pkArray));
    
    // 👇 setup orca config 
    await setRpc(rpc_str);
        const orca_net = (process.env.ORCA_CONFIG_NET ??
    (() => {
        throw new Error("no env.ORCA_CONFIG_NET ❌  --- must be one of : solanaMainnet | solanaDevnet | eclipseMainnet | eclipseTestnet");
    })()) as "solanaMainnet" | "solanaDevnet" | "eclipseMainnet" | "eclipseTestnet";
    await setWhirlpoolsConfig(orca_net);

    // 👇  Initialize secret key from payer/authority wallet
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

    // 👇 The tick spacing maps to the fee tier of the pool. For more details, see  https://dev.orca.so/Architecture%20Overview/Whirlpool%20Parameters#initialized-feetiers
    const tickSpacing = Number( process.env.TICK_SPACING ?? (()=>{throw new Error('no env.TICK_SPACING  ❌')})() );
    //const tickSpacing = 64;
    let initialPrice = 0.01; // 👈  how much token B will be worth of token_A . If 0.01 -----------> 1 token_A = 0.01 token_B

    // 👇 If cardinally ordered tokenA != MY_CUSTOM_TOKEN, invert the price, so that initial price ALWAYS defines MY_CUSTOM_TOKEN price with respect to tokenB
    if (tokenAddressA!==custom_token_mint_address){
        initialPrice = 1/initialPrice
        console.log(`custom token is in place B`)
    }else{
        console.log(`custom token is in place A`)
    }

    // 👇  Create a new pool
    const { instructions, poolAddress, callback: sendTx } = await createConcentratedLiquidityPool(
        tokenAddressA,
        tokenAddressB,
        tickSpacing,
        initialPrice
    );
    const signature = await sendTx();
    console.log("createPoolTxId:", signature);

    // 👇 Fetch pool data to verify the initial price and tick
    const pool = await fetchWhirlpool(rpc, poolAddress);
    const poolData = pool.data;
    const poolInitialPrice = sqrtPriceToPrice(poolData.sqrtPrice, decimalA, decimalB);
    const poolInitialTick = poolData.tickCurrentIndex;

    // 👇 Print output
    console.log(
        "poolAddress:", poolAddress.toString(),
        "\n  tokenA:", poolData.tokenMintA.toString(),
        "\n  tokenB:", poolData.tokenMintB.toString(),
        "\n  tickSpacing:", poolData.tickSpacing,
        "\n  initialPrice:", poolInitialPrice,
        "\n  initialTick:", poolInitialTick
    );

    return {p_a: poolAddress.toString(), t_s:poolData.tickSpacing }
}

