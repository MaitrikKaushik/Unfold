import React, { useState } from "react";
import { api, setSession } from "../services/api";
import UnfoldLogo from "./UnfoldLogo";

const VIBES = ["Astronomy", "Coding", "Cozy", "Retro", "Minimal futuristic"];

function passwordStrength(value) {
  if (!value) return { score: 0, label: "" };
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) score += 1;
  const labels = ["Too short", "Okay", "Good", "Strong", "Excellent"];
  return { score, label: labels[score] };
}

function EyeIcon({ off }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M3 3l18 18" />}
    </svg>
  );
}

function AuthHero({ mode }) {
  return (
    <section className="auth2-hero" aria-hidden="false">
      <UnfoldLogo size="md" withText={true} />
      <div className="auth2-hero-copy">
        <span className="auth2-pill">A little corner of the internet</span>
        <h2>
          {mode === "login" ? <>Welcome <span>back.</span></> : <>Find your <span>people.</span></>}
        </h2>
        <p>Anonymous-first conversations where good posts rise on merit. No noise, no pressure, just discussion worth having.</p>
      </div>
      <div className="auth2-hero-cards">
        <div className="auth2-thread auth2-thread-a">
          <span className="auth2-score">+5</span>
          <div><strong>What's a small habit that quietly changed your year?</strong><small>Posted by @velvet.orbit · 42 replies</small></div>
        </div>
        <div className="auth2-thread auth2-thread-b">
          <span className="auth2-score auth2-score-peach">+8</span>
          <div><strong>Beginner-friendly telescopes under budget?</strong><small>Posted by @quiet.nebula · 19 replies</small></div>
        </div>
      </div>
      <p className="auth2-hero-foot">Simple discussions · Quality earned</p>
    </section>
  );
}

