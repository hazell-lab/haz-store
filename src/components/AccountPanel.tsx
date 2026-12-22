import { Fragment, useEffect, useRef, useState } from "react";
import { useAccount } from "../context/AccountContext.tsx";
import { useToast } from "../context/ToastContext.tsx";
import { type AccountAnswer, type AccountProblem, canUsePasskeys } from "../services/account.ts";
import { hasServer } from "../services/shopServer.ts";

const PROBLEMS: Record<AccountProblem, string> = {
  cancelled: "No passkey was used, so nothing changed. If you do not have one for this shop yet, create an account.",
  unknown: "This passkey does not open an account here. The account may have been deleted. You can create a new one.",
  busy: "That was a lot of tries in one minute. Wait a moment, then try again.",
  unreachable: "The shop could not be reached. Check your connection, then try again.",
};

function useEnter() {
  const { create, signIn } = useAccount();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function enter(way: () => Promise<AccountAnswer>, done: string) {
    setBusy(true);
    setProblem("");
    const answer = await way();
    setBusy(false);
    if (answer.ok) {
      showToast(done);
    } else {
      setProblem(PROBLEMS[answer.reason]);
    }
  }

  return { busy, problem, create: () => enter(create, "Account created"), signIn: () => enter(signIn, "You are signed in") };
}

function SignedOut() {
  const { busy, problem, create, signIn } = useEnter();
  if (!canUsePasskeys()) {
    return <p>This browser cannot use passkeys. You can still order, and your orders are kept in this browser.</p>;
  }
  return (
    <>
      <p>
        An account keeps your orders wherever your passkey works. You open it with your fingerprint, face or device PIN: no password, no
        email. If you lose the passkey, nobody can open the account again.
      </p>
      <div className="account-actions">
        <button type="button" className="btn btn-primary" onClick={create} disabled={busy}>
          Create account
        </button>
        <button type="button" className="btn btn-outline" onClick={signIn} disabled={busy}>
          Sign in
        </button>
      </div>
      <div role="alert">{problem && <p className="account-problem">{problem}</p>}</div>
    </>
  );
}

function SignedIn() {
  const { signOut, remove } = useAccount();
  const { showToast } = useToast();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const question = useRef<HTMLParagraphElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  // the buttons change places, so the keyboard follows them
  useEffect(() => {
    if (asking) question.current?.focus();
  }, [asking]);

  async function handleDelete() {
    setBusy(true);
    setFailed(false);
    if (await remove()) {
      showToast("Account deleted");
      return;
    }
    setBusy(false);
    setFailed(true);
  }

  if (asking) {
    return (
      // its own buttons, so "sign out" does not turn into "delete account" under the pointer
      <Fragment key="question">
        <p tabIndex={-1} ref={question} className="account-question">
          Delete this account and all its orders? This cannot be undone. The passkey stays on your device until you remove it there.
        </p>
        <div className="account-actions">
          <button type="button" className="btn btn-primary" onClick={handleDelete} disabled={busy}>
            Delete account
          </button>
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy}
            onClick={() => {
              setAsking(false);
              setFailed(false);
              requestAnimationFrame(() => opener.current?.focus());
            }}
          >
            Keep account
          </button>
        </div>
        <div role="alert">
          {failed && <p className="account-problem">The account was not deleted, because the shop could not be reached. Try again.</p>}
        </div>
      </Fragment>
    );
  }
  return (
    <>
      <p>New orders are kept in your account. An account nobody signs in to for a year is deleted.</p>
      <div className="account-actions">
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => {
            signOut();
            showToast("You are signed out");
          }}
        >
          Sign out
        </button>
        <button type="button" className="btn-link btn-link-muted" ref={opener} onClick={() => setAsking(true)}>
          Delete account
        </button>
      </div>
    </>
  );
}

// on the orders page. without a server there are no accounts, and nothing is shown
export function AccountPanel() {
  const { token } = useAccount();
  const title = useRef<HTMLHeadingElement>(null);
  const last = useRef(token);

  // signing in or out replaces the button that was pressed
  useEffect(() => {
    if (last.current !== token) {
      last.current = token;
      title.current?.focus();
    }
  }, [token]);

  if (!hasServer()) {
    return null;
  }
  return (
    <section className="account-panel" aria-labelledby="accountTitle">
      <h2 id="accountTitle" tabIndex={-1} ref={title}>
        {token === null ? "Keep your orders" : "You are signed in"}
      </h2>
      <div className="account-body">{token === null ? <SignedOut /> : <SignedIn />}</div>
    </section>
  );
}

// one line at checkout, so an order can go to the account without leaving the form
export function CheckoutAccount() {
  const { token } = useAccount();
  const { busy, problem, signIn } = useEnter();
  if (!canUsePasskeys()) {
    return null;
  }
  return (
    <div className="checkout-account">
      {token === null ? (
        <p>
          Have an account?{" "}
          <button type="button" className="btn-link" onClick={signIn} disabled={busy}>
            Sign in with your passkey
          </button>{" "}
          to keep this order in it.
        </p>
      ) : (
        <p>You are signed in. This order will be kept in your account.</p>
      )}
      <div role="alert">{problem && <p className="account-problem">{problem}</p>}</div>
    </div>
  );
}
