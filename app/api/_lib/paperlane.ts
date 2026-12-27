import { env } from "cloudflare:workers";
import type { AuthUser } from "../../auth";

export const prices: Record<string, number> = {
  BTC: 67420.18, ETH: 3512.94, SOL: 171.38, BNB: 792.46, XRP: 2.18,
  ADA: 0.84, DOGE: 0.23, AVAX: 33.42, LINK: 18.64,
};

export function db() {
  if (!env.DB) throw new Error("Database binding is unavailable");
  return env.DB;
}

export async function ensureAccount(user: AuthUser) {
  const database = db();
  const now = Date.now();
  await database.prepare(`
    INSERT INTO accounts (id, email, display_name, role, virtual_cash, created_at, updated_at)
    VALUES (?, ?, ?, 'user', 10000, ?, ?)
    ON CONFLICT(id) DO UPDATE SET email = excluded.email, display_name = excluded.display_name, updated_at = excluded.updated_at
  `).bind(user.userId, user.email, user.displayName, now, now).run();
  await database.prepare("UPDATE messages SET sender_id = 'cryptox', body = ? WHERE sender_id = 'paperlane' AND sender_role = 'system'").bind("Hi! How can CryptoX support help today?").run();
  let conversation = await database.prepare("SELECT id FROM conversations WHERE account_id = ? AND status != 'resolved' ORDER BY updated_at DESC LIMIT 1").bind(user.userId).first<{ id: number }>();
  if (!conversation) {
    const created = await database.prepare("INSERT INTO conversations (account_id, status, priority, created_at, updated_at) VALUES (?, 'open', 'medium', ?, ?)").bind(user.userId, now, now).run();
    const id = Number(created.meta.last_row_id);
    await database.prepare("INSERT INTO messages (conversation_id, sender_id, sender_role, body, created_at) VALUES (?, 'cryptox', 'system', ?, ?)").bind(id, "Hi! How can CryptoX support help today?", now).run();
    conversation = { id };
  }
  return conversation.id;
}

export async function requireAdmin(userId: string) {
  const account = await db().prepare("SELECT role FROM accounts WHERE id = ?").bind(userId).first<{ role: string }>();
  return account?.role === "admin" || account?.role === "support";
}
