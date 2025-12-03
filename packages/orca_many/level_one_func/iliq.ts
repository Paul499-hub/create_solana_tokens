import { address, type Address } from "@solana/kit";
import { increasePosLiquidity, setPayerFromBytes, setRpc, setWhirlpoolsConfig } from "@orca-so/whirlpools";

import {  createSolanaRpc } from "@solana/kit";
import { fetchMint } from "@solana-program/token";
import orderMints from "./../helpers/orderMints.ts"
//import { setRpc } from "@orca-so/tx-sender";


export default async function increase_liquidity() {

    // 👇  Initialize a connection to the RPC and read in private key
    const rpc_str = process.env.SOLANA_RPC ?? (()=>{throw new Error('no env.SOLANA_RPC ❌')})();

    // 👇  Initialize secret key from payer/authority wallet
    const wallet_pk = process.env.WALLET_PRIVATE_KEY ?? (()=>{throw new Error('no env.WALLET_PRIVATE_KEY ❌')})();
    const pkArray : number[] = JSON.parse(wallet_pk)
    const pkBytes = new Uint8Array(pkArray); // 👈  returns Uint8Array

    // 👇 setup orca config 
    const orca_net = (process.env.ORCA_CONFIG_NET ??
    (() => {
        throw new Error("no env.ORCA_CONFIG_NET ❌");
    })()) as "solanaMainnet" | "solanaDevnet" | "eclipseMainnet" | "eclipseTestnet";
    await setWhirlpoolsConfig(orca_net);

    // 👇  Initialize a connection to the RPC and read in private key
    const pos_mint_str = process.env.POSITION_MINT ?? (()=>{throw new Error('no env.POSITION_MINT ❌')})();
    const positionMint = address(pos_mint_str);
    const signer = await setPayerFromBytes(new Uint8Array(pkArray));
    await setRpc(rpc_str);
    console.log('signer:', signer.address);



    // 👇  setup connection and other variables
    const rpc = createSolanaRpc(rpc_str);
    await setRpc(rpc_str);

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

    // 👇 Read .env and get custom/B token to add to liquidity pool
    const ammount_c = BigInt(process.env.CUSTOM_TOKEN_INCREASE_LIQ_AMMOUNT ?? (()=>{throw new Error('no env.CUSTOM_TOKEN_INCREASE_LIQ_AMMOUNT (small base units)  ❌') })());
    const ammount_trg = BigInt(process.env.TARGET_TOKEN_INCREASE_LIQ_AMMOUNT ?? (()=>{throw new Error('no env.TARGET_TOKEN_INCREASE_LIQ_AMMOUNT (small base units)  ❌') })());

    // 👇 Specify both token liq increase param according to token sorting
     let param;
    if (tokenAddressA.toString()===custom_token_mint_address){
        const ammount_c_full = ammount_c * ( 10n**BigInt(decimalA) )
        const ammount_trg_full = ammount_trg * ( 10n**BigInt(decimalB) )
        
        param = {tokenA: ammount_c}
        //param = {tokenB: ammount_trg}
        //param = {tokenA: ammount_c_full, tokenB: ammount_trg_full}
    }else {
        const ammount_c_full = ammount_c * (10n**BigInt(decimalB))
        const ammount_trg_full = ammount_trg * (10n**BigInt(decimalA))
        
        param = {tokenB: ammount_c}
        //param = {tokenA: ammount_trg}
        //param = {tokenA: ammount_trg_full, tokenB:ammount_c_full}
    }
    
    //param = { liquidity: 100000n } // 👈 Auto calculates both token ammounts 

    // 👇 Create a transaction and obtain deposit estimation
    const { quote, callback: sendTx } = await increasePosLiquidity(
        positionMint,
        param,
        100
    );

    // 👇  Send transaction 
    const txHash = await sendTx();

    // 👇  Print result 
    console.log("Position mint:", positionMint);
    console.log("Quote:");
    console.log("  liquidity amount:", quote.liquidityDelta);
    console.log("  estimated amount of token A to supply without slippage:", quote.tokenEstA);
    console.log("  estimated amount of token B to supply without slippage:", quote.tokenEstB);
    console.log("  amount of token A to supply if slippage is fully applied:", quote.tokenMaxA);
    console.log("  amount of token B to supply if slippage is fully applied:", quote.tokenMaxB);
    console.log('TX hash:', txHash);
}

