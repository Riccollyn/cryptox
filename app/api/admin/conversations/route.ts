import { getCurrentUser } from "../../../auth";
import { db, ensureAccount, requireAdmin } from "../../_lib/paperlane";

async function adminUser() {
  const user = await getCurrentUser();
  if (!user) return null;
  await ensureAccount(user);
  return (await requireAdmin(user.userId)) ? user : null;
}

export async function GET(request: Request) {
  const user = await adminUser();
  if (!user) return Response.json({ error: "Forbidden" }, { status: 403 });
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!id) return Response.json({ error: "Conversation is required" }, { status: 400 });
  const database = db();
  const conversation = await database.prepare(`SELECT c.id, c.status, c.priority, c.assigned_to AS owner,
    a.id AS accountId, a.display_name AS name, a.email FROM conversations c
    JOIN accounts a ON a.id = c.account_id WHERE c.id = ?`).bind(id).first();
  if (!conversation) return Response.json({ error: "Conversation not found" }, { status: 404 });
  const messages = await database.prepare("SELECT id, sender_role AS senderRole, body, created_at AS createdAt FROM messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT 200").bind(id).all();
  return Response.json({ conversation, messages: messages.results });
}

export async function PATCH(request: Request) {
  const user = await adminUser();
  if (!user) return Response.json({ error: "Forbidden" }, { status: 403 });
  const payload = await request.json() as { conversationId?: number; status?: string; priority?: string; assignToMe?: boolean };
  const id = Number(payload.conversationId);
  const status = String(payload.status ?? "");
  const priority = String(payload.priority ?? "");
  if (!id) return Response.json({ error: "Conversation is required" }, { status: 400 });
  if (status && !["open", "pending", "resolved"].includes(status)) return Response.json({ error: "Invalid status" }, { status: 400 });
  if (priority && !["low", "medium", "high"].includes(priority)) return Response.json({ error: "Invalid priority" }, { status: 400 });
  const database = db();
  await database.prepare(`UPDATE conversations SET status = COALESCE(NULLIF(?, ''), status),
    priority = COALESCE(NULLIF(?, ''), priority), assigned_to = CASE WHEN ? THEN ? ELSE assigned_to END,
    updated_at = ? WHERE id = ?`).bind(status, priority, payload.assignToMe ? 1 : 0, user.displayName, Date.now(), id).run();
  return Response.json({ ok: true, status: status || undefined, priority: priority || undefined, owner: payload.assignToMe ? user.displayName : undefined });
}
