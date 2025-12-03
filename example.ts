
// 👇  ignore typescript errors non-annotated libraries
// @ts-ignore

if (true){ // 👈  READ and load variables from .env  + SAVE 

    import { fileURLToPath } from "url";
    import dotenv from "dotenv";
    import path from "path";
    import fs from "fs";


    //  👇  get current directory 
    const __dirname = path.dirname(fileURLToPath(import.meta.url));

    //  👇  .env CHECK + load
    const envPath = path.resolve(__dirname, "./../.env") ?? (()=>{ throw new Error('no ./../.env ❌')})();
    dotenv.config({path: envPath})

    //  👇  APPEND to .env
    fs.appendFileSync(envPath, `\nSOMETHING=${variable}`)

    
}


if (true){

    //  👇  create output dict
    let o_dict:{state: string, [key: string]:any} = {state:'ok'}

    //  👇  Read input from caller script
    let raw='';
    process.stdin.on('data', chunk=>raw+=chunk);
    process.stdin.on('end', async()=>{
        await main( JSON.parse(raw) )
    })

}

/**

--- LAUNCH 
    # docker build -t devtoken-image .  
    # docker run -it --rm -v ${PWD}:/devtoken -p 4211:4211 devtoken-image bash
    # pnpm execute_chain

"scripts": {"execute": "tsx index.ts"}, // 👈 package.json launch command 
"type": "module",  // 👈 package.json  allows ESM imports ( import * from 'lib' ) 

----- CLEAN DEPENDANCY FILES (refresh)
    rm -rf node_modules 
    rm pnpm-lock.yaml
    pnpm store prune 
    pnpm install

    pnpm --filter whirlpools_lib list --depth 1 <--- SHOW depends on trace

    // https://solana.com/developers/cookbook  <---- Chatgtp but for solana  🔍
 */

