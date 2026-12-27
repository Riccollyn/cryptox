"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { LanguageSwitcher, useLanguage } from "../i18n";
import { useDashboardIdentity } from "./identity";

type Asset = { symbol: string; name: string; price: number; change: number; tone: string };
type Holding = { symbol: string; quantity: number; averagePrice: number };
type Trade = { id: number; symbol: string; side: string; quantity: number; total: number; createdAt: number };
type Withdrawal = { id: number; amount: number; status: "pending" | "successful" | "rejected"; createdAt: number; updatedAt: number };
type ChartPeriod = "1D" | "1W" | "1M";
const assets: Asset[] = [
  { symbol: "BTC", name: "Bitcoin", price: 67420.18, change: 2.31, tone: "orange" },
  { symbol: "ETH", name: "Ethereum", price: 3512.94, change: 1.62, tone: "violet" },
  { symbol: "SOL", name: "Solana", price: 171.38, change: 1.08, tone: "dark" },
  { symbol: "BNB", name: "BNB", price: 792.46, change: 0.74, tone: "yellow" },
  { symbol: "XRP", name: "XRP", price: 2.18, change: 1.27, tone: "blue" },
  { symbol: "ADA", name: "Cardano", price: 0.84, change: 0.91, tone: "cyan" },
  { symbol: "DOGE", name: "Dogecoin", price: 0.23, change: 2.04, tone: "gold" },
  { symbol: "AVAX", name: "Avalanche", price: 33.42, change: 1.13, tone: "red" },
  { symbol: "LINK", name: "Chainlink", price: 18.64, change: 0.68, tone: "navy" },
];

const shortName = (value: string) => value.trim().split(/[ @]/)[0] || "Account";

