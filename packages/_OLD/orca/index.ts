import { 
    createSplashPool, 
    setWhirlpoolsConfig, 
    setRpc, 
    setPayerFromBytes,
    increasePosLiquidity,
    openFullRangePosition,
    fetchConcentratedLiquidityPool,
    openConcentratedPosition
 } from '@orca-so/whirlpools';
import { address, createSolanaRpc, getAddressEncoder} from '@solana/kit';
import type { Address } from '@solana/kit';
import bs58 from 'bs58';  
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import assert from "assert";
//  👇 Print script start, configure project_root location, and load .env
console.log('\n\n\n\n\n\n[script_launched]\n')

//  👇  get current directory 
const __dirname = path.dirname(fileURLToPath(import.meta.url));

//  👇  .env CHECK + load
const envPath = path.resolve(__dirname, "./../.env") ?? (()=>{ throw new Error('no ./../.env ❌')})();
dotenv.config({path: envPath})


//  👇  helper 
// This function is implemented in token.ts in the @orca/whirlpools package
function orderMints(mintA: Address, mintB: Address) {
    const encoder = getAddressEncoder();
    const mint1Bytes = new Uint8Array(encoder.encode(mintA));
    const mint2Bytes = new Uint8Array(encoder.encode(mintB));
    return Buffer.compare(mint1Bytes, mint2Bytes) < 0 ? [mintA, mintB] : [mintB, mintA];
}


export default class OrcaManager{
    constructor(){}
    // Set global orca variables for later usage
    async setup( payer_wallet_Uint8Array: string ){
        await setWhirlpoolsConfig('solanaDevnet');
        await setRpc('https://api.devnet.solana.com');
        const pkArray : number[] = JSON.parse(payer_wallet_Uint8Array)
        const pkBytes = new Uint8Array(pkArray); // returns Uint8Array
        await setPayerFromBytes(pkBytes); // 👈  funder wallet globally set   KeyPairSigner<string>
        // Convert to Base58 string
        const privateKeyBase58 = bs58.encode(pkBytes);
        console.log("  ⚠️  Phantom-compatible Base58 private key:", privateKeyBase58);
    }
    // Create concentrated liquidity pool orca
    async create_liquidity_pool_orca(token_mint_one:string, token_mint_two:string, initial_price:number){


        // Initialize a connection to the RPC and read in private key
        const rpc_s = process.env.SOLANA_RPC ?? (()=>{throw new Error('evn.SOLANA_RPC  ❌') })();
        const rpc = createSolanaRpc(rpc_s);
        await setRpc(rpc_s);
        await setRpcActions(rpc_s);

        const pkArray : number[] = JSON.parse(wallet_pk)
        const pkBytes = new Uint8Array(pkArray); // 👈  returns Uint8Array
        await setPayerFromBytes(new Uint8Array(pkBytes));
        await setWhirlpoolsConfig("solanaDevnet");
        const signer = await createKeyPairSignerFromBytes(new Uint8Array(pkBytes));
        console.log('wallet address:', signer.address);

        // Create new token mints. Note that the in a more realistic scenario,
        // the mints are generated beforehand.
        const newTokenPubkeys = await Promise.all([
            createNewTokenMint(rpc, signer, signer.address, signer.address, 9),
            createNewTokenMint(rpc, signer, signer.address, signer.address, 6),
        ]);

        // Token A and Token B Mint has to be cardinally ordered
        // For example, SOL/USDC can be created, but USDC/SOL cannot be created
        const [tokenAddressA, tokenAddressB] = orderMints(newTokenPubkeys[0], newTokenPubkeys[1]);

        // Fetch token mint infos
        const tokenA = await fetchMint(rpc, tokenAddressA);
        const tokenB = await fetchMint(rpc, tokenAddressB);
        const decimalA = tokenA.data.decimals;
        const decimalB = tokenB.data.decimals;
        console.log("tokenA:", tokenAddressA, "decimalA:", decimalA);
        console.log("tokenB:", tokenAddressB, "decimalB:", decimalB);

        // The tick spacing maps to the fee tier of the pool. For more details, see
        // https://dev.orca.so/Architecture%20Overview/Whirlpool%20Parameters#initialized-feetiers
        const tickSpacing = 64;
        const initialPrice = 0.01;

        // Create a new pool
        const { instructions, poolAddress, callback: sendTx } = await createConcentratedLiquidityPool(
            tokenAddressA,
            tokenAddressB,
            tickSpacing,
            initialPrice
        );

        const signature = await sendTx();
        console.log("createPoolTxId:", signature);

        // Fetch pool data to verify the initial price and tick
        const pool = await fetchWhirlpool(rpc, poolAddress);
        const poolData = pool.data;
        const poolInitialPrice = sqrtPriceToPrice(poolData.sqrtPrice, decimalA, decimalB);
        const poolInitialTick = poolData.tickCurrentIndex;

        console.log(
            "poolAddress:", poolAddress.toString(),
            "\n  tokenA:", poolData.tokenMintA.toString(),
            "\n  tokenB:", poolData.tokenMintB.toString(),
            "\n  tickSpacing:", poolData.tickSpacing,
            "\n  initialPrice:", poolInitialPrice,
            "\n  initialTick:", poolInitialTick
        );



    }
 

