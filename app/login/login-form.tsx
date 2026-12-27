"use client";

import { FormEvent, useState } from "react";

type Mode = "login" | "register" | "recover";

export function LoginForm({ returnTo }: { returnTo: string }) {
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newRecoveryCode, setNewRecoveryCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const destination = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/dashboard";

  function changeMode(next: Mode) {
    setMode(next); setError(""); setPassword(""); setConfirmation(""); setRecoveryCode(""); setNewRecoveryCode("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if ((mode === "register" || mode === "recover") && password !== confirmation) { setError("Passwords do not match."); return; }
    setBusy(true); setError("");
    const response = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, email, password, recoveryCode, remember }) });
    const result = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) { setError(result.error ?? "Unable to continue. Try again."); return; }
    if (result.recoveryCode) { setNewRecoveryCode(result.recoveryCode); return; }
    window.location.assign(result.role === "admin" || result.role === "support" ? "/admin" : destination);
  }

  if (newRecoveryCode) return <div className="auth-card recovery-card">
    <div className="auth-heading"><span className="auth-lock">✓</span><div><h2>Account secured</h2><p>Save this one-time recovery code.</p></div></div>
    <div className="recovery-code"><code>{newRecoveryCode}</code><button type="button" onClick={() => navigator.clipboard.writeText(newRecoveryCode)}>Copy code</button></div>
    <p>Store it somewhere private. It is the only way to reset your password without contacting an administrator.</p>
    <button className="button full" type="button" onClick={() => window.location.assign(destination)}>I saved it — continue</button>
  </div>;

  const title = mode === "login" ? "Sign in to CryptoX" : mode === "register" ? "Create your account" : "Recover your account";
  const subtitle = mode === "login" ? "Use your CryptoX account credentials." : mode === "register" ? "Set up secure access to your dashboard." : "Enter your saved recovery code and a new password.";
  return <div className="auth-card">
    {mode !== "recover" && <div className="auth-tabs"><button className={mode === "login" ? "active" : ""} onClick={() => changeMode("login")} type="button">Sign in</button><button className={mode === "register" ? "active" : ""} onClick={() => changeMode("register")} type="button">Create account</button></div>}
    <div className="auth-heading"><span className="auth-lock">◆</span><div><h2>{title}</h2><p>{subtitle}</p></div></div>
    <form onSubmit={submit}>
      {mode === "register" && <label>Full name<input required minLength={2} maxLength={80} type="text" autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder="Your name" /></label>}
      <label>{mode === "login" ? "Username or email" : "Email address"}<input required type={mode === "login" ? "text" : "email"} autoComplete={mode === "login" ? "username" : "email"} value={email} onChange={event => setEmail(event.target.value)} placeholder={mode === "login" ? "Enter username or email" : "you@example.com"} /></label>
      {mode === "recover" && <label>Recovery code<input required type="text" autoComplete="off" value={recoveryCode} onChange={event => setRecoveryCode(event.target.value)} placeholder="Enter your saved code" /></label>}
      <label>{mode === "recover" ? "New password" : "Password"}<input required minLength={mode === "login" ? 1 : 10} maxLength={128} type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={event => setPassword(event.target.value)} placeholder={mode === "login" ? "Enter your password" : "At least 10 characters"} /></label>
      {mode !== "login" && <label>Confirm password<input required minLength={10} maxLength={128} type="password" autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} placeholder="Enter it again" /></label>}
      {mode === "login" && <div className="auth-options"><label><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} /> Remember me</label><button type="button" onClick={() => changeMode("recover")}>Forgot password?</button></div>}
      {error && <div className="auth-error" role="alert">{error}</div>}
      <button className="button full" disabled={busy} type="submit">{busy ? "Please wait…" : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Reset password"}</button>
      {mode === "recover" && <button className="auth-back" type="button" onClick={() => changeMode("login")}>← Back to sign in</button>}
    </form>
    {mode === "login" && <p className="auth-note">New to CryptoX? <button type="button" onClick={() => changeMode("register")}>Create an account</button></p>}
  </div>;
}