export default function AuthPanel({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", displayName: "", password: "", confirmPassword: "", usernameDescription: "" });
  const [suggesting, setSuggesting] = useState(false);
  const [createdAccount, setCreatedAccount] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      if (mode === "register" && form.password !== form.confirmPassword) {
        throw new Error("Your passwords do not match.");
      }

      let username = form.username.trim();
      if (mode === "register" && !username) {
        const suggestion = await api("/auth/username/suggest", {
          method: "POST",
          body: JSON.stringify({ description: form.usernameDescription.trim() })
        });
        username = suggestion.data.username;
        setForm((current) => ({ ...current, username }));
      }

      const payload = mode === "register"
        ? { password: form.password, displayName: form.displayName.trim(), username }
        : { username: form.username.trim(), password: form.password };

      const result = await api(`/auth/${mode === "register" ? "register" : "login"}`, {
        method: "POST",
        body: JSON.stringify(payload)
      });
      const user = result.user || result.data?.user;
      if (!user) throw new Error("The server did not return an account profile.");

      setSession(result.token || result.data?.token, user);
      if (mode === "register") {
        setCreatedAccount(user);
      } else {
        onAuth(user);
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyUsername() {
    try {
      await navigator.clipboard.writeText(createdAccount.username);
      setCopied(true);
    } catch {
      setCopied(false);
      setError("Clipboard access was unavailable. Please select and copy your username manually.");
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setCreatedAccount(null);
    setError("");
    setShowPassword(false);
    setForm({ username: "", displayName: "", password: "", confirmPassword: "", usernameDescription: "" });
  }

  const strength = passwordStrength(form.password);

  if (createdAccount) {
    return (
      <div className="auth2">
        <AuthHero mode="register" />
        <section className="auth2-form-side">
          <div className="auth2-form-wrap">
            <div className="auth2-head">
              <p className="auth2-eyebrow">Your Unfold identity</p>
              <h1>You're in.</h1>
              <p>Your account is ready. Save your username because this is what you'll use every time you log in.</p>
            </div>
            <div className="auth2-username-card">
              <span className="auth2-username-label">Your generated username</span>
              <strong>@{createdAccount.username}</strong>
              <button type="button" className="auth2-ghost-btn" onClick={copyUsername}>
                {copied ? "Copied" : "Copy username"}
              </button>
            </div>
            <div className="auth2-note">
              Keep this username somewhere safe. Unfold uses your username and password for login; there is no email-based recovery in this prototype.
            </div>
            <button type="button" className="auth2-cta" onClick={() => onAuth(createdAccount)}>
              Continue to Unfold
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </div>
        </section>
      </div>
    );
  }

  const arrow = (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
  );

  async function generateUsername() {
    setError("");
    setSuggesting(true);
    try {
      const result = await api("/auth/username/suggest", {
        method: "POST",
        body: JSON.stringify({ description: form.usernameDescription.trim() })
      });
      setForm((current) => ({ ...current, username: result.data.username }));
    } catch (suggestionError) {
      setError(suggestionError.message);
    } finally {
      setSuggesting(false);
    }
  }

  function pickVibe(vibe) {
    setForm((current) => ({ ...current, usernameDescription: current.usernameDescription === vibe ? "" : vibe }));
  }

  const passwordToggle = (
    <button
      type="button"
      className="auth2-eye"
      aria-label={showPassword ? "Hide password" : "Show password"}
      aria-pressed={showPassword}
      onClick={() => setShowPassword((value) => !value)}
    >
      <EyeIcon off={showPassword} />
    </button>
  );

  return (
    <div className="auth2">
      <AuthHero mode={mode} />

      <section className="auth2-form-side">
        <div className="auth2-form-wrap">
          <div className="auth2-head">
            <h1>{mode === "login" ? "Welcome back." : "Create your account"}</h1>
            <p>
              {mode === "login"
                ? "Sign in with your Unfold username and password."
                : "We'll generate a unique username for you. No real name needed."}
            </p>
          </div>

          <form onSubmit={submit} className="auth2-form">
            {mode === "register" ? (
              <>
                <div className="auth2-field">
                  <label htmlFor="register-display-name">Display name <span>(optional)</span></label>
                  <input
                    id="register-display-name"
                    className="auth2-input"
                    maxLength={40}
                    placeholder="What should people call you?"
                    value={form.displayName}
                    onChange={(event) => setForm({ ...form, displayName: event.target.value })}
                  />
                </div>

                <div className="auth2-vibe">
                  <label htmlFor="username-inspiration">Pick your username vibe <span>(optional)</span></label>
                  <div className="auth2-chips" role="group" aria-label="Username vibe suggestions">
                    {VIBES.map((vibe) => (
                      <button
                        key={vibe}
                        type="button"
                        className={`auth2-chip${form.usernameDescription === vibe ? " is-active" : ""}`}
                        aria-pressed={form.usernameDescription === vibe}
                        onClick={() => pickVibe(vibe)}
                      >
                        {vibe}
                      </button>
                    ))}
                  </div>
                  <textarea
                    id="username-inspiration"
                    className="auth2-input auth2-textarea"
                    rows="2"
                    maxLength={300}
                    placeholder="Or describe your own, e.g. moody jazz, hiking, pixel art…"
                    value={form.usernameDescription}
                    onChange={(event) => setForm({ ...form, usernameDescription: event.target.value })}
                  />
                  <div className="auth2-vibe-row">
                    <small>Gemini will create a distinctive username. Leave blank for a surprise.</small>
                    <button type="button" className="auth2-generate" disabled={suggesting || busy} onClick={generateUsername}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /><path d="M19 17v4M17 19h4" /></svg>
                      {suggesting ? "Creating…" : form.username ? "Regenerate" : "Generate username"}
                    </button>
                  </div>
                  {form.username && (
                    <div className="auth2-username-card auth2-username-inline">
                      <span className="auth2-username-label">Your username</span>
                      <strong>@{form.username}</strong>
                      <button type="button" className="auth2-ghost-btn" onClick={() => setForm({ ...form, username: "" })}>Clear</button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="auth2-field">
                <label htmlFor="login-username">Username</label>
                <input
                  id="login-username"
                  className="auth2-input"
                  autoComplete="username"
                  required
                  placeholder="Enter username or email address"
                  value={form.username}
                  onChange={(event) => setForm({ ...form, username: event.target.value })}
                />
              </div>
            )}

            <div className="auth2-field">
              <label htmlFor="auth-password">Password</label>
              <div className="auth2-password">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  className="auth2-input"
                  autoComplete={mode === "register" ? "new-password" : "current-password"}
                  required
                  minLength={mode === "register" ? 8 : undefined}
                  maxLength={128}
                  placeholder={mode === "register" ? "At least 8 characters" : "Enter your password"}
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                />
                {passwordToggle}
              </div>
              {mode === "register" && (
                <div className="auth2-strength" aria-live="polite">
                  <div className="auth2-strength-bars" data-score={strength.score}>
                    <span /><span /><span /><span />
                  </div>
                  <small>{strength.label || "Use 8+ characters. Mix in numbers and symbols for a stronger one."}</small>
                </div>
              )}
            </div>

            {mode === "register" && (
              <div className="auth2-field">
                <label htmlFor="confirm-password">Confirm password</label>
                <input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  className="auth2-input"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={128}
                  placeholder="Enter your password again"
                  value={form.confirmPassword}
                  onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
                />
              </div>
            )}

            {error && <div className="auth2-error" role="alert">{error}</div>}

            <button className="auth2-cta" disabled={busy}>
              {busy ? "Please wait…" : mode === "login" ? "Log in to Unfold" : "Create my account"}
              {!busy && arrow}
            </button>
          </form>

          <p className="auth2-switch">
            {mode === "login" ? "New around here?" : "Already have an account?"}{" "}
            <button type="button" onClick={() => switchMode(mode === "login" ? "register" : "login")}>
              {mode === "login" ? "Create an account" : "Log in"}
            </button>
          </p>
        </div>
      </section>
    </div>
  );
}
