import { getCurrentUser } from "../../auth";
import { db, ensureAccount } from "../_lib/paperlane";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  await ensureAccount(user);
  const database = db();
  const [results, account] = await Promise.all([
    database.prepare("SELECT id, amount, status, created_at AS createdAt, updated_at AS updatedAt FROM withdrawals WHERE account_id = ? ORDER BY created_at DESC LIMIT 25").bind(user.userId).all(),
    database.prepare("SELECT virtual_cash AS balance FROM accounts WHERE id = ?").bind(user.userId).first<{ balance: number }>(),
  ]);
  return Response.json({ withdrawals: results.results, balance: Number(account?.balance ?? 0) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  await ensureAccount(user);
  const payload = await request.json() as { amount?: number };
  const amount = Math.round(Number(payload.amount) * 100) / 100;
  if (!Number.isFinite(amount) || amount < 10) return Response.json({ error: "Minimum withdrawal is $10.00" }, { status: 400 });
  const database = db();
  const account = await database.prepare("SELECT virtual_cash AS balance FROM accounts WHERE id = ?").bind(user.userId).first<{ balance: number }>();
  if (!account || amount > Number(account.balance)) return Response.json({ error: "Withdrawal exceeds your available balance" }, { status: 400 });
  const now = Date.now();
  const results = await database.batch([
    database.prepare("UPDATE accounts SET virtual_cash = virtual_cash - ?, updated_at = ? WHERE id = ? AND virtual_cash >= ?").bind(amount, now, user.userId, amount),
    database.prepare("INSERT INTO withdrawals (account_id, amount, status, created_at, updated_at) SELECT ?, ?, 'pending', ?, ? WHERE changes() > 0").bind(user.userId, amount, now, now),
  ]);
  const id = Number(results[1]?.meta?.last_row_id ?? 0);
  if (!id) return Response.json({ error: "Withdrawal could not be created" }, { status: 409 });
  return Response.json({ withdrawal: { id, amount, status: "pending", createdAt: now, updatedAt: now }, balance: Number(account.balance) - amount });
}
