import { getCurrentUser } from "../../auth";
import { db, ensureAccount, prices } from "../_lib/paperlane";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const conversationId = await ensureAccount(user);
  const database = db();
  const [account, holdingResults, tradeResults, withdrawalResults, messageResults] = await Promise.all([
    database.prepare("SELECT id, email, display_name AS displayName, role, virtual_cash AS virtualCash FROM accounts WHERE id = ?").bind(user.userId).first(),
    database.prepare("SELECT symbol, quantity, average_price AS averagePrice FROM holdings WHERE account_id = ? ORDER BY symbol").bind(user.userId).all(),
    database.prepare("SELECT id, symbol, side, quantity, price, total, created_at AS createdAt FROM paper_trades WHERE account_id = ? ORDER BY created_at DESC LIMIT 10").bind(user.userId).all(),
    database.prepare("SELECT id, amount, status, created_at AS createdAt, updated_at AS updatedAt FROM withdrawals WHERE account_id = ? ORDER BY created_at DESC LIMIT 25").bind(user.userId).all(),
    database.prepare("SELECT id, sender_role AS senderRole, body, created_at AS createdAt FROM messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT 100").bind(conversationId).all(),
  ]);
  return Response.json({ account, holdings: holdingResults.results, trades: tradeResults.results, withdrawals: withdrawalResults.results, conversationId, messages: messageResults.results, prices });
}
