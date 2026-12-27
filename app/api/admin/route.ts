import { getCurrentUser } from "../../auth";
import { db, ensureAccount, requireAdmin } from "../_lib/paperlane";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  await ensureAccount(user);
  if (!(await requireAdmin(user.userId))) return Response.json({ error: "Forbidden" }, { status: 403 });
  const database = db();
  const [accounts, conversations, trades, withdrawals, totals, activity] = await Promise.all([
    database.prepare("SELECT id, display_name AS name, email, virtual_cash AS balance, role, updated_at AS lastActive FROM accounts ORDER BY updated_at DESC LIMIT 20").all(),
    database.prepare(`SELECT c.id, a.display_name AS name, a.email, c.status, c.priority, c.assigned_to AS owner, c.updated_at AS updatedAt,
      (SELECT body FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) AS text
      FROM conversations c JOIN accounts a ON a.id = c.account_id ORDER BY c.updated_at DESC LIMIT 20`).all(),
    database.prepare(`SELECT t.id, t.symbol, t.side, t.quantity, t.price, t.total, t.created_at AS createdAt,
      a.display_name AS name, a.email FROM paper_trades t JOIN accounts a ON a.id = t.account_id
      ORDER BY t.created_at DESC LIMIT 50`).all(),
    database.prepare(`SELECT w.id, w.account_id AS accountId, w.amount, w.status, w.created_at AS createdAt, w.updated_at AS updatedAt,
      a.display_name AS name, a.email FROM withdrawals w JOIN accounts a ON a.id = w.account_id
      ORDER BY CASE w.status WHEN 'pending' THEN 0 ELSE 1 END, w.created_at DESC LIMIT 100`).all(),
    database.prepare("SELECT (SELECT COUNT(*) FROM accounts) AS users, (SELECT COUNT(*) FROM paper_trades) AS trades, (SELECT COUNT(*) FROM conversations WHERE status != 'resolved') AS openChats, (SELECT COUNT(*) FROM withdrawals WHERE status = 'pending') AS pendingWithdrawals").first(),
    database.prepare(`SELECT date(created_at / 1000, 'unixepoch') AS day, COUNT(*) AS count
      FROM paper_trades WHERE created_at >= ? GROUP BY day ORDER BY day`).bind(Date.now() - 6 * 86400000).all(),
  ]);
  return Response.json({ currentAdmin: { id: user.userId, name: user.displayName, email: user.email }, accounts: accounts.results, conversations: conversations.results, trades: trades.results, withdrawals: withdrawals.results, activity: activity.results, totals });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  await ensureAccount(user);
  if (!(await requireAdmin(user.userId))) return Response.json({ error: "Forbidden" }, { status: 403 });

  const payload = await request.json() as { action?: string; accountId?: string; role?: string; balance?: number; withdrawalId?: number; status?: string };
  const database = db();

  if (payload.action === "withdrawal") {
    const withdrawalId = Number(payload.withdrawalId);
    const status = String(payload.status ?? "");
    if (!Number.isInteger(withdrawalId) || !["successful", "rejected"].includes(status)) return Response.json({ error: "Invalid withdrawal update" }, { status: 400 });
    const withdrawal = await database.prepare("SELECT id, account_id AS accountId, amount, status FROM withdrawals WHERE id = ?").bind(withdrawalId).first<{ id: number; accountId: string; amount: number; status: string }>();
    if (!withdrawal) return Response.json({ error: "Withdrawal not found" }, { status: 404 });
    if (withdrawal.status !== "pending") return Response.json({ error: "This withdrawal has already been reviewed" }, { status: 409 });
    const now = Date.now();
    const statements = [];
    if (status === "rejected") statements.push(database.prepare("UPDATE accounts SET virtual_cash = virtual_cash + ?, updated_at = ? WHERE id = ? AND EXISTS (SELECT 1 FROM withdrawals WHERE id = ? AND status = 'pending')").bind(Number(withdrawal.amount), now, withdrawal.accountId, withdrawalId));
    statements.push(database.prepare("UPDATE withdrawals SET status = ?, reviewed_by = ?, updated_at = ? WHERE id = ? AND status = 'pending'").bind(status, user.userId, now, withdrawalId));
    await database.batch(statements);
    return Response.json({ ok: true, status });
  }

  const accountId = String(payload.accountId ?? "");
  if (!accountId) return Response.json({ error: "Account is required" }, { status: 400 });
  const account = await database.prepare("SELECT id, role FROM accounts WHERE id = ?").bind(accountId).first<{ id: string; role: string }>();
  if (!account) return Response.json({ error: "Account not found" }, { status: 404 });

  if (payload.action === "role") {
    if (accountId === user.userId) return Response.json({ error: "You cannot change your own admin role" }, { status: 400 });
    const role = String(payload.role ?? "");
    if (!["user", "support", "admin"].includes(role)) return Response.json({ error: "Invalid role" }, { status: 400 });
    await database.prepare("UPDATE accounts SET role = ?, updated_at = ? WHERE id = ?").bind(role, Date.now(), accountId).run();
    return Response.json({ ok: true, role });
  }

  if (payload.action === "reset") {
    await database.batch([
      database.prepare("DELETE FROM paper_trades WHERE account_id = ?").bind(accountId),
      database.prepare("DELETE FROM holdings WHERE account_id = ?").bind(accountId),
      database.prepare("UPDATE accounts SET virtual_cash = 10000, updated_at = ? WHERE id = ?").bind(Date.now(), accountId),
    ]);
    return Response.json({ ok: true, balance: 10000 });
  }

  if (payload.action === "balance") {
    const balance = Number(payload.balance);
    if (!Number.isFinite(balance) || balance < 0 || balance > 1000000000) {
      return Response.json({ error: "Balance must be between $0 and $1,000,000,000" }, { status: 400 });
    }
    const roundedBalance = Math.round(balance * 100) / 100;
    await database.prepare("UPDATE accounts SET virtual_cash = ?, updated_at = ? WHERE id = ?").bind(roundedBalance, Date.now(), accountId).run();
    return Response.json({ ok: true, balance: roundedBalance });
  }

  return Response.json({ error: "Invalid action" }, { status: 400 });
}
