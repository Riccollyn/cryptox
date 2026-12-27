"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Role = "user" | "support" | "admin";
type Account = { id: string; name: string; email: string; balance: number; role: Role; lastActive: number };
type Conversation = { id: number; name: string; email: string; text: string; owner: string | null; status: "open" | "pending" | "resolved"; priority: "low" | "medium" | "high"; updatedAt: number };
type Message = { id: number; senderRole: "user" | "admin" | "support" | "system"; body: string; createdAt: number };
type Trade = { id: number; name: string; email: string; symbol: string; side: string; quantity: number; price: number; total: number; createdAt: number };
type Withdrawal = { id: number; accountId: string; name: string; email: string; amount: number; status: "pending" | "successful" | "rejected"; createdAt: number; updatedAt: number };
type Activity = { day: string; count: number };
type AdminData = { currentAdmin: { id: string; name: string; email: string }; accounts: Account[]; conversations: Conversation[]; trades: Trade[]; withdrawals: Withdrawal[]; activity: Activity[]; totals: { users: number; trades: number; openChats: number; pendingWithdrawals: number } };

const nav = [
  ["Overview", "⌂"], ["Users", "◎"], ["Withdrawals", "⇩"], ["Support", "□"], ["Activity", "↗"], ["Settings", "⚙"],
] as const;

