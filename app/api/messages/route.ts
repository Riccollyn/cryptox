import { getCurrentUser } from "../../auth";
import { db, ensureAccount } from "../_lib/paperlane";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const conversationId = await ensureAccount(user);
  const payload = await request.json() as { body?: string };
  const body = String(payload.body ?? "").trim().slice(0, 2000);
  if (!body) return Response.json({ error: "Message is required" }, { status: 400 });
  const now = Date.now();
  const database = db();
  await database.batch([
    database.prepare("INSERT INTO messages (conversation_id, sender_id, sender_role, body, created_at) VALUES (?, ?, 'user', ?, ?)").bind(conversationId, user.userId, body, now),
    database.prepare("UPDATE conversations SET status = 'open', updated_at = ? WHERE id = ?").bind(now, conversationId),
  ]);
  return Response.json({ ok: true, body, createdAt: now });
}
