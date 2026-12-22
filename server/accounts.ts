import type { NewPasskey, PasskeyProof } from "../src/types.ts";
import { fromBase64Url, toBase64Url } from "../src/utils/base64url.ts";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const CHALLENGE_TIME = 5 * MINUTE;
const SESSION_TIME = 30 * DAY;

// the two signatures passkeys use: es256 almost everywhere, rs256 on some windows computers
const ALGORITHMS: Record<number, { key: object; verify: string | { name: string; hash: string } }> = {
  [-7]: { key: { name: "ECDSA", namedCurve: "P-256" }, verify: { name: "ECDSA", hash: "SHA-256" } },
  [-257]: { key: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, verify: "RSASSA-PKCS1-v1_5" },
};

// bits in the authenticator's answer
const USER_PRESENT = 1;
const USER_VERIFIED = 4;
const HAS_KEY = 64;

const later = (ms: number) => new Date(Date.now() + ms).toISOString();
const now = () => later(0);
const randomText = () => toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
const sha256 = async (data: Uint8Array<ArrayBuffer>) => new Uint8Array(await crypto.subtle.digest("SHA-256", data));
const hashText = async (text: string) => toBase64Url(await sha256(new TextEncoder().encode(text)));
const sameBytes = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((byte, index) => byte === b[index]);

function hasTexts<Key extends string>(value: unknown, keys: Key[]): value is Record<Key, string> {
  return typeof value === "object" && value !== null && keys.every((key) => typeof (value as Record<Key, unknown>)[key] === "string");
}

export async function createChallenge(db: D1Database) {
  const challenge = randomText();
  await db.prepare("INSERT INTO challenges (value, expires_at) VALUES (?, ?)").bind(challenge, later(CHALLENGE_TIME)).run();
  return challenge;
}

// what has to be true for a new passkey and for every sign-in: our site, our question, a person who proved it is them.
// throws on anything malformed, the caller refuses that too
async function checkAnswer(db: D1Database, origins: string[], type: string, client: Uint8Array, authenticator: Uint8Array) {
  const data: unknown = JSON.parse(new TextDecoder().decode(client));
  if (!hasTexts(data, ["type", "origin", "challenge"]) || data.type !== type || !origins.includes(data.origin)) {
    return false;
  }
  const site = await sha256(new TextEncoder().encode(new URL(data.origin).hostname));
  const flags = authenticator[32];
  if (!sameBytes(authenticator.slice(0, 32), site) || !(flags & USER_PRESENT) || !(flags & USER_VERIFIED)) {
    return false;
  }
  // deleting it is what makes it work only once
  const used = await db
    .prepare("DELETE FROM challenges WHERE value = ? AND expires_at > ? RETURNING value")
    .bind(data.challenge, now())
    .first();
  return used !== null;
}

async function startSession(db: D1Database, userId: string) {
  const token = randomText();
  return {
    token,
    save: db
      .prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
      .bind(await hashText(token), userId, later(SESSION_TIME)),
  };
}

const importKey = (algorithm: number, publicKey: string) =>
  crypto.subtle.importKey("spki", fromBase64Url(publicKey), ALGORITHMS[algorithm].key as SubtleCryptoImportKeyAlgorithm, false, ["verify"]);

// a new account for a new passkey, returns its first sign-in token or null when something is not right
export async function createAccount(db: D1Database, origins: string[], body: unknown): Promise<string | null> {
  if (!hasTexts(body, ["id", "publicKey", "clientData", "authenticatorData"])) {
    return null;
  }
  const { id, publicKey, algorithm, clientData, authenticatorData } = body as NewPasskey;
  if (!Object.hasOwn(ALGORITHMS, algorithm)) {
    return null;
  }
  try {
    const authenticator = fromBase64Url(authenticatorData);
    // the id sits behind the site hash, flags, counter and model, with its length in front
    const idLength = authenticator[53] * 256 + authenticator[54];
    const matches = (authenticator[32] & HAS_KEY) !== 0 && sameBytes(authenticator.slice(55, 55 + idLength), fromBase64Url(id));
    if (!matches || !(await checkAnswer(db, origins, "webauthn.create", fromBase64Url(clientData), authenticator))) {
      return null;
    }
    await importKey(algorithm, publicKey);
  } catch {
    return null;
  }
  if (await db.prepare("SELECT id FROM passkeys WHERE id = ?").bind(id).first()) {
    return null;
  }
  const userId = crypto.randomUUID();
  const session = await startSession(db, userId);
  await db.batch([
    db.prepare("INSERT INTO users (id, created_at, last_seen_at) VALUES (?, ?, ?)").bind(userId, now(), now()),
    db.prepare("INSERT INTO passkeys (id, user_id, algorithm, public_key) VALUES (?, ?, ?, ?)").bind(id, userId, algorithm, publicKey),
    session.save,
  ]);
  return session.token;
}