const money = (value: number) => `$${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const initials = (name: string) => name.split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase() || "PL";
const relative = (value: number) => {
  const minutes = Math.max(0, Math.floor((Date.now() - Number(value)) / 60000));
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
};

export default function Admin() {
  const [active, setActive] = useState("Overview");
  const [data, setData] = useState<AdminData | null>(null);
  const [query, setQuery] = useState("");
  const [selectedChat, setSelectedChat] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [reply, setReply] = useState("");
  const [balanceAccount, setBalanceAccount] = useState<Account | null>(null);
  const [balanceValue, setBalanceValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [renderedAt] = useState(() => Date.now());

  const load = useCallback(async () => {
    const response = await fetch("/api/admin", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Unable to load the admin dashboard");
    setData(result);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => load().catch(err => setError(err.message)), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const filteredUsers = useMemo(() => (data?.accounts ?? []).filter(user => `${user.name} ${user.email} ${user.role}`.toLowerCase().includes(query.toLowerCase())), [data, query]);
  const filteredChats = useMemo(() => (data?.conversations ?? []).filter(chat => `${chat.name} ${chat.email} ${chat.text}`.toLowerCase().includes(query.toLowerCase())), [data, query]);
  const filteredTrades = useMemo(() => (data?.trades ?? []).filter(trade => `${trade.name} ${trade.email} ${trade.symbol}`.toLowerCase().includes(query.toLowerCase())), [data, query]);
  const filteredWithdrawals = useMemo(() => (data?.withdrawals ?? []).filter(withdrawal => `${withdrawal.name} ${withdrawal.email} ${withdrawal.status}`.toLowerCase().includes(query.toLowerCase())), [data, query]);

  async function openChat(chat: Conversation) {
    setSelectedChat(chat);
    setMessages([]);
    const response = await fetch(`/api/admin/conversations?id=${chat.id}`, { cache: "no-store" });
    const result = await response.json();
    if (response.ok) setMessages(result.messages ?? []); else setNotice(result.error ?? "Unable to open conversation");
  }

  async function sendReply(event: FormEvent) {
    event.preventDefault();
    if (!selectedChat || !reply.trim() || busy) return;
    setBusy(true);
    const body = reply.trim();
    const response = await fetch("/api/admin/messages", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ conversationId: selectedChat.id, body }) });
    const result = await response.json();
    if (response.ok) {
      setMessages(current => [...current, { id: Date.now(), senderRole: "admin", body, createdAt: Date.now() }]);
      setReply("");
      setSelectedChat(current => current ? { ...current, owner: data?.currentAdmin.name ?? "Admin", status: "pending" } : null);
      await load();
    } else setNotice(result.error ?? "Reply could not be sent");
    setBusy(false);
  }

  async function updateConversation(changes: { status?: string; priority?: string; assignToMe?: boolean }) {
    if (!selectedChat || busy) return;
    setBusy(true);
    const response = await fetch("/api/admin/conversations", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ conversationId: selectedChat.id, ...changes }) });
    const result = await response.json();
    if (response.ok) {
      setSelectedChat(current => current ? { ...current, ...(changes.status ? { status: changes.status as Conversation["status"] } : {}), ...(changes.priority ? { priority: changes.priority as Conversation["priority"] } : {}), ...(changes.assignToMe ? { owner: data?.currentAdmin.name ?? "Admin" } : {}) } : null);
      setNotice("Conversation updated");
      await load();
    } else setNotice(result.error ?? "Conversation could not be updated");
    setBusy(false);
  }

  async function updateUser(account: Account, action: "role" | "reset" | "balance", role?: Role, balance?: number) {
    if (busy) return;
    if (action === "reset" && !window.confirm(`Reset ${account.name}'s account balance to $10,000?`)) return;
    setBusy(true);
    const response = await fetch("/api/admin", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, accountId: account.id, role, balance }) });
    const result = await response.json();
    setNotice(response.ok ? (action === "reset" ? "Account balance reset" : action === "balance" ? `Balance updated to ${money(result.balance)}` : "Access role updated") : (result.error ?? "Update failed"));
    if (response.ok) { setBalanceAccount(null); await load(); }
    setBusy(false);
  }

  async function updateWithdrawal(withdrawal: Withdrawal, status: "successful" | "rejected") {
    if (busy || withdrawal.status !== "pending") return;
    setBusy(true);
    const response = await fetch("/api/admin", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "withdrawal", withdrawalId: withdrawal.id, status }) });
    const result = await response.json();
    setNotice(response.ok ? `Withdrawal marked ${status}` : (result.error ?? "Withdrawal update failed"));
    if (response.ok) await load();
    setBusy(false);
  }

  const maxActivity = Math.max(1, ...(data?.activity ?? []).map(item => Number(item.count)));
  const adminName = data?.currentAdmin.name?.split("@")[0] ?? "Admin";
  const openChats = (data?.conversations ?? []).filter(chat => chat.status !== "resolved");

  return <main className="app-shell admin-app">
    <header className="mobile-app-head"><Link href="/" className="brand"><span className="brand-mark">◆</span>CryptoX <small>Admin</small></Link><span className="avatar">{initials(adminName)}</span></header>
    <aside className="app-sidebar">
      <Link href="/" className="brand"><span className="brand-mark">◆</span>CryptoX <small>Admin</small></Link>
      <nav>{nav.map(([item, icon]) => <button key={item} className={active === item ? "active" : ""} onClick={() => setActive(item)}><span>{icon}</span>{item}{item === "Support" && openChats.length > 0 && <b className="nav-count">{openChats.length}</b>}</button>)}</nav>
      <div className="sidebar-foot"><small>Signed in as</small><strong>{adminName}</strong><span>{data?.currentAdmin.email}</span><a href="/dashboard">Open user dashboard →</a></div>
    </aside>

    <section className="app-main">
      <div className="app-head"><div><p className="muted">CryptoX control center</p><h1>{active}</h1></div><div className="head-tools"><label className="admin-search">⌕<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search users, chats, or activity" /></label><span className="avatar">{initials(adminName)}</span></div></div>
      {notice && <button className="toast-notice" onClick={() => setNotice("")}>{notice}<span>×</span></button>}
      {error && <div className="admin-empty"><strong>Admin data could not be loaded</strong><p>{error}</p><button className="button small" onClick={() => { setError(""); load().catch(err => setError(err.message)); }}>Try again</button></div>}
      {!data && !error && <div className="admin-empty"><strong>Loading your control center…</strong></div>}

      {data && active === "Overview" && <>
        <div className="kpi-grid">
          <article><span className="kpi-icon">◎</span><div><small>Total users</small><strong>{data.totals.users.toLocaleString()}</strong><em>Authenticated accounts</em></div></article>
          <article><span className="kpi-icon">↗</span><div><small>Orders</small><strong>{data.totals.trades.toLocaleString()}</strong><em>Recorded transactions</em></div></article>
          <article><span className="kpi-icon">□</span><div><small>Open chats</small><strong>{data.totals.openChats.toLocaleString()}</strong><em className={data.totals.openChats ? "urgent" : ""}>{data.totals.openChats ? "Needs attention" : "Inbox clear"}</em></div></article>
          <article><span className="kpi-icon">⇩</span><div><small>Pending withdrawals</small><strong>{data.totals.pendingWithdrawals.toLocaleString()}</strong><em className={data.totals.pendingWithdrawals ? "urgent" : ""}>{data.totals.pendingWithdrawals ? "Needs review" : "Queue clear"}</em></div></article>
        </div>
        <div className="admin-grid"><section className="admin-card chart-card"><div className="section-row"><div><p className="kicker">Last 7 days</p><h2>Trading activity</h2></div><button className="plain-button" onClick={() => setActive("Activity")}>View activity</button></div><div className="activity-chart"><div className="axis"><span>{maxActivity}</span><span>{Math.ceil(maxActivity / 2)}</span><span>0</span></div><div className="bars">{Array.from({ length: 7 }).map((_, index) => { const date = new Date(renderedAt - (6 - index) * 86400000); const key = date.toISOString().slice(0, 10); const count = Number(data.activity.find(item => item.day === key)?.count ?? 0); return <div key={key}><i style={{ height: `${Math.max(4, count / maxActivity * 100)}%` }}></i><small>{date.toLocaleDateString(undefined, { weekday: "short" })}</small></div>; })}</div></div></section>
          <section className="admin-card attention"><h2>Attention needed</h2><button onClick={() => setActive("Withdrawals")}><span className="red">⇩</span><strong>{data.totals.pendingWithdrawals} withdrawals pending</strong><b>›</b></button><button onClick={() => setActive("Support")}><span className="amber">□</span><strong>{openChats.filter(chat => !chat.owner).length} chats unassigned</strong><b>›</b></button><button onClick={() => setActive("Support")}><span className="amber">!</span><strong>{openChats.filter(chat => chat.priority === "high").length} high-priority chats</strong><b>›</b></button></section></div>
        <div className="admin-grid lower"><UserTable users={filteredUsers.slice(0, 5)} currentAdminId={data.currentAdmin.id} busy={busy} onRole={updateUser} onReset={updateUser} onAdjust={account => { setBalanceAccount(account); setBalanceValue(account.balance.toFixed(2)); }} title="Recent users" onViewAll={() => setActive("Users")} /><Inbox chats={filteredChats.slice(0, 5)} onOpen={openChat} title="Support inbox" onViewAll={() => setActive("Support")} /></div>
        <StatusStrip />
      </>}

      {data && active === "Users" && <section className="admin-card admin-page-card"><div className="section-row"><div><p className="kicker">Accounts</p><h2>User management</h2></div><span className="result-count">{filteredUsers.length} users</span></div><p className="admin-intro">Review balances, reset accounts, and control team access.</p><UserTable users={filteredUsers} currentAdminId={data.currentAdmin.id} busy={busy} onRole={updateUser} onReset={updateUser} onAdjust={account => { setBalanceAccount(account); setBalanceValue(account.balance.toFixed(2)); }} /></section>}

      {data && active === "Withdrawals" && <section className="admin-card admin-page-card"><div className="section-row"><div><p className="kicker">Review queue</p><h2>Withdrawal requests</h2></div><span className="result-count">{filteredWithdrawals.filter(item => item.status === "pending").length} pending</span></div><p className="admin-intro">Review each request and mark it successful or rejected. Rejected amounts return to the user balance.</p><div className="withdrawal-table"><div className="withdrawal-head"><span>User</span><span>Amount</span><span>Requested</span><span>Status</span><span>Actions</span></div>{filteredWithdrawals.map(withdrawal => <div className="withdrawal-row" key={withdrawal.id}><span><strong>{withdrawal.name}</strong><small>{withdrawal.email}</small></span><strong>{money(withdrawal.amount)}</strong><small>{relative(withdrawal.createdAt)}</small><em className={`withdrawal-status ${withdrawal.status}`}>{withdrawal.status}</em><div className="withdrawal-actions"><button disabled={busy || withdrawal.status !== "pending"} onClick={() => updateWithdrawal(withdrawal, "successful")}>Successful</button><button className="reject" disabled={busy || withdrawal.status !== "pending"} onClick={() => updateWithdrawal(withdrawal, "rejected")}>Reject</button></div></div>)}{!filteredWithdrawals.length && <div className="empty-row">No withdrawal requests found.</div>}</div></section>}

      {data && active === "Support" && <div className="support-workspace"><section className="admin-card"><div className="section-row"><div><p className="kicker">Customer service</p><h2>Support inbox</h2></div><span className="result-count">{openChats.length} open</span></div><div className="support-filters"><button className="active">All</button><button onClick={() => setQuery("high")}>High priority</button><button onClick={() => setQuery("unassigned")}>Unassigned</button></div><Inbox chats={filteredChats} onOpen={openChat} /></section><section className="admin-card support-guide"><h2>Inbox guide</h2><p>Open a conversation to read its full history, assign it to yourself, update priority, reply, or resolve the request.</p><div><span>1</span>Assign ownership</div><div><span>2</span>Reply with clear guidance</div><div><span>3</span>Resolve when complete</div></section></div>}

      {data && active === "Activity" && <section className="admin-card admin-page-card"><div className="section-row"><div><p className="kicker">Audit trail</p><h2>Order activity</h2></div><span className="result-count">{filteredTrades.length} records</span></div><p className="admin-intro">Every order is recorded with the account, asset, reference price, and time.</p><div className="trade-table"><div className="trade-head"><span>User</span><span>Order</span><span>Quantity</span><span>Reference price</span><span>Total</span><span>Time</span></div>{filteredTrades.map(trade => <div className="trade-row" key={trade.id}><span><strong>{trade.name}</strong><small>{trade.email}</small></span><em>{trade.side.toUpperCase()} {trade.symbol}</em><span>{Number(trade.quantity).toFixed(6)}</span><span>{money(trade.price)}</span><strong>{money(trade.total)}</strong><small>{relative(trade.createdAt)}</small></div>)}{!filteredTrades.length && <div className="empty-row">No orders found.</div>}</div></section>}

      {data && active === "Settings" && <div className="settings-grid"><section className="admin-card"><p className="kicker">Access</p><h2>Admin account</h2><div className="settings-profile"><i>{initials(adminName)}</i><div><strong>{adminName}</strong><small>{data.currentAdmin.email}</small></div><span className="status active">Admin</span></div><p className="admin-intro">Admin access is checked on the server for every management request.</p><a className="button secondary small" href="/logout">Sign out</a></section><section className="admin-card"><p className="kicker">Account environment</p><h2>Trading settings</h2><div className="setting-line"><span>Default account balance</span><strong>$10,000.00</strong></div><div className="setting-line"><span>Order format</span><strong>Spot</strong></div><div className="setting-line"><span>Withdrawals</span><strong>Admin review</strong></div></section></div>}
    </section>

    <nav className="mobile-nav admin-mobile-nav">{nav.slice(0, 5).map(([item, icon]) => <button key={item} className={active === item ? "active" : ""} onClick={() => setActive(item)}><span>{icon}</span>{item}</button>)}</nav>

    {selectedChat && <div className="admin-chat"><div className="chat-head"><div><strong>{selectedChat.name}</strong><small>{selectedChat.email}</small></div><button onClick={() => setSelectedChat(null)}>×</button></div><div className="chat-controls"><button onClick={() => updateConversation({ assignToMe: true })}>{selectedChat.owner ? `Assigned: ${selectedChat.owner}` : "Assign to me"}</button><select aria-label="Priority" value={selectedChat.priority} onChange={event => updateConversation({ priority: event.target.value })}><option value="low">Low priority</option><option value="medium">Medium priority</option><option value="high">High priority</option></select><select aria-label="Status" value={selectedChat.status} onChange={event => updateConversation({ status: event.target.value })}><option value="open">Open</option><option value="pending">Pending</option><option value="resolved">Resolved</option></select></div><div className="messages">{messages.map(message => <div className={message.senderRole === "user" ? "user-message" : "support-message"} key={message.id}><small>{message.senderRole === "user" ? selectedChat.name : "CryptoX support"}</small>{message.body}</div>)}{!messages.length && <div className="empty-row">Loading conversation…</div>}</div><form onSubmit={sendReply}><input aria-label="Reply" value={reply} onChange={event => setReply(event.target.value)} placeholder="Reply to this conversation…" /><button aria-label="Send reply" disabled={busy}>➤</button></form></div>}
    {balanceAccount && <div className="modal-backdrop"><form className="balance-editor" onSubmit={event => { event.preventDefault(); const nextBalance = Number(balanceValue); if (Number.isFinite(nextBalance) && nextBalance >= 0) updateUser(balanceAccount, "balance", undefined, nextBalance); }}><div className="sheet-head"><div><small>Adjust available balance</small><h2>{balanceAccount.name}</h2></div><button type="button" onClick={() => setBalanceAccount(null)}>×</button></div><div className="current-balance"><span>Current balance</span><strong>{money(balanceAccount.balance)}</strong></div><label>New available balance<div className="money-input"><span>$</span><input required min="0" max="1000000000" step="0.01" inputMode="decimal" type="number" value={balanceValue} onChange={event => setBalanceValue(event.target.value)} /></div><small>Holdings are unchanged. This adjusts the account balance only.</small></label><div className="balance-actions"><button type="button" className="button secondary small" onClick={() => setBalanceAccount(null)}>Cancel</button><button type="submit" className="button small" disabled={busy || !balanceValue}>Save balance</button></div></form></div>}
  </main>;
}

