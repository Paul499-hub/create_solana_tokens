import {  generateKeyPairSigner, address, AccountRole, createSolanaRpc, getSignatureFromTransaction, FullySignedTransaction, TransactionWithBlockhashLifetime,
    createTransactionMessage, appendTransactionMessageInstructions, setTransactionMessageFeePayerSigner,
  signTransactionMessageWithSigners, sendAndConfirmTransactionFactory, pipe, setTransactionMessageLifetimeUsingBlockhash, Commitment
} from "@solana/kit";
import type { createSolanaRpcFromTransport, 
    KeyPairSigner,
    Address,
    Instruction, AccountMeta, 
    TransactionMessageWithinSizeLimit
} from "@solana/kit";
import { getCreateAccountInstruction, getTransferSolInstruction } from "@solana-program/system";
import { getInitializeMint2Instruction, TOKEN_PROGRAM_ADDRESS } from "@solana-program/token";
import { buildAndSendTransaction } from "@orca-so/tx-sender";
// OLD-ish
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults'
import { createMetadataAccountV3 } from '@metaplex-foundation/mpl-token-metadata'
import type {CreateMetadataAccountV3InstructionAccounts, CreateMetadataAccountV3InstructionArgs } from '@metaplex-foundation/mpl-token-metadata'
import {  PublicKey,  } from '@solana/web3.js';
import { fromWeb3JsPublicKey } from '@metaplex-foundation/umi-web3js-adapters'
import { publicKey } from "@metaplex-foundation/umi";
import type { Signer, Transaction as UmiTx } from "@metaplex-foundation/umi";
// Metaplex Token Metadata Program ID
const TOKEN_METADATA_PROGRAM_ID = new PublicKey(
  "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s"
);


// Define client creation  
import { Rpc, RpcSubscriptions, SolanaRpcApi, SolanaRpcSubscriptionsApi } from '@solana/kit';

import {
  TransactionSigner,
  MessageSigner,
} from '@solana/kit';

// Factory for estimateAndSetComputeUnitLimit
const estimateAndSetComputeUnitLimitFactory = {} as unknown as (
  ...params: any
) => <T>(transactionMessage: T) => Promise<T>;

export type Client = {
    estimateAndSetComputeUnitLimit: ReturnType<typeof estimateAndSetComputeUnitLimitFactory>;
    rpc: Rpc<SolanaRpcApi>;
    rpcSubscriptions: RpcSubscriptions<SolanaRpcSubscriptionsApi>;
    wallet: TransactionSigner & MessageSigner;
};
import { createSolanaRpcSubscriptions } from '@solana/kit';
import { assertIsSendableTransaction } from '@solana/kit';

//  Create a helper to instantiate the client
let client: Client | undefined;
export async function createClient(): Promise<Client> {
  if (!client) {
    // You need to implement or obtain your wallet here
    const wallet = {} as TransactionSigner & MessageSigner;
    //const rpc = createSolanaRpc('http://127.0.0.1:8899');  // -------------------- 👈  !!! IMPORTANT  this is currently only hardcoded 
    //const rpcSubscriptions = createSolanaRpcSubscriptions('ws://127.0.0.1:8900'); // -------------------- 👈  !!! IMPORTANT  this is currently only hardcoded 
    const rpc = createSolanaRpc('https://api.devnet.solana.com'); // -------------------- 👈  !!! IMPORTANT  this is currently only hardcoded
    const rpcSubscriptions = createSolanaRpcSubscriptions('wss://api.devnet.solana.com'); // -------------------- 👈  !!! IMPORTANT  this is currently only hardcoded 
    const estimateAndSetComputeUnitLimit = estimateAndSetComputeUnitLimitFactory({ rpc }); 
    client = {
      estimateAndSetComputeUnitLimit,
      rpc,
      rpcSubscriptions,
      wallet,
    };
  }
  return client;
}

async function send_that_sh(instructions:any){ // <---------------------------------------- SEND TRANSACTION FUNCTION 

    //await send_that_sh([createAccountIx, initializeMintIx, kitMetadataIx]);
    const client = await createClient();
    // Build the transaction message
    const { value: latestBlockhash } = await client.rpc.getLatestBlockhash().send();
    const transactionMessage = await pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageFeePayerSigner(client.wallet, tx),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
    (tx) => appendTransactionMessageInstructions(
        instructions // <----- [createAccountIx, initializeMintIx, kitMetadataIx]
        ,tx
    ),
    (tx) => client.estimateAndSetComputeUnitLimit(tx)
    );
    // Sign transaction message 
    const transaction = await signTransactionMessageWithSigners(transactionMessage);
    //  Ensure the transaction is sendable
    assertIsSendableTransaction(transaction);
    // Send the transaction
    const sendAndConfirmTransaction = sendAndConfirmTransactionFactory({ rpc:client.rpc, rpcSubscriptions: client.rpcSubscriptions });
    await sendAndConfirmTransaction(transaction, { commitment: 'confirmed' });
}

