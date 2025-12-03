import {
  createKeyPairSignerFromBytes,
} from "@solana/kit";

/**
 * Loads a wallet (KeyPairSigner) from an environment variable. The keypair should be in the same 'array of numbers' format as used by solana-keygen.
 * Reads PRIVATE_KEY field.
 * returns `KeyPairSigner` of The loaded wallet
 */
export function wload(privateKeyString:string){
    try {
        let decodedPrivateKey = Uint8Array.from(JSON.parse(privateKeyString));
        return createKeyPairSignerFromBytes(decodedPrivateKey);
    } catch (error) {
        throw new Error(`Invalid private key in environment variable PRIVATE_KEY !. Expected Uint8Array like [124,...] but got ${privateKeyString}`);
    }
}