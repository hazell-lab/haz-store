import catalogJson from "../public/data/products.json";
import { normalizeCatalog } from "../src/services/catalogService.ts";
import { findOrder, getStock, priceOrder, readOrderRequest, saveOrder } from "./orders.ts";

export interface Env {
  DB: D1Database;
  ORDER_LIMIT: RateLimit;
  // web addresses that may use this server, separated by commas
  ALLOWED_ORIGINS: string;
}

const MAX_BODY = 20_000;
const KEEP_ORDERS_DAYS = 30;

// the same file the website shows, so both always know the same products and prices
const { products } = normalizeCatalog(catalogJson);

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get("Origin") ?? "";
  const allowed = env.ALLOWED_ORIGINS.split(",").includes(origin);
  return { Vary: "Origin", ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}) };
}

async function placeOrder(request: Request, env: Env): Promise<Response> {
  const { success } = await env.ORDER_LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") ?? "unknown" });
  if (!success) {
    return Response.json({ error: "busy" }, { status: 429 });
  }
  const text = await request.text();
  let body: unknown = null;
  try {
    body = text.length > MAX_BODY ? null : JSON.parse(text);
  } catch {
    // not json, refused below
  }
  const wanted = readOrderRequest(body, products);
  if (!wanted) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const earlier = await findOrder(env.DB, wanted.requestId);
  if (earlier) {
    return Response.json(earlier);
  }
  const order = priceOrder(wanted, products, new Date());
  // the customer agreed to the total on the button, never charge another one
  if (order.total !== wanted.total) {
    return Response.json({ error: "price" }, { status: 409 });
  }

  try {
    await saveOrder(env.DB, order, wanted.requestId, products);
  } catch (error) {
    // the same order can arrive twice at the same moment, the second one gets the first one's answer
    const twin = await findOrder(env.DB, wanted.requestId);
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

async function route(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (request.method === "OPTIONS") {
    const headers = {
      "Access-Control-Allow-Methods": "GET, POST",
      "Access-Control-Allow-Headers": "Content-Type",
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

  // every night the shelves are filled again and old demo orders are removed
  async scheduled(_event: unknown, env: Env): Promise<void> {
    const oldest = new Date(Date.now() - KEEP_ORDERS_DAYS * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.batch([env.DB.prepare("DELETE FROM stock"), env.DB.prepare("DELETE FROM orders WHERE created_at < ?").bind(oldest)]);
  },
};
