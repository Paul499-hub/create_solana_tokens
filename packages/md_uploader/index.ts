import err_missing from './../_helpers/err_missing.ts'
import pinataSDK from "@pinata/sdk";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
 
//  👇  get current directory 
const __dirname = path.dirname(fileURLToPath(import.meta.url));

//  👇  .env CHECK + load
const envPath = path.resolve(__dirname, "./../.env") ?? (()=>{ throw new Error('no ./../.env ❌')})();
dotenv.config({path: envPath})

//  👇  create output dict
let o_dict:{state: string, [key: string]:any} = {state:'ok'}

//  👇 Resolve and check the image path
let resolvedImagePath = "❌ not set";
let imageExists = false;
if (process.env.RELATIVE_IMAGE_PATH) {
  resolvedImagePath = path.resolve(process.cwd(), process.env.RELATIVE_IMAGE_PATH); // absolute path
  imageExists = fs.existsSync(resolvedImagePath);
}

// ✅ Safe to print now
o_dict.exist_print = '\n' +
  '==============================\n' +
  '  🪙 Token Configuration\n' +
  '==============================\n' +
    '\n\n  🛠️ [ENV VARS]  🛠️ \n' +
    `  📛 TOKEN_FULL_NAME        = ${process.env.TOKEN_FULL_NAME || "❌ not set"}\n` +
    `  🔣 TOKEN_SYMBOL           = ${process.env.TOKEN_SYMBOL || "❌ not set"}\n` +
   `  🖼️ RELATIVE_IMAGE_PATH    = ${resolvedImagePath} ${imageExists ? "✅ image found!" : "❌ not found"}\n` +
    `  🔑 PINATA_API_KEY         = ${process.env.PINATA_API_KEY || "❌ not set"}\n` +
    `  🗝️ PINATA_SECRET_API_KEY  = ${process.env.PINATA_SECRET_API_KEY || "❌ not set"}\n` +
  '==============================\n'

//  👇  .env load all variables
//const token_full_name = process.env.TOKEN_FULL_NAME ?? (() => { throw new Error('process.env.TOKEN_FULL_NAME is missing ❌'); })();
const token_full_name = process.env.TOKEN_FULL_NAME ?? err_missing('process.env.TOKEN_FULL_NAME is missing ❌', o_dict)
const token_symbol = process.env.TOKEN_SYMBOL ?? err_missing('no env.TOKEN_SYMBOL  ❌', o_dict)
const image_loc = process.env.RELATIVE_IMAGE_PATH ?? err_missing('no RELATIVE_IMAGE_PATH ❌', o_dict)
const pinata_api = process.env.PINATA_API_KEY ?? err_missing('no PINATA_API_KEY ❌', o_dict)
const pinata_api_secret = process.env.PINATA_SECRET_API_KEY ?? err_missing('no PINATA_SECRET_API_KEY ❌', o_dict)
const PinataClient = ((pinataSDK as any).default || pinataSDK) ?? err_missing('no PinataClient ❌', o_dict)
const pinata_conn = new PinataClient(pinata_api, pinata_api_secret) ?? err_missing('no pinata_conn ❌', o_dict)
const relative_img_path = path.resolve(__dirname, image_loc) ?? err_missing('no relative_img_path ❌', o_dict)
const description = process.env.DESCRIPTION ?? err_missing('no env.DESCRIPTION  ❌', o_dict);

//  👇  Upload function
async function uploadMetadataToPinata(tokenName: string, tokenSymbol: string, imagePath: string): Promise<string> {
    // Step 1: Upload the image to Pinata
    const readableStreamForFile = fs.createReadStream(imagePath);
    const imageResult = await pinata_conn.pinFileToIPFS(readableStreamForFile, {
        pinataMetadata: {
            name: tokenName + "_image.png"
        }
    });
    const imageCID = imageResult.IpfsHash;
    const imageURL = `https://gateway.pinata.cloud/ipfs/${imageCID}`;
    // Step 2: Create JSON metadata
    const metadata = {
        name: tokenName,
        symbol: tokenSymbol,
        description: description,
        image: imageURL,
        attributes: [
            { trait_type: "Project", value: "Dev Launch" }
        ]
    };
    // Step 3: Upload JSON metadata to Pinata
    const metadataResult = await pinata_conn.pinJSONToIPFS(metadata, {
        pinataMetadata: {
            name: tokenName + "_metadata.json"
        }
    });
    const metadataCID = metadataResult.IpfsHash;
    const metadataURL = `https://gateway.pinata.cloud/ipfs/${metadataCID}`;
    return metadataURL;
}

// 🛠️  Step 2: Upload metadata name symbol image to pinata for online storage
const meta_url = await uploadMetadataToPinata(token_full_name, token_symbol , relative_img_path ) ?? err_missing('uploadMetadataToPinata returned null  ❌', o_dict);
fs.appendFileSync(envPath, `\nUPLOADED_PINATA_META_URL=${meta_url}`)
o_dict.meta_url = meta_url
console.log(JSON.stringify(o_dict))
