import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Order } from "../src/types.ts";
import { toBase64Url } from "../src/utils/base64url.ts";
import { derToRaw } from "./accounts.ts";
import { order, SITE, startServer } from "./testServer.ts";
import worker from "./worker.ts";

let server: Awaited<ReturnType<typeof startServer>>;
beforeAll(async () => {
  server = await startServer();
}, 60000);
afterAll(() => server?.stop());
beforeEach(async () => {
  server.limits.allowed = true;
  await server.empty();
});

const text = (value: string) => new TextEncoder().encode(value);
const sha256 = async (data: Uint8Array<ArrayBuffer>) => new Uint8Array(await crypto.subtle.digest("SHA-256", data));

// both halves of a signature as der, the way a real device sends it
function rawToDer(raw: Uint8Array) {
  const numbers = [raw.slice(0, 32), raw.slice(32)].flatMap((half) => {
    const start = half.findIndex((byte) => byte !== 0);
    const digits = [...half.slice(start)];
    if (digits[0] > 127) digits.unshift(0);
    return [2, digits.length, ...digits];
  });
  return new Uint8Array([0x30, numbers.length, ...numbers]);
}

const ES256 = { create: { name: "ECDSA", namedCurve: "P-256" }, sign: { name: "ECDSA", hash: "SHA-256" } };
const RS256 = {
  create: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) },
  sign: { name: "RSASSA-PKCS1-v1_5" },
};

interface Answer {
  origin?: string;
  site?: string;
  flags?: number;
  type?: string;
  challenge?: string;
}

// a phone with one passkey on it
async function createDevice(kind: typeof ES256 | typeof RS256 = ES256) {
  const keys = (await crypto.subtle.generateKey(kind.create, true, ["sign", "verify"])) as CryptoKeyPair;
  const id = crypto.getRandomValues(new Uint8Array(20));

  async function answer(defaults: Required<Pick<Answer, "type" | "flags">>, changes: Answer) {
    const { origin = SITE, site = "hazell-lab.github.io", type, flags } = { ...defaults, ...changes };
    const challenge = changes.challenge ?? ((await (await server.post("/challenge", {})).json()) as { challenge: string }).challenge;
    const client = text(JSON.stringify({ type, origin, challenge }));
    const key = flags & 64 ? [...new Uint8Array(16), 0, id.length, ...id] : [];
    const authenticator = new Uint8Array([...(await sha256(text(site))), flags, 0, 0, 0, 0, ...key]);
    return {
      client,
      authenticator,
      body: { id: toBase64Url(id), clientData: toBase64Url(client), authenticatorData: toBase64Url(authenticator) },
    };
  }

  return {
    async register(changes: Answer = {}) {
      const { body } = await answer({ type: "webauthn.create", flags: 69 }, changes);
      const publicKey = toBase64Url(await crypto.subtle.exportKey("spki", keys.publicKey));
      return { ...body, publicKey, algorithm: kind === ES256 ? -7 : -257 };
    },
    async prove(changes: Answer = {}) {
      const { client, authenticator, body } = await answer({ type: "webauthn.get", flags: 5 }, changes);
      const signed = new Uint8Array([...authenticator, ...(await sha256(client))]);
      const raw = new Uint8Array(await crypto.subtle.sign(kind.sign, keys.privateKey, signed));
      return { ...body, signature: toBase64Url(kind === ES256 ? rawToDer(raw) : raw) };
    },
  };
}

const tokenOf = async (response: Response | Promise<Response>) => ((await (await response).json()) as { token: string }).token;
const withToken = (path: string, token: string, method = "GET") =>
  server.call(path, { method, headers: { Authorization: "Bearer " + token } });
const ordersOf = async (token: string) => (await (await withToken("/orders", token)).json()) as Order[];

async function newAccount() {
  const device = await createDevice();
  return { device, token: await tokenOf(server.post("/account", await device.register())) };
}