// create token mint 
export default async function createTokenMintbullshit(
                                                network:string,
                                                mintAuthority: KeyPairSigner,
                                                decimals: number,
                                                name: string,
                                                symbol: string,
                                                uri: string,
                                                additionalMetadata?: Record<string, string> | Map<string, string>
                                            ): Promise<Address | string>{
    console.log("🚀 Using my own bullshit !  ProgramAddress: TOKEN_PROGRAM_ADDRESS (Orca-compatible) (bridged MexaplexUmi solanaWeb3/kit) <-- crackhead solution");   
    console.log("network:", network);
    console.log("mintAuthority:", mintAuthority);
    console.log("decimals:", decimals);
    console.log("name:", name);
    console.log("symbol:", symbol);
    console.log("uri:", uri);

    // === 1️⃣ Create SPL Mint Account ===
    const rpc = createSolanaRpc(network)
    const signer = mintAuthority;
    const keypair = await generateKeyPairSigner();
    const mintLen = 82;
    const lamports = await rpc.getMinimumBalanceForRentExemption(BigInt(mintLen)).send();
    const createAccountIx = getCreateAccountInstruction({
        payer: signer,
        newAccount: keypair,
        lamports,
        space: mintLen,
        programAddress: TOKEN_PROGRAM_ADDRESS,
    });
    const initializeMintIx = getInitializeMint2Instruction({
        mint: keypair.address,
        decimals,
        mintAuthority: signer.address,
        freezeAuthority: signer.address,
    });

    // === 2️⃣ Derive Metadata PDA ===
    const [metadataPda, metadataBump] = PublicKey.findProgramAddressSync(
        [
        Buffer.from("metadata"),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        new PublicKey(keypair.address).toBuffer(),
        ],
        TOKEN_METADATA_PROGRAM_ID
    );
    // Note if doesnt work: plan b.
    // Yes, if you downgrade to an older version of the Metaplex Token Metadata JS SDK (pre-Umi), you can use the classic web3.js-based approach (e.g., createCreateMetadataAccountV3Instruction) 
    // to build the metadata instruction. This method is much simpler and integrates directly with web3.js and Solana Kit, avoiding the complexity of bridging between Umi and non-Umi instructions.
    
    // === 3️⃣ Build Metadata Instruction using Umi ===
    const umi = createUmi(network);
    const mintUmi = publicKey(new PublicKey(keypair.address.toString()));
    function wrapKeyPairSignerForUmi(signer: KeyPairSigner): Signer {
        return {
        publicKey: publicKey(new PublicKey(signer.address.toString())),
        signTransaction: async (tx: UmiTx): Promise<UmiTx> => {
            // no-op: Solana Kit handles signing later
            return tx;
        },
        signAllTransactions: async (txs: UmiTx[]): Promise<UmiTx[]> => txs,
        signMessage: async (msg: Uint8Array): Promise<Uint8Array> => msg,
        };
    }
    const umiSigner = wrapKeyPairSignerForUmi(signer);
    const metadataAccounts: CreateMetadataAccountV3InstructionAccounts = {
        metadata: fromWeb3JsPublicKey(metadataPda),
        mint: mintUmi,
        payer: umiSigner,
        mintAuthority: umiSigner,
        updateAuthority: umiSigner,
    };
    const metadataArgs: CreateMetadataAccountV3InstructionArgs = {
        data: {
        name,
        symbol,
        uri,
        sellerFeeBasisPoints: 0,
        collection: null,
        creators: [
            { address: umiSigner.publicKey, verified: true, share: 100 }
        ],
        uses: null,
        },
        isMutable: true,
        collectionDetails: null,
    };
    const metadataBuilder = createMetadataAccountV3(umi, { ...metadataAccounts, ...metadataArgs });
    const metadataIx = metadataBuilder.getInstructions()[0];
    if(!metadataIx){
        console.log('metadataIx is empty... returning...')
        return 'error'
    }
    metadataIx.keys = metadataIx.keys.map(key => ({ ...key }));
    // Convert Umi keys to Kit AccountMeta
    function toKitAccount(key: { pubkey: PublicKey; isSigner: boolean; isWritable: boolean }): AccountMeta {
        let role: AccountRole;
        if (key.isSigner && key.isWritable) role = AccountRole.WRITABLE_SIGNER;
        else if (key.isSigner && !key.isWritable) role = AccountRole.READONLY_SIGNER;
        else if (!key.isSigner && key.isWritable) role = AccountRole.WRITABLE;
        else role = AccountRole.READONLY;
        return {
        address: address(key.pubkey.toBase58()), // Kit Address
        role,
        };
    }
    // Convert all keys
    const kitAccounts: AccountMeta[] = metadataIx.keys.map((k) =>
        toKitAccount({
        pubkey: new PublicKey(k.pubkey.toString()), // convert Umi public key to standard web3 PublicKey
        isSigner: k.isSigner,
        isWritable: k.isWritable,
        })
    );
    // Create Kit Instruction
    const kitMetadataIx: Instruction<string, typeof kitAccounts> = {
        programAddress: address(TOKEN_METADATA_PROGRAM_ID.toBase58()), // Kit Address
        accounts: kitAccounts,
        data: metadataIx.data, // Uint8Array
    };

    // === 4️⃣ Send Transaction ===
    //await buildAndSendTransaction([createAccountIx, initializeMintIx, kitMetadataIx], signer); // imported from "@orca-so/tx-sender";
    await send_that_sh([createAccountIx, initializeMintIx, kitMetadataIx]); // -------------------- 👈  !!! IMPORTANT  this is currently has hardcoded rpc, rpcSubscriptions 

    // === 5️⃣ Return Mint Address ===
    return keypair.address;
};














