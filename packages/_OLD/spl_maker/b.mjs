process.on("unhandledRejection", (reason) => {
  console.error("❌ Unhandled Rejection at:", reason);
});
import { register } from "node:module";
import { pathToFileURL } from "node:url";
register("ts-node/esm", pathToFileURL("./"));
import("./index.ts");
