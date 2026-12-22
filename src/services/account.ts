import type { NewPasskey, Order, PasskeyProof } from "../types.ts";
import { fromBase64Url, toBase64Url } from "../utils/base64url.ts";
import { ask, hasServer } from "./shopServer.ts";

// signing in with a passkey: the browser asks for a fingerprint, face or pin and signs a value from the server
export type AccountProblem = "cancelled" | "unknown" | "busy" | "unreachable";
export type AccountAnswer = { ok: true; token: string } | { ok: false; reason: AccountProblem };

const WAIT = 5 * 60 * 1000;

export const canUsePasskeys = () => hasServer() && "PublicKeyCredential" in window;

class Problem extends Error {
  readonly reason: AccountProblem;
  constructor(reason: AccountProblem) {
    super(reason);
    this.reason = reason;
  }
}

async function post<Answer>(path: string, body: unknown): Promise<Answer> {
  const response = await ask(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) {
    throw new Problem(response.status === 403 ? "unknown" : response.status === 429 ? "busy" : "unreachable");
  }
  return (await response.json()) as Answer;
}

const getChallenge = async () => fromBase64Url((await post<{ challenge: string }>("/challenge", {})).challenge);

async function attempt(steps: () => Promise<string>): Promise<AccountAnswer> {
  try {
    return { ok: true, token: await steps() };
  } catch (error) {
    if (error instanceof Problem) {
      return { ok: false, reason: error.reason };
    }
    // the browser's own window was closed, timed out, or has no passkey for this shop. it does not say which
    const isBrowser = error instanceof DOMException && error.name !== "TimeoutError" && error.name !== "AbortError";
    return { ok: false, reason: isBrowser ? "cancelled" : "unreachable" };
  }
}

export function createPasskeyAccount() {
  return attempt(async () => {
    // the name is only shown by the device, to tell two passkeys apart
    const name = "Haz Store, " + new Date().toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" });
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: await getChallenge(),
        rp: { name: "Haz Store", id: window.location.hostname },
        user: { id: crypto.getRandomValues(new Uint8Array(16)), name, displayName: name },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: { residentKey: "required", requireResidentKey: true, userVerification: "required" },
        timeout: WAIT,
      },
    })) as PublicKeyCredential;
    const response = credential.response as AuthenticatorAttestationResponse;
    const passkey: NewPasskey = {
      id: toBase64Url(credential.rawId),
      publicKey: toBase64Url(response.getPublicKey() ?? new ArrayBuffer(0)),
      algorithm: response.getPublicKeyAlgorithm(),
      clientData: toBase64Url(response.clientDataJSON),
      authenticatorData: toBase64Url(response.getAuthenticatorData()),
    };
    return (await post<{ token: string }>("/account", passkey)).token;
  });
}

export function signInWithPasskey() {
  return attempt(async () => {
    const credential = (await navigator.credentials.get({
      publicKey: { challenge: await getChallenge(), rpId: window.location.hostname, userVerification: "required", timeout: WAIT },
    })) as PublicKeyCredential;
    const response = credential.response as AuthenticatorAssertionResponse;
    const proof: PasskeyProof = {
      id: toBase64Url(credential.rawId),
      clientData: toBase64Url(response.clientDataJSON),
      authenticatorData: toBase64Url(response.authenticatorData),
      signature: toBase64Url(response.signature),
    };
    return (await post<{ token: string }>("/session", proof)).token;
  });
}

const withToken = (token: string, method = "GET") => ({ method, headers: { Authorization: "Bearer " + token } });

// the account's orders, "signed-out" when the token is no longer good, or null when the server cannot say
export async function fetchAccountOrders(token: string): Promise<Order[] | "signed-out" | null> {
  try {
    const response = await ask("/orders", withToken(token));
    return response.ok ? ((await response.json()) as Order[]) : response.status === 401 ? "signed-out" : null;
  } catch {
    return null;
  }
}

// both answer whether the server did it
async function remove(path: string, token: string) {
  try {
    return (await ask(path, withToken(token, "DELETE"))).ok;
  } catch {
    return false;
  }
}

export const endSession = (token: string) => remove("/session", token);
export const deleteAccount = (token: string) => remove("/account", token);
