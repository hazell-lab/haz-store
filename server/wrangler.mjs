// runs wrangler with its temporary files inside the project.
// on some windows computers cloudflare's local server is not allowed to use the system's temp folder
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const temp = fileURLToPath(new URL("../.wrangler/tmp", import.meta.url));
const wrangler = fileURLToPath(new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url));
mkdirSync(temp, { recursive: true });

const child = spawn(process.execPath, [wrangler, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, TEMP: temp, TMP: temp, TMPDIR: temp },
});
child.on("exit", (code) => process.exit(code ?? 1));
["SIGINT", "SIGTERM"].forEach((signal) => process.on(signal, () => child.kill(signal)));
