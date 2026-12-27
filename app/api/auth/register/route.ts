import { env } from "cloudflare:workers";
import { createRecoveryCode, createSession, normalizeEmail, passwordDigest, recoveryDigest, requestIsSameOrigin, validEmail, validatePassword } from "../../../auth";

export async function POST(request: Request) {
  if (!requestIsSameOrigin(request)) return Response.json({ error: "Request origin was rejected." }, { status: 403 });
  const payload = await request.json() as { name?: string; email?: string; password?: string; remember?: boolean };
  const name = String(payload.name ?? "").trim().replace(/\s+/g, " ");
  const email = normalizeEmail(String(payload.email ?? ""));
  const password = String(payload.password ?? "");
  if (name.length < 2 || name.length > 80) return Response.json({ error: "Enter your full name." }, { status: 400 });
  if (!validEmail(email)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  const passwordError = validatePassword(password);
  if (passwordError) return Response.json({ error: passwordError }, { status: 400 });

  const database = env.DB;
  const existing = await database.prepare("SELECT id FROM accounts WHERE email = ?").bind(email).first();
  if (existing) return Response.json({ error: "An account already exists for this email." }, { status: 409 });

  const id = crypto.randomUUID();
  const now = Date.now();
  const credentials = await passwordDigest(password);
  const recoveryCode = createRecoveryCode();
  await database.prepare(`INSERT INTO accounts
    (id, email, display_name, role, virtual_cash, password_hash, password_salt, recovery_hash, failed_login_count, created_at, updated_at)
    VALUES (?, ?, ?, 'user', 10000, ?, ?, ?, 0, ?, ?)`)
    .bind(id, email, name, credentials.hash, credentials.salt, await recoveryDigest(recoveryCode), now, now).run();
  const conversation = await database.prepare("INSERT INTO conversations (account_id, status, priority, created_at, updated_at) VALUES (?, 'open', 'medium', ?, ?)").bind(id, now, now).run();
  await database.prepare("INSERT INTO messages (conversation_id, sender_id, sender_role, body, created_at) VALUES (?, 'cryptox', 'system', ?, ?)")
    .bind(Number(conversation.meta.last_row_id), "Hi! How can CryptoX support help today?", now).run();
  await createSession(id, payload.remember !== false);
  return Response.json({ ok: true, recoveryCode });
}
