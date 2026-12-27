import Link from "next/link";
import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: { searchParams?: Promise<{ returnTo?: string }> }) {
  const returnTo = (await searchParams)?.returnTo ?? "/dashboard";
  return <main className="auth-page">
    <section className="auth-brand-panel">
      <Link href="/" className="brand"><span className="brand-mark">◆</span>CryptoX</Link>
      <div><span className="eyebrow">Secure account access</span><h1>Welcome back.</h1><p>Sign in to manage your portfolio, orders, withdrawals, and support conversations.</p></div>
      <small>Protected account sessions · Encrypted passwords · Recovery access</small>
    </section>
    <section className="auth-form-panel"><LoginForm returnTo={returnTo} /></section>
  </main>;
}
