import { LanguageSwitcher } from "./i18n";

const coins = [
  { symbol: "BTC", name: "Bitcoin", price: "$67,420.18", change: "+2.31%", tone: "orange" },
  { symbol: "ETH", name: "Ethereum", price: "$3,512.94", change: "+1.62%", tone: "violet" },
  { symbol: "SOL", name: "Solana", price: "$171.38", change: "+1.08%", tone: "dark" },
  { symbol: "BNB", name: "BNB", price: "$792.46", change: "+0.74%", tone: "yellow" },
];

export default function Home() {
  return (
    <main className="landing">
      <nav className="topbar container" aria-label="Main navigation">
        <a href="/" className="brand"><span className="brand-mark">◆</span><span>CryptoX</span></a>
        <div className="nav-links">
          <a href="#how">How it works</a><a href="#insights">Features</a><a href="#safety">Safety</a><a href="#faq">FAQ</a><LanguageSwitcher className="header-language" />
        </div>
        <div className="nav-actions"><LanguageSwitcher className="mobile-header-language" /><a href="/login" className="text-button">Sign in</a><a href="/login" className="button small">Log in / Sign up</a></div>
      </nav>

      <section className="hero container">
        <div className="hero-copy">
          <span className="eyebrow">Spot trading, simplified</span>
          <h1>A simpler way to explore crypto markets.</h1>
          <p>Follow major assets, build a portfolio, and place spot orders through one focused dashboard.</p>
          <div className="hero-actions"><a href="/login" className="button">Open dashboard</a><a href="#how" className="button secondary">See how it works</a></div>
          <p className="safety-line"><span>✓</span> Spot trading with account support and withdrawal review.</p>
        </div>

        <div className="product-preview" aria-label="CryptoX dashboard preview">
          <div className="preview-head"><span className="brand"><span className="brand-mark">◆</span>CryptoX</span><div className="preview-user"><span>Jamie</span><span className="avatar">JA</span></div></div>
          <div className="preview-summary"><div><span>Total portfolio value</span><strong>$10,631.75</strong><small className="positive">+$131.75 this week</small></div><div><span>Available balance</span><strong>$8,500.00</strong></div></div>
          <div className="preview-title"><div><small>Markets</small><h3>Choose a crypto</h3></div><span>4 assets</span></div>
          <div className="preview-market-grid">{coins.map((coin, index) => <div className={`preview-coin ${index === 0 ? "selected" : ""}`} key={coin.symbol}><span className={`coin ${coin.tone}`}>{coin.symbol[0]}</span><div><strong>{coin.name}</strong><small>{coin.symbol} / USD</small></div><div><strong>{coin.price}</strong><small className="positive">{coin.change}</small></div></div>)}</div>
          <div className="preview-lower"><div className="preview-holding"><small>Your crypto</small><div><span className="coin orange">B</span><p><strong>Bitcoin</strong><small>0.022248 BTC</small></p><p><strong>$1,500.00</strong><small className="positive">+$31.75</small></p></div><div className="preview-buttons"><button>Buy</button><button className="outline">Sell</button></div></div><div className="preview-activity"><small>Recent activity</small><div><span className="activity-icon">↗</span><p><strong>Bought 0.007416 BTC</strong><small>$500.00 · Account balance</small></p></div></div></div>
        </div>
      </section>

      <section id="how" className="steps-section">
        <div className="container"><div className="section-heading"><span className="eyebrow">How it works</span><h2>Get started in three simple steps</h2><p>No complicated setup. Your dashboard is ready in moments.</p></div>
          <div className="steps-grid">
            <article className="step"><span className="step-number">1</span><div className="step-icon">▣</div><h3>Open your account</h3><p>Access your personal CryptoX trading dashboard.</p></article>
            <article className="step"><span className="step-number">2</span><div className="step-icon">☷</div><h3>Choose a crypto</h3><p>Explore familiar assets using reference market prices.</p></article>
            <article className="step"><span className="step-number">3</span><div className="step-icon">↗</div><h3>Track performance</h3><p>Place spot orders and follow your portfolio over time.</p></article>
          </div>
        </div>
      </section>

      <section id="insights" className="learn-section container">
        <div className="learn-copy"><span className="eyebrow">Built for clarity</span><h2>Everything you need, nothing you don’t.</h2><p>Clear pricing, focused controls, and a straightforward portfolio view keep every action easy to follow.</p><a href="/dashboard" className="inline-link">Explore the dashboard →</a></div>
        <div className="learn-cards"><div><span>01</span><strong>Live overview</strong><p>View reference prices, quantities, and performance.</p></div><div><span>02</span><strong>Clear orders</strong><p>Review the amount and asset before confirming.</p></div><div><span>03</span><strong>Human support</strong><p>Chat with a support agent whenever you need help.</p></div></div>
      </section>

      <section id="safety" className="safety-panel container"><div><span className="shield">✓</span></div><div><span className="eyebrow">Account controls</span><h2>Clear records for every account action.</h2><p>Orders, balances, support conversations, and withdrawal decisions remain visible through dedicated user and admin dashboards.</p></div><a href="/dashboard" className="button">Open dashboard</a></section>

      <section id="faq" className="faq container"><div className="section-heading"><span className="eyebrow">FAQ</span><h2>Good questions, simple answers.</h2></div><div className="faq-grid"><details open><summary>What can I trade?</summary><p>CryptoX supports spot buy and sell orders across the cryptocurrencies shown in the market dashboard.</p></details><details><summary>How do withdrawals work?</summary><p>Submit a withdrawal from your dashboard. It remains pending until an admin marks it successful or rejected.</p></details><details><summary>Is this futures trading?</summary><p>No. CryptoX currently follows a spot-order format without leverage.</p></details></div></section>

      <footer><div className="container footer-inner"><span className="brand"><span className="brand-mark">◆</span>CryptoX</span><p>Crypto markets, made clear.</p><div><a href="#safety">Safety</a><a href="#faq">FAQ</a><a href="/admin">Admin</a></div></div></footer>
    </main>
  );
}
