import { fileURLToPath } from "url";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
export {}

console.log(' Orchestrator started...') 

//  👇  get current directory 
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CURRENT_USDC_PRICE = 239 //1 SOL
let old_balances={};


//  👇  .env CHECK + load
const envPath = path.resolve(__dirname, "./packages/.env") ?? (()=>{ throw new Error('no ./../.env ❌')})();
dotenv.config({path: envPath})

// 👇 invoke script + get output
async function invoke(target:string, input_dict?:any):Promise<any> {
    console.log(
    '\n\n\n\n' +
    '==============================\n' +
    `  🚀 [${target}]\n` +
    `--- ---------------input dict  👉   ${JSON.stringify(input_dict)}`
    );

    // 👇  lazy import to avoid Error [ERR_PACKAGE_PATH_NOT_EXPORTED]
    const { execa } = await import("execa");

    if (!input_dict){input_dict={}}
    // 👇  run the package + pass in data to stdin
    const subprocess = execa('pnpm', ['--silent', '--filter', target, 'execute'], {
    input: JSON.stringify(input_dict)
    });
    const { stdout } = await subprocess;
    console.log(`<raw stdout>\n${stdout}\n<raw stdout/>`);

    // 👇  parse the JSON output
    let result={state:'failed'};
    result = extract_o(stdout);

    // 👇  stop main script execution if dict returned from inner script does not contain 'ok'
    if (result.state != 'ok'){ 
    console.log(result);
        throw new Error('❌ inner script did not return ok.')
    }

    // 👇 return 
    return result
}

// 👇 extract any depth dict with key 'state' from text. ONLY SINGLE VALID DICT ALLOWED
function extract(text:string){

    if (!text || text.length<5){
        throw new Error(`❌  text too short: ${text}`)
    }
    let id_state = text.indexOf('state"')
    let id_first_br;
    let depth;
    if (id_state == -1){throw new Error("❌  didn't find 'state' with '{' before it.")} // 👈 didn't find 'state' 

    // 👇 go left i-- from id_state unit we match '{' and save it's index
    for (let i = id_state; i>=0; i--){
        if(text[i]=='{'){
            id_first_br = i;
            break;
        }
    }
    if ( (id_first_br===undefined && id_state != -1) ){ // 👈 didn't find '{' before state, but FOUND 'state'. OR state in VALUE
        //throw new Error("❌  didn't find opening { before 'state'")
        return extract(text.slice(id_state+5, text.length)) // 👈 Try another search with shortened string wihtout the first 'state'
    } 

    // 👇  set depth to 1 (cause we found '{') 
    depth=1;

    // 👇  iterate right (i++), if '{' found depth+=1 , if '}' found depth -=1 . End iteration at depth 0
    for(let i = id_state; i<text.length; i++ ){
        let c=text[i]
        if (c=='{'){
            depth+=1;
        } else if (c=='}'){
            depth-=1;
        }
        if (depth==0 ){
            return text.slice(id_first_br, i+1)
        }
    };
    throw new Error('❌  closing brace missing...')
};
function extract_o(text:string){
    const extracted = extract(text);
    let parsed
    try {
        parsed = JSON.parse(extracted);  
        if (!('state' in parsed )){throw new Error('❌  state key not found')}      
    } catch (err) {
        console.error("❌  Failed to parse JSON from expose_wallet_pk:", text);
        throw err;
    }
    return parsed
}

//  👇  show and compare each SPL Token ammount + SOL and compute changes
async function compare_all_balances(){


    const w_a = process.env.WALLET_SOLANA_ADDRESS ?? (()=>{throw new Error('no env.WALLET_SOLANA_ADDRESS  ❌')})();
    const c_s = process.env.SOLANA_RPC ?? (()=>{throw new Error('no env.SOLANA_RPC  ❌')})();
    const res = await invoke('balance_checker', {wallet_address:w_a, conn_str:c_s } )

    //console.log('recieved res b_list', res.b_list); // 👈  new balance values
  
    // 👇 if old balances exist - compare, if not, write.
    if (!old_balances || Object.keys(old_balances).length === 0 ){
        console.log('------ Old_balances DO NOT exist');
        //old_balances = JSON.parse(JSON.stringify(res.b_list)); // 👈  Deep copy to new memory address
        res.b_list.forEach((li:any)=>{
            const {mint, ata, balance } = li
            console.log('----------------------------------');
            console.log("ATA  👉", ata);
            console.log("Mint  👉", mint);
            console.log("\n       Balance    💰 ", balance);
            // @ts-ignore
            old_balances[mint] = {ata:ata, balance:balance}; // 👈  Store for lookup
        })
    }else{
        console.log('------ Old_balances exist. Comparing...');
        // 👇  compare old balances with new and display changes. 
        res.b_list.forEach((li:any)=>{
            const {mint, ata, balance } = li
            //@ts-ignore
            if (old_balances[mint]){
                //@ts-ignore
                const {ata:ata_old, balance:balance_old} = old_balances[mint]; 
                const balance_diff = (balance - balance_old)
                const diff_in_USDC = balance_diff * CURRENT_USDC_PRICE
                console.log('----------------------------------');
                console.log("ATA  👉", ata);
                console.log("Mint  👉", mint);
                console.log(`\n       Balance    💰 ( ${balance_diff.toFixed(4)} SOL | $ ${diff_in_USDC.toFixed(2)} USD )`, balance);
            }else {
                console.log('---------------- NEW ------------------');
                console.log("ATA  👉", ata);
                console.log("Mint  👉", mint);
                console.log(`\n       Balance    💰 `, balance);
            }
            //@ts-ignore
            old_balances[mint] = {ata:ata, balance:balance}; // 👈  Update for lookup
        })
    }


}











