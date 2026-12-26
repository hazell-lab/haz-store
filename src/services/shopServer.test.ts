import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchAccountOrders } from "./account.ts";
import { fetchStock, hasServer, sendOrder } from "./shopServer.ts";

const request = { requestId: "a", payment: "Online banking", promoCode: null, total: 10, items: [] };
const answer = (body: unknown, status = 200) => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(body, { status })));

beforeEach(() => vi.stubEnv("VITE_API_URL", "https://api.test/"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("the shop's server", () => {
  it("is optional", () => {
    expect(hasServer()).toBe(true);
    vi.stubEnv("VITE_API_URL", "");
    expect(hasServer()).toBe(false);
  });

  it("tells the stock, or nothing when it cannot", async () => {
    answer({ 1: 4 });
    expect(await fetchStock()).toEqual({ 1: 4 });
    expect(fetch).toHaveBeenCalledWith("https://api.test/stock", expect.anything());
    answer({ error: "server" }, 500);
    expect(await fetchStock()).toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    expect(await fetchStock()).toBeNull();
  });

  it("only reports an order as placed when the server says so", async () => {
    answer({ number: "HAZ-1" }, 201);
    expect(await sendOrder(request)).toEqual({ ok: true, order: { number: "HAZ-1" } });
    answer({ error: "stock", stock: { 1: 0 } }, 409);
    expect(await sendOrder(request)).toEqual({ ok: false, reason: "stock", stock: { 1: 0 } });
    answer({ error: "price" }, 409);
    expect(await sendOrder(request)).toEqual({ ok: false, reason: "price" });
    answer({ error: "busy" }, 429);
    expect(await sendOrder(request)).toEqual({ ok: false, reason: "busy" });
    answer({ error: "signed out" }, 401);
    expect(await sendOrder(request, "token")).toEqual({ ok: false, reason: "signed-out" });
    expect(vi.mocked(fetch).mock.calls[0][1]?.headers).toMatchObject({ Authorization: "Bearer token" });
    answer({ error: "server" }, 500);
    expect(await sendOrder(request)).toEqual({ ok: false, reason: "unreachable" });
    // a page from something in between, not json
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>")));
    expect(await sendOrder(request)).toEqual({ ok: false, reason: "unreachable" });
  });

  it("tells an ended session apart from a server that does not answer", async () => {
    answer([{ number: "HAZ-1" }]);
    expect(await fetchAccountOrders("token")).toEqual([{ number: "HAZ-1" }]);
    answer({ error: "signed out" }, 401);
    expect(await fetchAccountOrders("token")).toBe("signed-out");
    answer({ error: "server" }, 500);
    expect(await fetchAccountOrders("token")).toBeNull();
  });
});
