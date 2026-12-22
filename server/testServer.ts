import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { getPlatformProxy } from "wrangler";
import type { OrderRequest } from "../src/types.ts";
import worker, { type Env } from "./worker.ts";

export const SITE = "https://hazell-lab.github.io";
// id 11 has configurations, id 3 comes in several colours
export const phone = { id: 11, colour: "Black", option: "512 GB", quantity: 1 };

// the worker with a real d1 database on this computer, in memory. no cloudflare account is needed
export async function startServer() {
  // see wrangler.mjs
  const temp = resolve(".wrangler/tmp");
  mkdirSync(temp, { recursive: true });
  Object.assign(process.env, { TEMP: temp, TMP: temp, TMPDIR: temp });
  const platform = await getPlatformProxy<Env>({ configPath: "server/wrangler.jsonc", persist: false });
  const limits = { allowed: true };
  const env: Env = {
    DB: platform.env.DB,
    ALLOWED_ORIGINS: platform.env.ALLOWED_ORIGINS,
    RATE_LIMIT: { limit: async () => ({ success: limits.allowed }) },
  };
  const files = readdirSync("server/migrations").sort();
  const sql = files.map((file) => readFileSync("server/migrations/" + file, "utf8").replace(/--.*$/gm, "")).join("");
  const statements = sql.split(";").filter((statement) => statement.trim());
  await env.DB.batch(statements.map((statement) => env.DB.prepare(statement)));

  const call = (path: string, init?: RequestInit) => worker.fetch(new Request("https://api.test" + path, init) as never, env);
  return {
    env,
    limits,
    call,
    post: (path: string, body: unknown, token?: string) =>
      call(path, {
        method: "POST",
        headers: { Origin: SITE, ...(token === undefined ? {} : { Authorization: "Bearer " + token }) },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    count: (table: string) => env.DB.prepare("SELECT COUNT(*) AS count FROM " + table).first<number>("count"),
    empty: () => env.DB.batch(["orders", "stock", "users", "challenges"].map((table) => env.DB.prepare("DELETE FROM " + table))),
    stop: () => platform.dispose(),
  };
}

export const order = (changes: Partial<OrderRequest> = {}): OrderRequest => ({
  requestId: crypto.randomUUID(),
  payment: "Online banking",
  promoCode: null,
  total: 6499,
  items: [phone],
  ...changes,
});
