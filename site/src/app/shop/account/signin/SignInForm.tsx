"use client";

import { useActionState, useEffect, useRef } from "react";
import { Icon } from "@/components/shop/ui/Icon";
import { signInAction, type SignInState } from "../actions";

const START: SignInState = {};

/**
 * The email step of sign-in. It posts to the server (it works without scripts too), shows what was wrong
 * beside the field and reads it out, keeps what was typed, and shows that it is working while the
 * customer is sent on to enter their code.
 */
export function SignInForm({ to, privacyHref }: { to: string; privacyHref: string }) {
  const [state, action, pending] = useActionState(signInAction, START);
  const input = useRef<HTMLInputElement>(null);

  // After a refused try the field is where the customer has to act, so focus goes back to it.
  useEffect(() => {
    if (state.error) input.current?.focus();
  }, [state]);

  return (
    <form className="gx-form" action={action} noValidate>
      <input type="hidden" name="to" value={to} />
      <div className="gl-field">
        <label className="gl-label" htmlFor="signin-email">
          Email address
        </label>
        <input
          ref={input}
          id="signin-email"
          className="gl-input"
          type="email"
          name="email"
          defaultValue={state.email ?? ""}
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          required
          aria-required="true"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "signin-error signin-hint" : "signin-hint"}
        />
        {state.error ? (
          <p id="signin-error" className="gl-error-text" role="alert">
            {state.error}
          </p>
        ) : null}
        <p id="signin-hint" className="gl-hint">
          We will email you a six-digit code. There is no password.
        </p>
      </div>
      <button className="gl-btn gl-btn--block" type="submit" aria-busy={pending || undefined} aria-disabled={pending || undefined}>
        Continue
      </button>
      <p className="gx-auth__secure">
        <Icon name="check" size={18} />
        <span>
          You enter the code on a secure page run by Shopify, which keeps our customer accounts, then come straight back here. See our{" "}
          <a className="gl-link" href={privacyHref}>
            privacy policy
          </a>
          .
        </span>
      </p>
    </form>
  );
}
