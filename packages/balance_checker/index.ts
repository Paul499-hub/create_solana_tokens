import { Connection, PublicKey } from "@solana/web3.js";

// 👇  read input data stream
let o_dict:{state:string, [key:string]:any } = {state:'ok'}

// 👇  read input data stream
let data_chunks='';
process.stdin.on('data', chunk=>data_chunks+=chunk)
process.stdin.on('end', async()=>{
    await main(data_chunks);
    console.log(JSON.stringify(o_dict));
});

// 👇  print ALL SPL Token Program AssociatedTokenAccounts and their balance. 
async function main(data_chunks:string) {
    const data_json = JSON.parse(data_chunks);
    const walletAddress = data_json.wallet_address;
    const conn_string = data_json.conn_str
    const connection = new Connection(conn_string);
    const walletPubkey = new PublicKey(walletAddress);
    const accounts = await connection.getParsedTokenAccountsByOwner(
        walletPubkey,
        { programId: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA") } // SPL Token Program
    );
    if(!accounts){
        return 
    }
    let balance_list: Array<any> = [];
    accounts.value.forEach(({ pubkey, account }) => {
        const info = account.data.parsed.info;
        balance_list.push( { mint: info.mint, ata: pubkey.toBase58(), balance: info.tokenAmount.uiAmount } );
    });
    const solBalance = await connection.getBalance(walletPubkey);
    if (solBalance){balance_list.push( { mint:'SOL', ata:'SOL', balance: solBalance / 1e9 } )}
    if(balance_list){ o_dict.b_list = balance_list };
    return accounts.value;
}




// SOLANA kit version 
// import { Connection, PublicKey } from "@solana/web3.js";
// import { getTokenAccounts } from "@solana/kit";

// const connection = new Connection("https://api.mainnet-beta.solana.com");

// async function getAllTokenAccountsKit(walletAddress) {
//   const walletPubkey = new PublicKey(walletAddress);

//   // kit helper (no need to manually specify token program ID)
//   const accounts = await getTokenAccounts(connection, walletPubkey);

//   accounts.forEach(({ address, mint, amount }) => {
//     console.log("ATA:", address.toBase58());
//     console.log("Mint:", mint.toBase58());
//     console.log("Balance:", amount);
//   });

//   return accounts;
// }