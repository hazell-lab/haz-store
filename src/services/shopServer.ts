import type { Order, OrderRequest } from "../types.ts";

// the server keeps the live stock and places the orders (see server/).
// without an address the shop works on its own: catalog stock, and orders in this browser only
const serverUrl = () => (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export const hasServer = () => serverUrl() !== "";

const PATIENCE = 10000;

export type LiveStock = Record<number, number>;

export type OrderAnswer =
  | { ok: true; order: Order }
  | { ok: false; reason: "stock"; stock: LiveStock }
  | { ok: false; reason: "price" | "busy" | "signed-out" | "unreachable" };

export function ask(path: string, init?: RequestInit) {
  return fetch(serverUrl() + path, { ...init, signal: AbortSignal.timeout(PATIENCE) });
}

// what is left of every product, or null when the server cannot say
export async function fetchStock(): Promise<LiveStock | null> {
  try {
    const response = await ask("/stock");
    return response.ok ? ((await response.json()) as LiveStock) : null;
  } catch {
    return null;
  }
}

// asking again with the same requestId is safe, the server places it only once
export async function sendOrder(request: OrderRequest, token: string | null = null): Promise<OrderAnswer> {
  try {
    const response = await ask("/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token === null ? {} : { Authorization: "Bearer " + token }) },
      body: JSON.stringify(request),
    });
    const answer = await response.json();
    if (response.ok) {
      return { ok: true, order: answer as Order };
    }
    if (response.status === 401) {
      return { ok: false, reason: "signed-out" };
    }
    if (answer.error === "stock") {
      return { ok: false, reason: "stock", stock: answer.stock as LiveStock };
    }
    return { ok: false, reason: answer.error === "price" || answer.error === "busy" ? answer.error : "unreachable" };
  } catch {
    return { ok: false, reason: "unreachable" };
  }
}