describe("passkey accounts", () => {
  it.each([
    ["es256", ES256],
    ["rs256", RS256],
  ])("creates an account and signs in again with %s", async (_name, kind) => {
    const device = await createDevice(kind);
    const created = await server.post("/account", await device.register());
    expect(created.status).toBe(201);
    const first = await tokenOf(created);
    await server.post("/orders", order(), first);
    const signedIn = await server.post("/session", await device.prove());
    expect(signedIn.status).toBe(201);
    const second = await tokenOf(signedIn);
    expect(second).not.toBe(first);
    expect(await ordersOf(second)).toHaveLength(1);
  });

  it("keeps the orders of each account apart, newest first", async () => {
    const one = await newAccount();
    const two = await newAccount();
    const placed = [];
    for (let i = 0; i < 3; i += 1) placed.push((await (await server.post("/orders", order(), one.token)).json()) as Order);
    await server.post("/orders", order());
    expect(await ordersOf(one.token)).toEqual(placed.toReversed());
    expect(await ordersOf(two.token)).toEqual([]);
  });

  it("never stores the sign-in token itself", async () => {
    const { token } = await newAccount();
    const row = await server.env.DB.prepare("SELECT * FROM sessions").first();
    expect(JSON.stringify(row)).not.toContain(token);
  });

  it.each<[string, Answer]>([
    ["another website", { origin: "https://evil.example" }],
    ["a passkey made for another website", { site: "evil.example" }],
    ["someone who did not prove who they are", { flags: 1 }],
    ["the wrong kind of answer", { type: "webauthn.create" }],
    ["a made up challenge", { challenge: "made-up" }],
  ])("does not sign in %s", async (_name, changes) => {
    const { device } = await newAccount();
    expect((await server.post("/session", await device.prove(changes))).status).toBe(403);
  });

  it("does not create an account from another website, or without the passkey's own key", async () => {
    const device = await createDevice();
    expect((await server.post("/account", await device.register({ origin: "https://evil.example" }))).status).toBe(403);
    expect((await server.post("/account", { ...(await device.register()), id: "AAAA" })).status).toBe(403);
    expect((await server.post("/account", { ...(await device.register()), publicKey: "AAAA" })).status).toBe(403);
    expect((await server.post("/account", { ...(await device.register()), algorithm: -8 })).status).toBe(403);
    expect((await server.post("/account", "{")).status).toBe(403);
    expect(await server.count("users")).toBe(0);
  });

  it("refuses a passkey that already has an account", async () => {
    const { device } = await newAccount();
    expect((await server.post("/account", await device.register())).status).toBe(403);
  });

  it("refuses a wrong signature, another device and an answer sent twice", async () => {
    const { device } = await newAccount();
    const stranger = await createDevice();
    const proof = await device.prove();
    const forged = await stranger.prove();
    expect((await server.post("/session", forged)).status).toBe(403);
    expect((await server.post("/session", { ...forged, id: proof.id })).status).toBe(403);
    expect((await server.post("/session", { ...proof, signature: "%%" })).status).toBe(403);
    const again = await device.prove();
    expect((await server.post("/session", again)).status).toBe(201);
    expect((await server.post("/session", again)).status).toBe(403);
  });

  it("refuses an old challenge", async () => {
    const { device } = await newAccount();
    const proof = await device.prove();
    await server.env.DB.prepare("UPDATE challenges SET expires_at = '2020-01-01T00:00:00.000Z'").run();
    expect((await server.post("/session", proof)).status).toBe(403);
  });

  it("ends a sign-in on this device only, and after 30 days", async () => {
    const { device, token } = await newAccount();
    const other = await tokenOf(server.post("/session", await device.prove()));
    await withToken("/session", token, "DELETE");
    expect((await withToken("/orders", token)).status).toBe(401);
    expect((await withToken("/orders", other)).status).toBe(200);
    await server.env.DB.prepare("UPDATE sessions SET expires_at = ?")
      .bind(new Date(Date.now() - 1000).toISOString())
      .run();
    expect((await withToken("/orders", other)).status).toBe(401);
  });

  it("does not quietly place a guest order for someone who was signed out", async () => {
    expect((await server.post("/orders", order(), "x".repeat(43))).status).toBe(401);
    expect((await server.post("/orders", order(), "")).status).toBe(401);
    expect((await server.call("/orders")).status).toBe(401);
    expect(await server.count("orders")).toBe(0);
  });

  it("keeps an order whose answer got lost, when the customer signs in before trying again", async () => {
    const request = order();
    const first = (await (await server.post("/orders", request)).json()) as Order;
    const one = await newAccount();
    const two = await newAccount();
    expect(await (await server.post("/orders", request, one.token)).json()).toEqual(first);
    expect(await ordersOf(one.token)).toEqual([first]);
    // it has an owner now, nobody else can take it
    await server.post("/orders", request, two.token);
    expect(await ordersOf(two.token)).toEqual([]);
    expect(await ordersOf(one.token)).toEqual([first]);
    expect(await server.count("orders")).toBe(1);
  });

  it("deletes everything of an account and nothing of another", async () => {
    const one = await newAccount();
    const two = await newAccount();
    await server.post("/orders", order(), one.token);
    await server.post("/orders", order(), two.token);
    expect((await withToken("/account", one.token, "DELETE")).status).toBe(200);
    for (const table of ["users", "passkeys", "sessions", "orders", "order_items"]) expect(await server.count(table), table).toBe(1);
    expect((await server.post("/session", await one.device.prove())).status).toBe(403);
  });

  it("keeps account orders at night, and forgets accounts nobody used for a year", async () => {
    const { token } = await newAccount();
    await server.post("/orders", order(), token);
    await server.env.DB.prepare("UPDATE orders SET created_at = '2020-01-01T00:00:00.000Z'").run();
    await worker.scheduled(null, server.env);
    expect(await ordersOf(token)).toHaveLength(1);
    await server.env.DB.prepare("UPDATE users SET last_seen_at = '2020-01-01T00:00:00.000Z'").run();
    await worker.scheduled(null, server.env);
    expect(await server.count("orders")).toBe(0);
  });

  it("slows down someone who tries too often", async () => {
    server.limits.allowed = false;
    expect((await server.post("/challenge", {})).status).toBe(429);
  });
});

it("reads signatures with short and zero padded numbers", () => {
  const raw = new Uint8Array(64).fill(7);
  raw[0] = 200;
  raw[32] = 0;
  raw[33] = 0;
  expect(derToRaw(rawToDer(raw))).toEqual(raw);
});
