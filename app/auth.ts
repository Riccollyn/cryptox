import { env } from "cloudflare:workers";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

export type AuthUser = { userId: string; displayName: string; email: string; role: "user" | "support" | "admin" };

const SESSION_COOKIE = "cryptox_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const PASSWORD_ITERATIONS = 100_000;

function database() {
  if (!env.DB) throw new Error("Database binding is unavailable");
  return env.DB;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const id = await sha256(token);
  const user = await database().prepare(`SELECT a.id AS userId, a.display_name AS displayName, a.email, a.role
    FROM sessions s JOIN accounts a ON a.id = s.account_id
    WHERE s.id = ? AND s.expires_at > ?`).bind(id, Date.now()).first<AuthUser>();
  return user ?? null;
}

export async function requireCurrentUser(returnTo: string): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (user) return user;
  redirect(`/login?returnTo=${encodeURIComponent(safeReturnTo(returnTo))}`);
}

export async function createSession(userId: string, remember = true) {
  const token = randomToken(32);
  const id = await sha256(token);
  const now = Date.now();
  const expiresAt = now + (remember ? SESSION_TTL_MS : 24 * 60 * 60 * 1000);
  await database().batch([
    database().prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now),
    database().prepare("INSERT INTO sessions (id, account_id, expires_at, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?)").bind(id, userId, expiresAt, now, now),
  ]);
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires: new Date(expiresAt) });
}

export async function clearSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await database().prepare("DELETE FROM sessions WHERE id = ?").bind(await sha256(token)).run();
  store.set(SESSION_COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires: new Date(0) });
}

export async function passwordDigest(password: string, salt = randomToken(16)) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: PASSWORD_ITERATIONS }, material, 256);
  return { hash: bytesToBase64Url(new Uint8Array(bits)), salt };
}

export async function passwordMatches(password: string, salt: string, expected: string) {
  const actual = (await passwordDigest(password, salt)).hash;
  if (actual.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < actual.length; index += 1) difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
  return difference === 0;
}

export function validatePassword(password: string) {
  if (password.length < 10 || password.length > 128) return "Use 10–128 characters for your password.";
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) return "Include an uppercase letter, lowercase letter, and number.";
  return null;
}

export function normalizeEmail(value: string) { return value.trim().toLowerCase(); }
export function validEmail(value: string) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254; }
export function createRecoveryCode() { return `${randomToken(6)}-${randomToken(6)}`; }
export async function recoveryDigest(code: string) { return sha256(code.trim().toLowerCase()); }

export function requestIsSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

export async function getLegacyOpenAIUser() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("oai-authenticated-user-id");
  const email = requestHeaders.get("oai-authenticated-user-email");
  if (!userId || !email) return null;
  return { userId, email: normalizeEmail(email) };
}

export async function requireLegacyOpenAIUser(returnTo: string) {
  const user = await getLegacyOpenAIUser();
  if (user) return user;
  redirect(`/signin-with-chatgpt?return_to=${encodeURIComponent(safeReturnTo(returnTo))}`);
}

function safeReturnTo(value: string) { return value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard"; }
function randomToken(bytes: number) { const value = new Uint8Array(bytes); crypto.getRandomValues(value); return bytesToBase64Url(value); }
function bytesToBase64Url(value: Uint8Array) { return btoa(String.fromCharCode(...value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, ""); }
async function sha256(value: string) { return bytesToBase64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)))); }