function UserTable({ users, currentAdminId, busy, onRole, onReset, onAdjust, title, onViewAll }: { users: Account[]; currentAdminId: string; busy: boolean; onRole: (account: Account, action: "role", role: Role) => void; onReset: (account: Account, action: "reset") => void; onAdjust: (account: Account) => void; title?: string; onViewAll?: () => void }) {
  return <section className={title ? "admin-card users-card" : "users-card embedded-table"}>{title && <div className="section-row"><h2>{title}</h2>{onViewAll && <button className="plain-button" onClick={onViewAll}>View all</button>}</div>}<div className="user-table"><div className="table-head"><span>Name</span><span>Email</span><span>Balance</span><span>Role</span><span>Actions</span></div>{users.map(user => <div className="table-row" key={user.id}><span><i>{initials(user.name)}</i><b>{user.name}</b></span><span>{user.email}</span><strong>{money(user.balance)}</strong><select aria-label={`Role for ${user.name}`} value={user.role} disabled={busy || user.id === currentAdminId} onChange={event => onRole(user, "role", event.target.value as Role)}><option value="user">User</option><option value="support">Support</option><option value="admin">Admin</option></select><div className="row-actions"><button className="row-action adjust" disabled={busy} onClick={() => onAdjust(user)}>Adjust</button><button className="row-action" disabled={busy} onClick={() => onReset(user, "reset")}>Reset</button></div></div>)}{!users.length && <div className="empty-row">No users found.</div>}</div></section>;
}

function Inbox({ chats, onOpen, title, onViewAll }: { chats: Conversation[]; onOpen: (chat: Conversation) => void; title?: string; onViewAll?: () => void }) {
  return <section className={title ? "admin-card inbox" : "inbox embedded-table"}>{title && <div className="section-row"><h2>{title}</h2>{onViewAll && <button className="plain-button" onClick={onViewAll}>View all</button>}</div>}{chats.map(chat => <button className="conversation" onClick={() => onOpen(chat)} key={chat.id}><i>{initials(chat.name)}</i><div><strong>{chat.name}</strong><small>{chat.text}</small></div><span>{chat.owner ?? "Unassigned"}</span><small>{relative(chat.updatedAt)}</small><em className={`priority ${chat.priority}`}>{chat.priority}</em></button>)}{!chats.length && <div className="empty-row">No support conversations found.</div>}</section>;
}

function StatusStrip() {
  return <div className="status-strip"><div><span>✓</span><p><strong>Market data</strong><small>Operational</small></p></div><div><span>✓</span><p><strong>Database</strong><small>Operational</small></p></div><div><span>✓</span><p><strong>Chat</strong><small>Operational</small></p></div><strong>All systems operational</strong></div>;
}
