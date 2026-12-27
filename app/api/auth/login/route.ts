import { env } from "cloudflare:workers";
import { createSession, normalizeEmail, passwordMatches, requestIsSameOrigin } from "../../../auth";

type LoginAccount = { id: string; role: string; passwordHash: string | null; passwordSalt: string | null; failedLoginCount: number; lockedUntil: number | null };

export async function POST(request: Request) {
  if (!requestIsSameOrigin(request)) return Response.json({ error: "Request origin was rejected." }, { status: 403 });
  const payload = await request.json() as { email?: string; password?: string; remember?: boolean };
  const email = normalizeEmail(String(payload.email ?? ""));
  const password = String(payload.password ?? "");
  const database = env.DB;
  const account = await database.prepare("SELECT id, role, password_hash AS passwordHash, password_salt AS passwordSalt, failed_login_count AS failedLoginCount, locked_until AS lockedUntil FROM accounts WHERE email = ?")
    .bind(email).first<LoginAccount>();
  const now = Date.now();
  if (account?.lockedUntil && Number(account.lockedUntil) > now) return Response.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  const valid = Boolean(account?.passwordHash && account.passwordSalt && await passwordMatches(password, account.passwordSalt, account.passwordHash));
  if (!account || !valid) {
    if (account) {
      const attempts = Number(account.failedLoginCount ?? 0) + 1;
      const lockedUntil = attempts >= 5 ? now + 15 * 60 * 1000 : null;
      await database.prepare("UPDATE accounts SET failed_login_count = ?, locked_until = ?, updated_at = ? WHERE id = ?").bind(lockedUntil ? 0 : attempts, lockedUntil, now, account.id).run();
    }
    return Response.json({ error: "Username or password is incorrect." }, { status: 401 });
  }
  await database.prepare("UPDATE accounts SET failed_login_count = 0, locked_until = NULL, updated_at = ? WHERE id = ?").bind(now, account.id).run();
  await createSession(account.id, payload.remember !== false);
  return Response.json({ ok: true, role: account.role });
}