export default function Dashboard() {
  const authenticatedName = useDashboardIdentity();
  const { language } = useLanguage();
  const [selected, setSelected] = useState(assets[0]);
  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>("1D");
  const [cash, setCash] = useState(10000);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [recentTrades, setRecentTrades] = useState<Trade[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [amount, setAmount] = useState("500");
  const [sellQuantity, setSellQuantity] = useState("");
  const [orderSide, setOrderSide] = useState<"buy" | "sell">("buy");
  const [showOrder, setShowOrder] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("100");
  const [chatOpen, setChatOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState(["Hi! How can CryptoX support help today?"]);
  const [userName, setUserName] = useState(() => shortName(authenticatedName));
  const [notice, setNotice] = useState("");
  const chartRef = useRef<HTMLCanvasElement>(null);
  const locale = language === "ms" ? "ms-MY" : language === "zh" ? "zh-CN" : "en-MY";
  const currentDate = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const portfolioValue = holdings.reduce((sum, holding) => sum + holding.quantity * (assets.find(asset => asset.symbol === holding.symbol)?.price ?? holding.averagePrice), 0);
  const total = cash + portfolioValue;
  const chartPoints = useMemo(() => {
    const count = chartPeriod === "1D" ? 48 : chartPeriod === "1W" ? 56 : 60;
    const seed = selected.symbol.split("").reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
    const periodScale = chartPeriod === "1D" ? 0.012 : chartPeriod === "1W" ? 0.035 : 0.075;
    return Array.from({ length: count }, (_, index) => {
      const progress = index / (count - 1);
      const wave = Math.sin(progress * 9 + seed) * 0.32 + Math.sin(progress * 23 + seed * 0.4) * 0.13;
      const drift = (progress - 0.5) * selected.change / 100;
      return selected.price * (1 + wave * periodScale + drift);
    });
  }, [chartPeriod, selected]);

  useEffect(() => {
    let active = true;
    fetch("/api/account").then(async (response) => {
      if (!response.ok) throw new Error("Unable to load account");
      return response.json();
    }).then((data) => {
      if (!active) return;
      setCash(Number(data.account?.virtualCash ?? 10000));
      setHoldings(Array.isArray(data.holdings) ? data.holdings.map((item: Holding) => ({ symbol: item.symbol, quantity: Number(item.quantity), averagePrice: Number(item.averagePrice) })) : []);
      setRecentTrades(Array.isArray(data.trades) ? data.trades.map((item: Trade) => ({ ...item, quantity: Number(item.quantity), total: Number(item.total), createdAt: Number(item.createdAt) })) : []);
      setWithdrawals(Array.isArray(data.withdrawals) ? data.withdrawals.map((item: Withdrawal) => ({ ...item, amount: Number(item.amount), createdAt: Number(item.createdAt), updatedAt: Number(item.updatedAt) })) : []);
      setUserName(shortName(String(data.account?.displayName ?? authenticatedName)));
      if (Array.isArray(data.messages) && data.messages.length) setMessages(data.messages.map((item: { body: string }) => item.body));
    }).catch(() => setNotice("Your saved account will appear when the database is ready."));
    return () => { active = false; };
  }, [authenticatedName]);

  useEffect(() => {
    const refresh = () => fetch("/api/withdrawals", { cache: "no-store" }).then(response => response.ok ? response.json() : null).then(data => { if (data) { setCash(Number(data.balance)); setWithdrawals(Array.isArray(data.withdrawals) ? data.withdrawals.map((item: Withdrawal) => ({ ...item, amount: Number(item.amount), createdAt: Number(item.createdAt), updatedAt: Number(item.updatedAt) })) : []); } }).catch(() => undefined);
    const timer = window.setInterval(refresh, 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const canvas = chartRef.current;
    if (!canvas) return;
    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const context = canvas.getContext("2d");
      if (!context) return;
      context.scale(ratio, ratio);
      const padding = 16;
      const chartWidth = width - padding * 2;
      const chartHeight = height - padding * 2;
      const min = Math.min(...chartPoints);
      const max = Math.max(...chartPoints);
      const range = Math.max(max - min, selected.price * 0.001);
      context.strokeStyle = "#e5ece7";
      context.lineWidth = 1;
      for (let row = 0; row <= 4; row += 1) {
        const y = padding + chartHeight * row / 4;
        context.beginPath(); context.moveTo(padding, y); context.lineTo(width - padding, y); context.stroke();
      }
      const coordinates = chartPoints.map((point, index) => ({ x: padding + chartWidth * index / (chartPoints.length - 1), y: padding + (max - point) / range * chartHeight }));
      const fill = context.createLinearGradient(0, padding, 0, height - padding);
      fill.addColorStop(0, "rgba(19,165,86,.22)"); fill.addColorStop(1, "rgba(19,165,86,0)");
      context.beginPath(); context.moveTo(coordinates[0].x, height - padding); coordinates.forEach(point => context.lineTo(point.x, point.y)); context.lineTo(coordinates[coordinates.length - 1].x, height - padding); context.closePath(); context.fillStyle = fill; context.fill();
      context.beginPath(); coordinates.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y)); context.strokeStyle = "#13a556"; context.lineWidth = 2.5; context.lineJoin = "round"; context.lineCap = "round"; context.stroke();
      const latest = coordinates[coordinates.length - 1]; context.beginPath(); context.arc(latest.x, latest.y, 4.5, 0, Math.PI * 2); context.fillStyle = "#13a556"; context.fill(); context.strokeStyle = "white"; context.lineWidth = 2; context.stroke();
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [chartPoints, selected.price]);

  const selectedUnits = useMemo(() => Number(amount || 0) / selected.price, [amount, selected]);
  const selectedHolding = holdings.find(holding => holding.symbol === selected.symbol);
  const sellUnits = Number(sellQuantity || 0);
  const sellTotal = sellUnits * selected.price;
  function openOrder(side: "buy" | "sell", asset = selected) {
    setSelected(asset);
    setOrderSide(side);
    setSellQuantity("");
    setShowOrder(true);
  }
  async function submitOrder(event: FormEvent) {
    event.preventDefault();
    const spend = Math.min(Number(amount || 0), cash);
    const quantity = Number(sellQuantity || 0);
    if (orderSide === "buy" && (!spend || spend <= 0)) return;
    if (orderSide === "sell" && (!quantity || quantity <= 0 || quantity > Number(selectedHolding?.quantity ?? 0))) { setNotice(`Enter a ${selected.symbol} quantity you own.`); return; }
    const response = await fetch("/api/trades", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(orderSide === "buy" ? { side: "buy", symbol: selected.symbol, amount: spend } : { side: "sell", symbol: selected.symbol, quantity }) });
    const result = await response.json();
    if (!response.ok) { setNotice(result.error ?? "The order could not be placed."); return; }
    setCash(Number(result.virtualCash));
    setHoldings(current => orderSide === "buy" ? (() => { const existing = current.find(item => item.symbol === selected.symbol); return existing ? current.map(item => item.symbol === selected.symbol ? { ...item, quantity: item.quantity + Number(result.quantity) } : item) : [...current, { symbol: selected.symbol, quantity: Number(result.quantity), averagePrice: selected.price }]; })() : current.map(item => item.symbol === selected.symbol ? { ...item, quantity: Math.max(0, item.quantity - Number(result.quantity)) } : item).filter(item => item.quantity > 0.0000000001));
    setRecentTrades(current => [{ id: Date.now(), symbol: selected.symbol, side: orderSide, quantity: Number(result.quantity), total: Number(result.total), createdAt: Date.now() }, ...current].slice(0, 10));
    setNotice(`${orderSide === "buy" ? "Buy" : "Sell"} completed: ${Number(result.quantity).toFixed(6)} ${selected.symbol}`);
    setShowOrder(false);
  }
  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    if (!message.trim()) return;
    const outgoing = message.trim();
    const response = await fetch("/api/messages", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body: outgoing }) });
    if (!response.ok) { setNotice("Your message could not be sent."); return; }
    setMessages((current) => [...current, outgoing]);
    setMessage("");
  }
  async function submitWithdrawal(event: FormEvent) {
    event.preventDefault();
    const requested = Number(withdrawAmount);
    if (!Number.isFinite(requested) || requested < 10 || requested > cash) { setNotice("Enter an amount between $10 and your available balance."); return; }
    const response = await fetch("/api/withdrawals", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ amount: requested }) });
    const result = await response.json();
    if (!response.ok) { setNotice(result.error ?? "Withdrawal request could not be submitted."); return; }
    setCash(Number(result.balance));
    setWithdrawals(current => [result.withdrawal, ...current]);
    setNotice("Withdrawal request submitted for admin review.");
    setShowWithdraw(false);
  }

  return <main className="app-shell user-app">
    <header className="mobile-app-head"><Link href="/" className="brand"><span className="brand-mark">◆</span>CryptoX</Link><div className="mobile-user-tools"><LanguageSwitcher className="dashboard-language" /><span className="avatar">{userName.slice(0,2).toUpperCase()}</span><a className="mobile-logout" href="/logout">Log out</a></div></header>
    <aside className="app-sidebar">
      <Link href="/" className="brand"><span className="brand-mark">◆</span>CryptoX</Link>
      <div className="mode-label"><span></span> Spot trading account</div>
      <nav><a className="active" href="#home"><span>⌂</span>Home</a><a href="#markets"><span>▥</span>Markets</a><a href="#holdings"><span>◉</span>Your crypto</a><a href="#withdrawals"><span>⇩</span>Withdrawals</a><a href="#activity"><span>▤</span>Activity</a><button onClick={() => setChatOpen(true)}><span>◯</span>Support</button></nav>
      <div className="sidebar-foot"><small>Available balance</small><strong>${cash.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</strong><Link href="/">← Back to website</Link><a className="logout-link" href="/logout">↪ Log out</a></div>
    </aside>
    <section className="app-main" id="home">
      <div className="app-head"><div><p className="muted">{currentDate}</p><h1>Welcome back, {userName}</h1></div><div className="head-tools"><button aria-label="Notifications">●</button><LanguageSwitcher className="dashboard-language" /><div className="dashboard-user"><strong>{userName}</strong><span className="avatar">{userName.slice(0,2).toUpperCase()}</span></div></div></div>
      <div className="notice"><span>✓</span><div><strong>Spot trading account</strong><small>Orders, balances, and withdrawal requests are recorded in your account.</small></div></div>
      {notice && <div className="toast-notice" role="status" aria-live="polite">{notice}<button type="button" aria-label="Dismiss notification" onClick={() => setNotice("")}>×</button></div>}
      <div className="user-grid">
        <section className="balance-card main-balance"><div><span>Total portfolio value</span><strong>${total.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</strong><small className="positive">+$131.75 this week</small></div><div className="mini-chart"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></section>
        <section className="cash-card"><span>Available balance</span><strong>${cash.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</strong><div className="cash-actions"><button className="button small" onClick={() => openOrder("buy")}>Trade now</button><button className="button secondary small" onClick={() => setShowWithdraw(true)}>Withdraw</button></div></section>
      </div>
      <section className="dashboard-section market-chart" id="chart"><div className="chart-heading"><div className="chart-asset"><span className={`coin ${selected.tone}`}>{selected.symbol[0]}</span><div><p className="kicker">Market chart</p><h2>{selected.name} <small>{selected.symbol} / USD</small></h2></div></div><div className="chart-price"><strong>${selected.price.toLocaleString(undefined,{minimumFractionDigits:selected.price < 10 ? 2 : 2,maximumFractionDigits:2})}</strong><small className="positive">+{selected.change}% today</small></div><div className="chart-periods">{(["1D","1W","1M"] as ChartPeriod[]).map(period => <button type="button" className={chartPeriod === period ? "active" : ""} onClick={() => setChartPeriod(period)} key={period}>{period}</button>)}</div></div><div className="chart-canvas"><canvas ref={chartRef} role="img" aria-label={`${selected.name} ${chartPeriod} price chart`}></canvas></div><div className="chart-axis-labels"><span>Earlier</span><span>Now</span></div></section>
      <section className="dashboard-section" id="withdrawals"><div className="section-row"><div><p className="kicker">Funds</p><h2>Withdrawals</h2></div><button className="button small" onClick={() => setShowWithdraw(true)}>New withdrawal</button></div><div className="withdrawal-history">{withdrawals.map(withdrawal => <article key={withdrawal.id}><div><strong>${withdrawal.amount.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</strong><small>{new Date(withdrawal.createdAt).toLocaleDateString()}</small></div><em className={`withdrawal-status ${withdrawal.status}`}>{withdrawal.status}</em></article>)}{!withdrawals.length && <div className="empty-row">No withdrawal requests yet.</div>}</div></section>
      <section className="dashboard-section" id="markets"><div className="section-row"><div><p className="kicker">Markets</p><h2>Choose a crypto</h2></div><span className="result-count">{assets.length} assets</span></div>
        <div className="asset-grid">{assets.map(asset => <button key={asset.symbol} onClick={() => setSelected(asset)} className={`asset-card ${selected.symbol === asset.symbol ? "selected" : ""}`}><span className={`coin ${asset.tone}`}>{asset.symbol[0]}</span><div><strong>{asset.name}</strong><small>{asset.symbol} / USD</small></div><div><strong>${asset.price.toLocaleString()}</strong><small className="positive">+{asset.change}% today</small></div><span className="select-dot">✓</span></button>)}</div>
      </section>
      <section className="dashboard-section" id="holdings"><div className="section-row"><div><p className="kicker">Portfolio</p><h2>Your crypto</h2></div><button className="plain-button">View activity</button></div>
        {holdings.map(holding => { const asset = assets.find(item => item.symbol === holding.symbol); const currentPrice = asset?.price ?? holding.averagePrice; const value = holding.quantity * currentPrice; const returnValue = value - holding.quantity * holding.averagePrice; return <div className="holding-card" key={holding.symbol}><span className={`coin ${asset?.tone ?? "dark"}`}>{holding.symbol[0]}</span><div><strong>{asset?.name ?? holding.symbol}</strong><small>{holding.quantity.toFixed(6)} {holding.symbol} · Account holding</small></div><div><small>Current value</small><strong>${value.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</strong></div><div><small>Return</small><strong className={returnValue >= 0 ? "positive" : "negative"}>{returnValue >= 0 ? "+" : "-"}${Math.abs(returnValue).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</strong></div>{asset && <button className="holding-sell" onClick={() => openOrder("sell", asset)}>Sell</button>}</div>; })}
        {!holdings.length && <div className="empty-row">Your crypto holdings will appear here after your first order.</div>}
      </section>
      <section className="dashboard-section recent" id="activity"><div className="section-row"><div><p className="kicker">History</p><h2>Recent activity</h2></div></div>{recentTrades.length > 0 && <div className="history-box">{recentTrades.map(trade => <article className="activity-card" key={trade.id}><span className="activity-icon">{trade.side === "buy" ? "↗" : "↙"}</span><div><strong>{trade.side === "buy" ? "Bought" : "Sold"} {trade.quantity.toFixed(6)} {trade.symbol}</strong><small>${trade.total.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})} · Account balance</small></div><small>{new Date(trade.createdAt).toLocaleDateString()}</small></article>)}</div>}{!recentTrades.length && <div className="empty-row">No order activity yet.</div>}</section>
    </section>
    <nav className="mobile-nav"><a href="#home" className="active"><span>⌂</span>Home</a><a href="#markets"><span>▥</span>Markets</a><button onClick={() => setShowOrder(true)} className="trade-button"><span>+</span>Trade</button><a href="#activity"><span>▤</span>Activity</a><button onClick={() => setChatOpen(true)}><span>◯</span>Help</button></nav>

    {showOrder && <div className="modal-backdrop"><form className="order-sheet" onSubmit={submitOrder}><div className="sheet-head"><div><small>Spot order</small><h2>{orderSide === "buy" ? "Buy" : "Sell"} {selected.name}</h2></div><button type="button" onClick={() => setShowOrder(false)}>×</button></div><div className="order-side"><button type="button" className={orderSide === "buy" ? "active" : ""} onClick={() => setOrderSide("buy")}>Buy</button><button type="button" className={orderSide === "sell" ? "active sell" : ""} onClick={() => setOrderSide("sell")}>Sell</button></div>{orderSide === "buy" ? <label>Amount in USD<input value={amount} onChange={e => setAmount(e.target.value)} inputMode="decimal" type="number" min="0.01" step="0.01" /></label> : <label>Quantity in {selected.symbol}<div className="quantity-input"><input value={sellQuantity} onChange={e => setSellQuantity(e.target.value)} inputMode="decimal" type="number" min="0" max={selectedHolding?.quantity ?? 0} step="any" /><button type="button" onClick={() => setSellQuantity(String(selectedHolding?.quantity ?? 0))}>Max</button></div><small>You own {Number(selectedHolding?.quantity ?? 0).toFixed(6)} {selected.symbol}</small></label>}<div className="order-summary"><span>{orderSide === "buy" ? "You receive approximately" : "Balance credit"}</span><strong>{orderSide === "buy" ? `${selectedUnits.toFixed(6)} ${selected.symbol}` : `$${sellTotal.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`}</strong><span>Balance after trade</span><strong>${Math.max(0,orderSide === "buy" ? cash-Number(amount||0) : cash+sellTotal).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</strong></div><button className={`button full ${orderSide === "sell" ? "sell-button" : ""}`} type="submit">Confirm {orderSide}</button></form></div>}
    {showWithdraw && <div className="modal-backdrop"><form className="withdrawal-sheet" onSubmit={submitWithdrawal}><div className="sheet-head"><div><small>Account withdrawal</small><h2>Request withdrawal</h2></div><button type="button" onClick={() => setShowWithdraw(false)}>×</button></div><div className="current-balance"><span>Available balance</span><strong>${cash.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</strong></div><label>Withdrawal amount<div className="money-input"><span>$</span><input required min="10" max={cash} step="0.01" inputMode="decimal" type="number" value={withdrawAmount} onChange={event => setWithdrawAmount(event.target.value)} /></div><small>The amount is reserved immediately and remains pending until an admin reviews it.</small></label><button className="button full" type="submit">Submit withdrawal</button></form></div>}
    {chatOpen && <div className="chat-panel"><div className="chat-head"><div><strong>CryptoX Support</strong><small><span></span> Online</small></div><button onClick={() => setChatOpen(false)}>×</button></div><div className="messages">{messages.map((msg,index) => <div className={index === 0 ? "support-message" : "user-message"} key={`${msg}-${index}`}>{msg}</div>)}</div><form onSubmit={sendMessage}><input aria-label="Message support" placeholder="Type a message..." value={message} onChange={e => setMessage(e.target.value)} /><button aria-label="Send message">➤</button></form></div>}
  </main>;
}