// es256 signatures arrive as der (two numbers with their lengths), web crypto wants both numbers as 32 bytes
export function derToRaw(der: Uint8Array) {
  const raw = new Uint8Array(64);
  let position = 2;
  [32, 64].forEach((end) => {
    const length = der[position + 1];
    const start = position + 2;
    // a number may have a zero in front of it, or be shorter than 32 bytes
    const digits = der.slice(start, start + length).slice(-32);
    raw.set(digits, end - digits.length);
    position = start + length;
  });
  return raw;
}

// returns a sign-in token, or null when the passkey is unknown or its signature is wrong
export async function signIn(db: D1Database, origins: string[], body: unknown): Promise<string | null> {
  if (!hasTexts(body, ["id", "clientData", "authenticatorData", "signature"])) {
    return null;
  }
  const { id, clientData, authenticatorData, signature }: PasskeyProof = body;
  const passkey = await db
    .prepare("SELECT user_id AS userId, algorithm, public_key AS publicKey FROM passkeys WHERE id = ?")
    .bind(id)
    .first<{ userId: string; algorithm: number; publicKey: string }>();
  if (!passkey) {
    return null;
  }
  try {
    const client = fromBase64Url(clientData);
    const authenticator = fromBase64Url(authenticatorData);
    if (!(await checkAnswer(db, origins, "webauthn.get", client, authenticator))) {
      return null;
    }
    const signed = new Uint8Array([...authenticator, ...(await sha256(client))]);
    const proof = fromBase64Url(signature);
    const key = await importKey(passkey.algorithm, passkey.publicKey);
    const valid = await crypto.subtle.verify(
      ALGORITHMS[passkey.algorithm].verify,
      key,
      passkey.algorithm === -7 ? derToRaw(proof) : proof,
      signed,
    );
    if (!valid) {
      return null;
    }
  } catch {
    return null;
  }
  const session = await startSession(db, passkey.userId);
  await db.batch([db.prepare("UPDATE users SET last_seen_at = ? WHERE id = ?").bind(now(), passkey.userId), session.save]);
  return session.token;
}

const readToken = (request: Request) => request.headers.get("Authorization")?.match(/^Bearer ([\w-]{43})$/)?.[1] ?? "";

// whose request this is, null for a missing, unknown or expired token
export async function findUser(db: D1Database, request: Request) {
  const token = readToken(request);
  return token === ""
    ? null
    : db
        .prepare("SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?")
        .bind(await hashText(token), now())
        .first<string>("user_id");
}

export async function signOut(db: D1Database, request: Request) {
  await db
    .prepare("DELETE FROM sessions WHERE token_hash = ?")
    .bind(await hashText(readToken(request)))
    .run();
}

// the passkey, the sign-ins and the orders go with it
export async function deleteAccount(db: D1Database, userId: string) {
  await db.prepare("DELETE FROM users WHERE id = ?").bind(userId).run();
}

// every night: used up sign-ins, and accounts nobody signed in to for a year
export function cleanUpAccounts(db: D1Database) {
  return [
    db.prepare("DELETE FROM challenges WHERE expires_at < ?").bind(now()),
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now()),
    db.prepare("DELETE FROM users WHERE last_seen_at < ?").bind(later(-365 * DAY)),
  ];
}