// 👇 pre-store data into dict for price change comparrison
await compare_all_balances()

// 👇 Create new wallet 
if(0){
    const res = await invoke('wallet_generator');
    // 🖨️ Print the payer wallet public key
    console.log(
    '\n' +
    '--------------------------------\n' +
    `  💳 Payer Wallet: ${(res as any).wallet_address}\n` +
    '--------------------------------\n'
    );
}

// 👇 Show wallet private key for phantom wallet 
if (0){
    const res = await invoke('expose_wallet_pk')
    console.log((res as any).key_print)
}

// 👇 Upload metadata to pinata server 
if(1){
    const res = await invoke('md_uploader');
    console.log("Uploaded metadata JSON to Pinata:", (res as any).meta_url, '  👈');
}

// 👇 Airdrop SOL into your account (for fees and for mint pair)
if (1){
    const res = await invoke('sol_airdropper');
    console.log((res as any).airdrop_print);
    console.log((res as any).trans_sig);
}
// 👇 ORR YOU CAN AIRDROP WITH THIS 
    // https://spl-token-faucet.com/?token-name=USDC // Use this instead to send USDC to your wallet for devnet
    // Enable devnet --> profile icon -> gear -> Developer Settings -> Testnet Mode
    // Save token's mint address from the site : Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr

// 👇 Create SPL token with specified metadata
if(1){
    const res = await invoke('spl_token_program');
    console.log(`  ${(res as any).new_token_mint_address}  👈  created new token mint address `);
    await compare_all_balances()
}

// 👇 Mint custom token into your wallet 
if (1){
    const res = await invoke('token_minter_classic')
    console.log( (res as any).ata_print )
    console.log( (res as any).minted_print )
    await compare_all_balances()
}

// 👇 Create liquidity pool
if(1){
    const res = await invoke('orca_many', {'orca_path':'create_concentrated_liquidity_pool_env'} )
    await compare_all_balances()
}

// 👇 Open position + add minimal liquidity 
if(1){
    const res = await invoke('orca_many', {'orca_path':'open_concentrated_pos_in'} )
    await compare_all_balances()
}

// 👇 ADD liquidity to pool 
if(1){
    //const res = await invoke('orca_many', {'orca_path':'increase_liquidity'} )  // increase_liquidity2
    const res = await invoke('orca_many', {'orca_path':'increase_liquidity'} )
    await compare_all_balances()
}

// 👇 Show pool price 
if(0){
    const res = await invoke('orca_many', {'orca_path':'get_price_all_pools_by_pair'} ) 
}




// -0.03965 SOL. 239.10 USD per 1 SOL   




















// await invoke('md_uploader');
//await invoke('');


//   // Pass result to package2 (via env var or stdin)
//   const { stdout: result2 } = await execa("pnpm", [
//     "--filter",
//     "package2",
//     "execute"
//   ], {
//     env: { PACKAGE1_RESULT: result1 }
//   });
//   console.log("Result from package2:", result2);

//   and so on...


// run().catch(err => {
//   console.error(err);
//   process.exit(1);
// });









// async function invoke(target:string) {
//     const { execa } = await import("execa");

    
//     const subprocess = execa("pnpm", ["--filter", target, "execute"]);
//     // Pipe child stdout/stderr directly to parent
//     subprocess.stdout?.pipe(process.stdout);
//     subprocess.stderr?.pipe(process.stderr);
    
//     let output = "";
//     // Capture stdout while piping
//     subprocess.stdout?.on("data", (chunk: Buffer | string) => {
//         process.stdout.write(chunk); // live stream
//         output += chunk.toString();  // accumulate
//     });

//     subprocess.stderr?.on("data", (chunk: Buffer | string) => {
//         process.stderr.write(chunk); // live stream
//     });

//     await subprocess; // wait for exit

//     console.log('-------OUTPUT:',output)
//     return output;     // return accumulated stdout
// }




// const subprocess = execa("pnpm",[ "--filter", "expose_wallet_pk", 'exec', "tsx", "index.ts"],
// {
//     stdin: "pipe",
// });
// subprocess.stdin!.write(JSON.stringify({'data':[1,2,3]}));
// subprocess.stdin!.end();
