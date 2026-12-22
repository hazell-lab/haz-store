import catalogJson from "../public/data/products.json";
import { GUEST_ORDER_DAYS } from "../src/config.ts";
import { normalizeCatalog } from "../src/services/catalogService.ts";
import { cleanUpAccounts, createAccount, createChallenge, deleteAccount, findUser, signIn, signOut } from "./accounts.ts";
import { findOrder, getStock, listOrders, priceOrder, readOrderRequest, saveOrder } from "./orders.ts";

export interface Env {
  DB: D1Database;
  RATE_LIMIT: RateLimit;
  // web addresses that may use this server, separated by commas
  ALLOWED_ORIGINS: string;
}

const MAX_BODY = 20_000;

// the same file the website shows, so both always know the same products and prices
const { products } = normalizeCatalog(catalogJson);

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get("Origin") ?? "";
  const allowed = env.ALLOWED_ORIGINS.split(",").includes(origin);
  return { Vary: "Origin", ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}) };
}

// orders and sign-ins are counted apart, so one never uses up the other
async function isTooMuch(request: Request, env: Env, what: string) {
  const { success } = await env.RATE_LIMIT.limit({ key: what + " " + (request.headers.get("CF-Connecting-IP") ?? "unknown") });
  return !success;
}

const busy = () => Response.json({ error: "busy" }, { status: 429 });
const signedOut = () => Response.json({ error: "signed out" }, { status: 401 });

// the json that was sent, null when it is not json or far too long
async function readBody(request: Request): Promise<unknown> {
  const text = await request.text();
  try {
    return text.length > MAX_BODY ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

async function placeOrder(request: Request, env: Env): Promise<Response> {
  if (await isTooMuch(request, env, "order")) {
    return busy();
  }
  // someone who thinks they are signed in is told when they are not, the order would be missing from their account
  const userId = await findUser(env.DB, request);
  if (userId === null && request.headers.has("Authorization")) {
    return signedOut();
  }
  const wanted = readOrderRequest(await readBody(request), products);
  if (!wanted) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const earlier = await findOrder(env.DB, wanted.requestId, userId);
  if (earlier) {
    return Response.json(earlier);
  }
  const order = priceOrder(wanted, products, new Date());
  // the customer agreed to the total on the button, never charge another one
  if (order.total !== wanted.total) {
    return Response.json({ error: "price" }, { status: 409 });
  }

  try {
    await saveOrder(env.DB, order, wanted.requestId, products, userId);
  } catch (error) {
    // the same order can arrive twice at the same moment, the second one gets the first one's answer
    const twin = await findOrder(env.DB, wanted.requestId, userId);
    if (twin) {
      return Response.json(twin);
    }
    if (String(error).includes("CHECK constraint failed")) {
      return Response.json({ error: "stock", stock: await getStock(env.DB, products) }, { status: 409 });
    }
    throw error;
  }
  return Response.json(order, { status: 201 });
}

// an account is a passkey and its orders, see accounts.ts
async function handleAccount(request: Request, env: Env, action: string): Promise<Response> {
  const origins = env.ALLOWED_ORIGINS.split(",");
  if (request.method === "POST" && (await isTooMuch(request, env, "account"))) {
    return busy();
  }
  switch (action) {
    case "POST /challenge":
      return Response.json({ challenge: await createChallenge(env.DB) });
    case "POST /account":
    case "POST /session": {
      const enter = action === "POST /account" ? createAccount : signIn;
      const token = await enter(env.DB, origins, await readBody(request));
      return token ? Response.json({ token }, { status: 201 }) : Response.json({ error: "passkey" }, { status: 403 });
    }
    case "DELETE /session":
      await signOut(env.DB, request);
      return Response.json({});
  }
  const userId = await findUser(env.DB, request);
  if (userId === null) {
    return signedOut();
  }
  if (action === "DELETE /account") {
    await deleteAccount(env.DB, userId);
    return Response.json({});
  }
  return Response.json(await listOrders(env.DB, userId), { headers: { "Cache-Control": "no-store" } });
}

const ACCOUNT_ACTIONS = ["POST /challenge", "POST /account", "DELETE /account", "POST /session", "DELETE /session", "GET /orders"];

async function route(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (request.method === "OPTIONS") {
    const headers = {
      "Access-Control-Allow-Methods": "GET, POST, DELETE",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400",
    };
    return new Response(null, { status: 204, headers });
  }
  if (pathname === "/stock" && request.method === "GET") {
    return Response.json(await getStock(env.DB, products), { headers: { "Cache-Control": "no-store" } });
  }
  if (pathname === "/orders" && request.method === "POST") {
    return placeOrder(request, env);
  }
  const action = request.method + " " + pathname;
  if (ACCOUNT_ACTIONS.includes(action)) {
    return handleAccount(request, env, action);
  }
  return Response.json({ error: "not found" }, { status: 404 });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    let response: Response;
    try {
      response = await route(request, env);
    } catch (error) {
      console.error(error);
      response = Response.json({ error: "server" }, { status: 500 });
    }
    Object.entries(corsHeaders(request, env)).forEach(([name, value]) => response.headers.set(name, value));
    return response;
  },

  // every night the shelves are filled again and old orders without an account are removed
  async scheduled(_event: unknown, env: Env): Promise<void> {
    const oldest = new Date(Date.now() - GUEST_ORDER_DAYS * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM stock"),
      env.DB.prepare("DELETE FROM orders WHERE user_id IS NULL AND created_at < ?").bind(oldest),
      ...cleanUpAccounts(env.DB),
    ]);
  },
};