// if (false){ // CHAT GTP ATTEMPT <-- THE RETARD

//     export async function sendTransaction(
//                                             rpcUrl: string,
//                                             instructions: Instruction[],
//                                             signer: KeyPairSigner
//                                             ): Promise<string> {
//         const rpc = createSolanaRpc(rpcUrl);
//         // 2️⃣ Create RPC subscriptions (can be "empty" if you don't need actual subscriptions)
//         const rpcSubscriptions = createRpcSubscriptions(rpc);
//         const sendAndConfirmTransaction = sendAndConfirmTransactionFactory({rpc});

//         // Build transaction message
//         let txMsg = appendTransactionMessageInstructions( // 3️⃣ Append instructions
//         instructions,
//         setTransactionMessageFeePayerSigner(signer, createTransactionMessage({ version: 0 })) // 1️⃣ Build base transaction message + 2️⃣ Attach fee payer
//         );

//         // 4️⃣ Sign the message
//         const signedTx = await signTransactionMessageWithSigners(txMsg); // now TS knows signers are included

//         // 5️⃣ Send & confirm
//         const sig = await sendAndConfirmTransaction(signedTx, { commitment: "confirmed" });

//         console.log(`Transaction sent: https://explorer.solana.com/tx/${sig}?cluster=devnet`);
//         return sig;
//     }

// }


// // Worst case scenario - plan c:  steal package.json from solana kit, install, try to run additional metaplex ;/ . Not sure though a lot of shit might clash there 
// if (false){ // SOLANA KITE VERSION ATTEMPT -- fails because of different sub-dependencies... 
//     export const sendTransactionFromInstructionsFactory = (
//     rpc: ReturnType<typeof createSolanaRpcFromTransport>,
//     needsPriorityFees: boolean,
//     supportsGetPriorityFeeEstimate: boolean,
//     enableClientSideRetries: boolean,
//     sendAndConfirmTransaction: ReturnType<typeof sendAndConfirmTransactionFactory>,
//     ) => {
//     const sendTransactionFromInstructions = async ({
//                                                     feePayer,
//                                                     instructions,
//                                                     commitment = "confirmed",
//                                                     skipPreflight = true,
//                                                     maximumClientSideRetries = enableClientSideRetries ? DEFAULT_TRANSACTION_RETRIES : 0,
//                                                     abortSignal = null,
//                                                     }: {
//                                                     feePayer: KeyPairSigner;
//                                                     instructions: Array<Instruction>;
//                                                     commitment?: Commitment;
//                                                     skipPreflight?: boolean;
//                                                     maximumClientSideRetries?: number;
//                                                     abortSignal?: AbortSignal | null;
//                                                 }) => {
//         const { value: latestBlockhash } = await rpc.getLatestBlockhash().send({ abortSignal });
//         console.log('-- 🚀 --  [sendTransactionFromInstructions function] ')
//         let transactionMessage = pipe(
//         createTransactionMessage({ version: 0 }),
//         (message) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, message),
//         (message) => setTransactionMessageFeePayerSigner(feePayer, message),
//         (message) => appendTransactionMessageInstructions(instructions, message),
//         );

