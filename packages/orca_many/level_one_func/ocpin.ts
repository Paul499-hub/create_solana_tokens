import { fetchConcentratedLiquidityPool, openConcentratedPosition, setPayerFromBytes, setRpc, setWhirlpoolsConfig } from "@orca-so/whirlpools";
import { address, createSolanaRpc, type Address, getAddressEncoder, } from "@solana/kit";
import err_missing from "../../_helpers/err_missing";
import { fetchMint } from "@solana-program/token";
import orderMints from "../helpers/orderMints";
import assert from "assert";

// 👇  define main function 
export default async function open_concentrated_pos_in(o_dict:any) {

    // 👇  Initialize a connection to the RPC and read in private key
    const rpc_str = process.env.SOLANA_RPC ?? (()=>{throw new Error('no env.SOLANA_RPC ❌')})();

    // 👇  Initialize secret key from payer/authority wallet
    const wallet_pk = process.env.WALLET_PRIVATE_KEY ?? (()=>{throw new Error('no env.WALLET_PRIVATE_KEY ❌')})();
    const pkArray : number[] = JSON.parse(wallet_pk)
    const pkBytes = new Uint8Array(pkArray); // 👈  returns Uint8Array

    // 👇 Initialize a connection to the RPC and read in private key
    const rpc = createSolanaRpc(rpc_str);

    // 👇 setup orca config 
    await setRpc(rpc_str);
        const orca_net = (process.env.ORCA_CONFIG_NET ??
    (() => {
        throw new Error("no env.ORCA_CONFIG_NET ❌");
    })()) as "solanaMainnet" | "solanaDevnet" | "eclipseMainnet" | "eclipseTestnet";
    await setWhirlpoolsConfig(orca_net);

    const signer = await setPayerFromBytes(new Uint8Array(pkArray));
    console.log('signer:', signer.address);

    // 👇  Initialize secret key from payer/authority wallet
    const custom_token_mint_address = process.env.CUSTOM_TOKEN_MINT_ADDRESS ?? (()=>{throw new Error('evn.CUSTOM_TOKEN_MINT_ADDRESS  ❌') })();
    const pair_target_token_mint_address = process.env.ORCA_PAIR_TARGET ?? (()=>{throw new Error('evn.ORCA_PAIR_TARGET  ❌') })();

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
    
    // 👇 Get existing concentrated pool 
    const tickSpacing = Number(process.env.TICK_SPACING ?? (()=>{throw new Error('no env.TICK_SPACING  ❌')})());
    const whirlpool = await fetchConcentratedLiquidityPool(
        rpc,
        address(tokenAddressA),
        address(tokenAddressB),
        tickSpacing
    );

    //  👇  Get the current price of the pool
    assert(whirlpool.initialized, "whirlpool is not initialized");
    console.log("price:", whirlpool.price);

    // 👇  Set price range, amount of tokens to deposit, and acceptable slippage
    const lowerPrice = 0.002;
    const upperPrice = 0.02;
    //const token_B_ammount = 100n;
    const token_B_ammount = BigInt(process.env.CREATE_LIQUIDITY_TOKEN_B_AMMOUNT ?? (()=>{throw new Error('no env.CREATE_LIQUIDITY_TOKEN_B_AMMOUNT  ❌')})()); //err_missing('env.CREATE_LIQUIDITY_TOKEN_B_AMMOUNT  ❌',o_dict));
    const slippage = 100;  // 100 bps = 1%
    console.log('lower & upper price::', lowerPrice, upperPrice);

    // 👇 Obtain deposit estimation and create a transaction
    const { quote, positionMint, callback: sendTx } = await openConcentratedPosition(
        whirlpool.address,
        {
            tokenB: token_B_ammount,
        },
        lowerPrice,
        upperPrice,
        slippage,
    );

    // 👇 Send the transaction
    const txHash = await sendTx();

    // 👇 Print results
    console.log("Position mint:", positionMint);
    console.log("Quote:");
    console.log("  liquidity amount:", quote.liquidityDelta);
    console.log("  estimated amount of token A to supply without slippage:", Number(quote.tokenEstA) / 10 ** decimalA);
    console.log("  estimated amount of token B to supply without slippage:", Number(quote.tokenEstB) / 10 ** decimalB);
    console.log("  amount of token A to supply if slippage is fully applied:", Number(quote.tokenMaxA) / 10 ** decimalA);
    console.log("  amount of token B to supply if slippage is fully applied:", Number(quote.tokenMaxB) / 10 ** decimalB);
    console.log('TX hash:', txHash);

    return {"pos_mint":positionMint}
}

