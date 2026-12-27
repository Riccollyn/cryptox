import { getCurrentUser } from "../../auth";
import { db, ensureAccount, prices } from "../_lib/paperlane";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  await ensureAccount(user);
  const payload = await request.json() as { symbol?: string; side?: string; amount?: number; quantity?: number };
  const symbol = String(payload.symbol ?? "").toUpperCase();
  const side = payload.side === "sell" ? "sell" : "buy";
  const price = prices[symbol];
  if (!price) return Response.json({ error: "Invalid asset" }, { status: 400 });
  const database = db();
  const account = await database.prepare("SELECT virtual_cash AS virtualCash FROM accounts WHERE id = ?").bind(user.userId).first<{ virtualCash: number }>();
  if (!account) return Response.json({ error: "Account not found" }, { status: 404 });
  const now = Date.now();

  if (side === "sell") {
    const quantity = Number(payload.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) return Response.json({ error: "Enter a valid quantity" }, { status: 400 });
    const holding = await database.prepare("SELECT quantity FROM holdings WHERE account_id = ? AND symbol = ?").bind(user.userId, symbol).first<{ quantity: number }>();
    if (!holding || quantity > Number(holding.quantity) + 1e-10) return Response.json({ error: `You do not have enough ${symbol}` }, { status: 400 });
    const total = quantity * price;
    await database.batch([
      database.prepare("UPDATE holdings SET quantity = quantity - ?, updated_at = ? WHERE account_id = ? AND symbol = ? AND quantity >= ?").bind(quantity, now, user.userId, symbol, quantity),
      database.prepare("UPDATE accounts SET virtual_cash = virtual_cash + ?, updated_at = ? WHERE id = ?").bind(total, now, user.userId),
      database.prepare("INSERT INTO paper_trades (account_id, symbol, side, quantity, price, total, created_at) VALUES (?, ?, 'sell', ?, ?, ?, ?)").bind(user.userId, symbol, quantity, price, total, now),
    ]);
    await database.prepare("DELETE FROM holdings WHERE account_id = ? AND symbol = ? AND quantity < 0.0000000001").bind(user.userId, symbol).run();
    return Response.json({ ok: true, side, symbol, quantity, price, total, virtualCash: account.virtualCash + total });
  }

  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount <= 0) return Response.json({ error: "Enter a valid amount" }, { status: 400 });
  if (amount > account.virtualCash) return Response.json({ error: "Not enough available balance" }, { status: 400 });
  const quantity = amount / price;
  await database.batch([
    database.prepare("UPDATE accounts SET virtual_cash = virtual_cash - ?, updated_at = ? WHERE id = ? AND virtual_cash >= ?").bind(amount, now, user.userId, amount),
    database.prepare(`INSERT INTO holdings (account_id, symbol, quantity, average_price, updated_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(account_id, symbol) DO UPDATE SET average_price = ((holdings.quantity * holdings.average_price) + excluded.quantity * excluded.average_price) / (holdings.quantity + excluded.quantity), quantity = holdings.quantity + excluded.quantity, updated_at = excluded.updated_at`).bind(user.userId, symbol, quantity, price, now),
    database.prepare("INSERT INTO paper_trades (account_id, symbol, side, quantity, price, total, created_at) VALUES (?, ?, 'buy', ?, ?, ?, ?)").bind(user.userId, symbol, quantity, price, amount, now),
  ]);
  return Response.json({ ok: true, side, symbol, quantity, price, amount, total: amount, virtualCash: account.virtualCash - amount });
}