//         if (needsPriorityFees) {
//         const [priorityFeeEstimate, computeUnitEstimate] = await Promise.all([
//             getPriorityFeeEstimate(rpc, supportsGetPriorityFeeEstimate, transactionMessage, abortSignal),
//             getComputeUnitEstimate(rpc, transactionMessage, abortSignal),
//         ]);

//         const setComputeUnitPriceInstruction = getSetComputeUnitPriceInstruction({
//             microLamports: BigInt(priorityFeeEstimate),
//         });

//         const setComputeUnitLimitInstruction = getSetComputeUnitLimitInstruction({
//             units: Math.ceil(computeUnitEstimate * 1.1),
//         });

//         transactionMessage = appendTransactionMessageInstructions(
//             [setComputeUnitPriceInstruction, setComputeUnitLimitInstruction],
//             transactionMessage,
//         );
//         }

//         const signedTransaction = await signTransactionMessageWithSigners(transactionMessage);

//         const signature = getSignatureFromTransaction(signedTransaction);

//         try {
//         if (maximumClientSideRetries) {
//             await sendTransactionWithRetries(sendAndConfirmTransaction, signedTransaction, {
//             maximumClientSideRetries,
//             abortSignal,
//             commitment,
//             });
//         } else {
//             await sendAndConfirmTransaction(signedTransaction, {
//             commitment,
//             skipPreflight,
//             });
//         }
//         } catch (thrownObject) {
//         const error = thrownObject as ErrorWithTransaction;

//         const transaction = await rpc
//             .getTransaction(signature, {
//             commitment,
//             maxSupportedTransactionVersion: 0,
//             })
//             .send();

//         error.transaction = transaction;

//         // If we have a custom program error, try to find a better error message in the logs
//         // TODO: honestly this should be fixed upstream in @solana/kit
//         if (error.message.includes("custom program error") && transaction.meta?.logMessages) {
//             const betterMessage = getErrorMessageFromLogs(transaction.meta.logMessages);
//             if (betterMessage) {
//             error.message = betterMessage;
//             }
//         }

//         throw error;
//         }

//         return signature;
//     };
//     return sendTransactionFromInstructions;
//     };

//     export const DEFAULT_TRANSACTION_RETRIES = 4; 
//     export const SECONDS = 1_000;
//     export const DEFAULT_TRANSACTION_TIMEOUT = 15 * SECONDS;

//     export const sendTransactionWithRetries = async (
//     sendAndConfirmTransaction: ReturnType<typeof sendAndConfirmTransactionFactory>,
//     transaction: FullySignedTransaction & TransactionWithBlockhashLifetime,
//     options: {
//         maximumClientSideRetries: number;
//         abortSignal: AbortSignal | null;
//         commitment: Commitment;
//     } = {
//         maximumClientSideRetries: DEFAULT_TRANSACTION_RETRIES,
//         abortSignal: null,
//         commitment: "confirmed",
//     },
//     ) => {
//     let retriesLeft = options.maximumClientSideRetries;

//     const transactionOptions = {
//         // TODO: web3.js wants explicit undefineds. Fix upstream.
//         abortSignal: options.abortSignal || undefined,
//         commitment: options.commitment,
//         // This is the server-side retries and should always be 0.
//         // We will do retries here on the client.
//         // See https://docs.helius.dev/solana-rpc-nodes/sending-transactions-on-solana#sending-transactions-without-the-sdk
//         maxRetries: 0n,
//     };

//     while (retriesLeft) {
//         try {
//         const txPromise = sendAndConfirmTransaction(transaction, transactionOptions);
//         await getAbortablePromise(txPromise, AbortSignal.timeout(DEFAULT_TRANSACTION_TIMEOUT));
//         break;
//         } catch (error) {
//         if (error instanceof DOMException && error.name === "TimeoutError") {
//             // timeout error happens if the transaction is not confirmed in DEFAULT_TRANSACTION_TIMEOUT
//             // we can retry until we run out of retries
//             console.debug("Transaction not confirmed, retrying...");
//         } else if (isSolanaError(error, SOLANA_ERROR__TRANSACTION_ERROR__ALREADY_PROCESSED)) {
//             // race condition where the transaction is processed between throwing the
//             // `TimeoutError` and our next retry
//             break;
//         } else {
//             throw error;
//         }
//         } finally {
//         retriesLeft--;
//         }
//     }
//     };



// }
