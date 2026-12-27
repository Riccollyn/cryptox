import { getCurrentUser } from "../../../auth";
import { db, ensureAccount, requireAdmin } from "../../_lib/paperlane";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  await ensureAccount(user);
  if (!(await requireAdmin(user.userId))) return Response.json({ error: "Forbidden" }, { status: 403 });
  const payload = await request.json() as { conversationId?: number; body?: string };
  const conversationId = Number(payload.conversationId);
  const body = String(payload.body ?? "").trim().slice(0, 2000);
  if (!conversationId || !body) return Response.json({ error: "Invalid message" }, { status: 400 });
  const now = Date.now();
  const database = db();
  await database.batch([
    database.prepare("INSERT INTO messages (conversation_id, sender_id, sender_role, body, created_at) VALUES (?, ?, 'admin', ?, ?)").bind(conversationId, user.userId, body, now),
    database.prepare("UPDATE conversations SET assigned_to = ?, status = 'pending', updated_at = ? WHERE id = ?").bind(user.displayName, now, conversationId),
  ]);
  return Response.json({ ok: true, body, createdAt: now });
}
