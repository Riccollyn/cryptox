import { env } from "cloudflare:workers";
import { createRecoveryCode, createSession, normalizeEmail, passwordDigest, recoveryDigest, requestIsSameOrigin, validatePassword } from "../../../auth";

type RecoveryAccount = { id: string; recoveryHash: string | null };

export async function POST(request: Request) {
  if (!requestIsSameOrigin(request)) return Response.json({ error: "Request origin was rejected." }, { status: 403 });
  const payload = await request.json() as { email?: string; recoveryCode?: string; password?: string };
  const email = normalizeEmail(String(payload.email ?? ""));
  const password = String(payload.password ?? "");
  const passwordError = validatePassword(password);
  if (passwordError) return Response.json({ error: passwordError }, { status: 400 });
  const database = env.DB;
  const account = await database.prepare("SELECT id, recovery_hash AS recoveryHash FROM accounts WHERE email = ?").bind(email).first<RecoveryAccount>();
  const suppliedRecoveryHash = await recoveryDigest(String(payload.recoveryCode ?? ""));
  if (!account?.recoveryHash || suppliedRecoveryHash !== account.recoveryHash) return Response.json({ error: "Email or recovery code is incorrect." }, { status: 401 });
  const credentials = await passwordDigest(password);
  const recoveryCode = createRecoveryCode();
  const now = Date.now();
  await database.batch([
    database.prepare("UPDATE accounts SET password_hash = ?, password_salt = ?, recovery_hash = ?, failed_login_count = 0, locked_until = NULL, updated_at = ? WHERE id = ?").bind(credentials.hash, credentials.salt, await recoveryDigest(recoveryCode), now, account.id),
    database.prepare("DELETE FROM sessions WHERE account_id = ?").bind(account.id),
  ]);
  await createSession(account.id);
  return Response.json({ ok: true, recoveryCode });
}
