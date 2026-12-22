import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Order } from "../src/types.ts";
import { order, phone, SITE, startServer } from "./testServer.ts";
import worker, { type Env } from "./worker.ts";

let server: Awaited<ReturnType<typeof startServer>>;
let env: Env;

beforeAll(async () => {
  server = await startServer();
  env = server.env;
}, 60000);
afterAll(() => server?.stop());
beforeEach(async () => {
  server.limits.allowed = true;
  await server.empty();
});

const call = (path: string, init?: RequestInit) => server.call(path, init);
const post = (body: unknown) => server.post("/orders", body);
const stock = async () => (await (await call("/stock")).json()) as Record<number, number>;
const setStock = (id: number, quantity: number) =>
  env.DB.prepare("INSERT INTO stock (product_id, quantity) VALUES (?, ?)").bind(id, quantity).run();
const countOrders = () => server.count("orders");

describe("placing an order", () => {
  it("prices it, saves it and takes it out of stock", async () => {
    const before = await stock();
    const response = await post(order({ items: [{ ...phone, quantity: 2 }], promoCode: "hazdemo10", total: 11698.2 }));
    expect(response.status).toBe(201);
    const placed = (await response.json()) as Order;
    expect(placed).toMatchObject({ subtotal: 12998, discount: 1299.8, shipping: 0, total: 11698.2, promoCode: "HAZDEMO10" });
    expect(placed.items).toEqual([{ ...phone, quantity: 2, name: "Apple iPhone 18 Pro", unitPrice: 6499 }]);
    expect((await stock())[11]).toBe(before[11] - 2);
  });

  it("never believes the browser's total", async () => {
    const response = await post(order({ total: 1 }));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "price" });
    expect(await countOrders()).toBe(0);
  });

  it("places the same request only once, also when both arrive together", async () => {
    const request = order();
    const before = await stock();
    const answers = await Promise.all([post(request), post(request)]);
    const again = await post(request);
    const placed = (await Promise.all([...answers, again].map((response) => response.json()))) as Order[];
    expect(new Set(placed.map((item) => item.number)).size).toBe(1);
    expect(placed[2]).toEqual(placed[0]);
    expect((await stock())[11]).toBe(before[11] - 1);
  });

  it("sells the last one once", async () => {
    await setStock(11, 1);
    const answers = await Promise.all(Array.from({ length: 5 }, () => post(order())));
    expect(answers.map((response) => response.status).toSorted()).toEqual([201, 409, 409, 409, 409]);
    expect((await stock())[11]).toBe(0);
    expect(await countOrders()).toBe(1);
  });

  it("changes nothing when one product of the bag is sold out", async () => {
    await setStock(11, 0);
    const before = await stock();
    const items = [{ id: 18, colour: "Graphite", option: null, quantity: 1 }, phone];
    const response = await post(order({ items, total: 6998 }));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "stock", stock: before });
    expect(await stock()).toEqual(before);
  });

  it("counts every colour and configuration of a product together", async () => {
    await setStock(11, 1);
    const response = await post(order({ items: [phone, { ...phone, option: "256 GB" }], total: 11998 }));
    expect(response.status).toBe(409);
  });

  it.each([
    ["not json", "{"],
    ["nothing", null],
    ["an empty bag", order({ items: [] })],
    ["an unknown product", order({ items: [{ ...phone, id: 999 }] })],
    ["a made up configuration", order({ items: [{ ...phone, option: "9 TB" }] })],
    ["a negative quantity", order({ items: [{ ...phone, quantity: -1 }] })],
    ["half a phone", order({ items: [{ ...phone, quantity: 0.5 }] })],
    ["the same line twice", order({ items: [phone, phone] })],
    ["an unknown payment", order({ payment: "Seashells" })],
    ["an unknown promo code", order({ promoCode: "FREE" })],
    ["a bad request id", order({ requestId: "1' OR 1=1" })],
    ["a very long body", JSON.stringify(order()) + " ".repeat(20_000)],
  ])("refuses %s", async (_name, body) => {
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(await countOrders()).toBe(0);
  });

  it("slows down someone who sends too many", async () => {
    server.limits.allowed = false;
    expect((await post(order())).status).toBe(429);
  });
});

describe("the server around it", () => {
  it("only lets the shop's own site read the answers", async () => {
    const origin = async (from: string) => (await call("/stock", { headers: { Origin: from } })).headers.get("Access-Control-Allow-Origin");
    expect(await origin(SITE)).toBe(SITE);
    expect(await origin("https://evil.example")).toBeNull();
    expect((await call("/orders", { method: "OPTIONS", headers: { Origin: SITE } })).status).toBe(204);
    expect((await call("/nothing")).status).toBe(404);
  });

  it("fills the shelves at night and forgets orders after 30 days", async () => {
    const full = await stock();
    await post(order());
    await post(order());
    const old = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.prepare("UPDATE orders SET created_at = ? WHERE rowid = (SELECT MIN(rowid) FROM orders)").bind(old).run();
    await worker.scheduled(null, env);
    expect(await stock()).toEqual(full);
    expect(await countOrders()).toBe(1);
    expect(await env.DB.prepare("SELECT COUNT(*) AS count FROM order_items").first("count")).toBe(1);
  });
});