    async open_position( rpc_str:string , payer:any, custom_token_mint_address:string, decimals:number , pair_target_token_mint_address:string ){
        // Initialize a connection to the RPC and read in private key
        const rpc = createSolanaRpc(rpc_str);
        await setRpc(rpc_str);
        await setWhirlpoolsConfig("solanaDevnet");
        const signer = payer;
        console.log('signer:', signer.address);

        // Token definition
        // devToken specification
        // https://everlastingsong.github.io/nebula/
        const devSAMO = { mint: address(custom_token_mint_address), decimals: decimals };
        const devUSDC = { mint: address(pair_target_token_mint_address), decimals: 9 }; // 9 for SOL 

        // Get devSAMO/devUSDC whirlpool
        const tickSpacing = 1;
        const whirlpool = await fetchConcentratedLiquidityPool(
            rpc,
            devUSDC.mint,
            devSAMO.mint,
            tickSpacing
        );

        // Get the current price of the pool
        assert(whirlpool.initialized, "whirlpool is not initialized");
        console.log("price:", whirlpool.price);

        // Set price range, amount of tokens to deposit, and acceptable slippage
        const lowerPrice = 0.005;
        const upperPrice = 0.02;
        const devUsdcAmount = 1_000_000n;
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
        console.log("  estimated amount of devSAMO to supply without slippage:", Number(quote.tokenEstA) / 10 ** devSAMO.decimals);
        console.log("  estimated amount of devUSDC to supply without slippage:", Number(quote.tokenEstB) / 10 ** devUSDC.decimals);
        console.log("  amount of devSAMO to supply if slippage is fully applied:", Number(quote.tokenMaxA) / 10 ** devSAMO.decimals);
        console.log("  amount of tokenB to supply if slippage is fully applied:", Number(quote.tokenMaxB) / 10 ** devUSDC.decimals);
        console.log('TX hash:', txHash);
    }


}

// 👇 load .evn variables
const wallet_pk = process.env.WALLET_PRIVATE_KEY ?? (()=>{throw new Error('evn.WALLET_PRIVATE_KEY  ❌') })();
const custom_token_mint_address = process.env.CUSTOM_TOKEN_MINT_ADDRESS ?? (()=>{throw new Error('evn.CUSTOM_TOKEN_MINT_ADDRESS  ❌') })();
const pair_target_token_mint_address = process.env.ORCA_PAIR_TARGET ?? (()=>{throw new Error('evn.ORCA_PAIR_TARGET  ❌') })();
const decimals = Number(process.env.DECIMALS ?? (()=>{throw new Error('evn.DECIMALS  ❌') })());
const rpc_s = process.env.SOLANA_RPC ?? (()=>{throw new Error('evn.SOLANA_RPC  ❌') })();

const pkArray : number[] = JSON.parse(wallet_pk)
const pkBytes = new Uint8Array(pkArray); // returns Uint8Array
const payer = await setPayerFromBytes(pkBytes); // 👈  funder wallet globally set

// 👇 variable setup/logic 
let ORCA_MANAGER = new OrcaManager()

// 👇 Setup orca connection
await ORCA_MANAGER.setup(wallet_pk)

// ⚡  Step 8 : Create liquidity pool // https://dev.orca.so/SDKs/Whirlpool%20Management/Create%20Pool/  <--- CHECK OUT CONCENTRATED LIQUIDITY POOLS IN FUTURE
if (0){ 
    const poolAddress = await ORCA_MANAGER.create_liquidity_pool_orca( custom_token_mint_address, pair_target_token_mint_address, 0.0005 );
    fs.appendFileSync(envPath, `\nORCA_POOL_ADDRESS=${poolAddress}`)
};
    
// ⚡  Step 9: Mint (Put some paired value token int your account so we can pair it with 1billion (or whatever number you set in mint_n_tokens_to_account ) custom tokens)
    // https://spl-token-faucet.com/?token-name=USDC // Use this instead to send USDC to your wallet for devnet
    // Enable devnet --> profile icon -> gear -> Developer Settings -> Testnet Mode
    // Save token's mint address from the site : Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr

// ⚡  Step 10: Add liquidity to pool
if (1){ // programAddress: TOKEN_PROGRAM_ADDRESS 👈  your SPL token must use OLD program address because orca does not support new just yet.
    const pool_address = process.env.ORCA_POOL_ADDRESS ?? (()=>{throw new Error('evn.PRIVATE_KEY  ❌') })();
    await ORCA_MANAGER.open_position( rpc_s, payer, custom_token_mint_address, decimals, pair_target_token_mint_address )
} //  https://github.com/orca-so/whirlpools-sdk-tutorial-kit/blob/main/src/EN/112_create_splashpool.ts   👈   ORCA HELPERS (very usefull)
















    // // Create liquidity pool (Splash)
    // async create_liquidity_pool_orca(token_mint_one:string, token_mint_two:string, initial_price:number): Promise<Address>{        
    //     let tokenMintOne = address(token_mint_one);
    //     let tokenMintTwo = address(token_mint_two); 
    //     // If toBuffer() is available:
    //     const bytesOne = bs58.decode(tokenMintOne.toString());
    //     const bytesTwo = bs58.decode(tokenMintTwo.toString());
    //     if (Buffer.compare(bytesOne, bytesTwo) > 0) {
    //         // Swap if not in canonical order
    //         [tokenMintOne, tokenMintTwo] = [tokenMintTwo, tokenMintOne];
    //     }
    //     // Create pool instruction
    //     const { poolAddress, instructions, initializationCost, callback: sendTx } = await createSplashPool(
    //         tokenMintOne,
    //         tokenMintTwo,
    //         initial_price
    //     );
    //     // Use the callback to submit the transaction
    //     const txId = await sendTx();
    //     console.log(`  ${poolAddress}  👈  Pool Address` );
    //     console.log(`  ${initializationCost} lamports   👈  Initialization Cost`);
    //     console.log(`  ${txId}  👈  Transaction ID`);
    //     return poolAddress
    // }


