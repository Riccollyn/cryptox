"use client";

import { createContext, ReactNode, useContext, useEffect, useState } from "react";

type Language = "en" | "ms" | "zh";
const LanguageContext = createContext<{ language: Language; setLanguage: (language: Language) => void } | null>(null);
const savedText = new WeakMap<Text, string>();
const savedAttributes = new WeakMap<Element, Map<string, string>>();

const ms: Record<string, string> = {
  "How it works":"Cara ia berfungsi", "Features":"Ciri-ciri", "Safety":"Keselamatan", "Sign in":"Log masuk", "Log in / Sign up":"Log masuk / Daftar", "Open dashboard":"Buka papan pemuka",
  "Spot trading, simplified":"Dagangan spot, dipermudah", "A simpler way to explore crypto markets.":"Cara yang lebih mudah untuk meneroka pasaran kripto.",
  "Follow major assets, build a portfolio, and place spot orders through one focused dashboard.":"Ikuti aset utama, bina portfolio dan buat pesanan spot melalui satu papan pemuka yang ringkas.",
  "See how it works":"Lihat cara ia berfungsi", "Choose a crypto":"Pilih kripto", "Buy":"Beli", "Sell":"Jual",
  "Get started in three simple steps":"Mulakan dalam tiga langkah mudah", "No complicated setup. Your dashboard is ready in moments.":"Tiada persediaan rumit. Papan pemuka anda siap dalam beberapa saat.",
  "Open your account":"Buka akaun anda", "Explore familiar assets using reference market prices.":"Terokai aset popular menggunakan harga rujukan pasaran.",
  "Track performance":"Jejaki prestasi", "Place spot orders and follow your portfolio over time.":"Buat pesanan spot dan ikuti portfolio anda dari semasa ke semasa.",
  "Built for clarity":"Direka untuk kejelasan", "Everything you need, nothing you don’t.":"Semua yang anda perlukan, tanpa kerumitan.",
  "Clear pricing, focused controls, and a straightforward portfolio view keep every action easy to follow.":"Harga yang jelas, kawalan terfokus dan paparan portfolio ringkas menjadikan setiap tindakan mudah diikuti.",
  "Explore the dashboard →":"Terokai papan pemuka →", "Live overview":"Gambaran langsung", "View reference prices, quantities, and performance.":"Lihat harga rujukan, kuantiti dan prestasi.",
  "Clear orders":"Pesanan jelas", "Review the amount and asset before confirming.":"Semak jumlah dan aset sebelum mengesahkan.", "Human support":"Sokongan manusia", "Chat with a support agent whenever you need help.":"Berbual dengan ejen sokongan apabila anda memerlukan bantuan.",
  "Good questions, simple answers.":"Soalan baik, jawapan mudah.",
  "Is this futures trading?":"Adakah ini dagangan niaga hadapan?", "No. CryptoX currently follows a spot-order format without leverage.":"Tidak. CryptoX menggunakan format pesanan spot tanpa leveraj.", "Crypto markets, made clear.":"Pasaran kripto, lebih jelas.",
  "Trading account":"Akaun dagangan", "Home":"Utama", "Markets":"Pasaran", "Your crypto":"Kripto anda", "Activity":"Aktiviti", "Support":"Sokongan", "Back to website":"Kembali ke laman web", "Log out":"Log keluar",
  "Total portfolio value":"Nilai keseluruhan portfolio", "Available balance":"Baki tersedia", "Trade now":"Berdagang sekarang",
  "Portfolio":"Portfolio", "View activity":"Lihat aktiviti", "Account holding":"Pegangan akaun", "Current value":"Nilai semasa", "Return":"Pulangan", "Your crypto holdings will appear here after your first order.":"Pegangan kripto anda akan dipaparkan di sini selepas pesanan pertama.",
  "History":"Sejarah", "Recent activity":"Aktiviti terkini", "Previous activity":"Aktiviti sebelumnya", "Next activity":"Aktiviti seterusnya", "Account balance":"Baki akaun", "No order activity yet.":"Belum ada aktiviti pesanan.", "Help":"Bantuan", "Spot order":"Pesanan spot",
  "Amount in USD":"Jumlah dalam USD", "Quantity in":"Kuantiti dalam", "Max":"Maks",
  "You receive approximately":"Anda menerima anggaran", "Balance credit":"Kredit baki", "Balance after trade":"Baki selepas dagangan", "Confirm buy":"Sahkan belian", "Confirm sell":"Sahkan jualan", "Type a message...":"Taip mesej...", "CryptoX Support":"Sokongan CryptoX", "Online":"Dalam talian",
  "Overview":"Gambaran", "Users":"Pengguna", "Settings":"Tetapan", "Admin":"Pentadbir", "Open user dashboard →":"Buka papan pemuka pengguna →", "CryptoX control center":"Pusat kawalan CryptoX",
  "Search users, chats, or activity":"Cari pengguna, sembang atau aktiviti", "Total users":"Jumlah pengguna", "Authenticated accounts":"Akaun disahkan", "Orders":"Pesanan", "Recorded transactions":"Transaksi direkodkan", "Open chats":"Sembang terbuka", "Needs attention":"Perlu perhatian", "Inbox clear":"Peti masuk kosong", "Services":"Perkhidmatan", "All operational":"Semua beroperasi",
  "Last 7 days":"7 hari lalu", "Trading activity":"Aktiviti dagangan", "Attention needed":"Perhatian diperlukan", "Recent users":"Pengguna terkini", "Support inbox":"Peti masuk sokongan", "User management":"Pengurusan pengguna", "Accounts":"Akaun", "Adjust":"Laras", "Reset":"Tetapkan semula",
  "Customer service":"Khidmat pelanggan", "All":"Semua", "High priority":"Keutamaan tinggi", "Unassigned":"Belum ditugaskan", "Order activity":"Aktiviti pesanan", "Audit trail":"Jejak audit", "Admin account":"Akaun pentadbir", "Sign out":"Log keluar", "Trading settings":"Tetapan dagangan"
};

const zh: Record<string, string> = {
  "How it works":"运作方式", "Features":"功能", "Safety":"安全", "Sign in":"登录", "Log in / Sign up":"登录 / 注册", "Open dashboard":"打开仪表盘", "Spot trading, simplified":"更简单的现货交易",
  "A simpler way to explore crypto markets.":"用更简单的方式探索加密货币市场。", "Follow major assets, build a portfolio, and place spot orders through one focused dashboard.":"关注主流资产、建立投资组合，并通过一个简洁的仪表盘下达现货订单。",
  "See how it works":"查看运作方式", "Choose a crypto":"选择加密货币", "Buy":"买入", "Sell":"卖出",
  "Get started in three simple steps":"三个简单步骤即可开始", "No complicated setup. Your dashboard is ready in moments.":"无需复杂设置，仪表盘即刻可用。", "Open your account":"开设账户",
  "Explore familiar assets using reference market prices.":"使用市场参考价探索常见资产。", "Track performance":"跟踪表现", "Place spot orders and follow your portfolio over time.":"下达现货订单并持续跟踪投资组合。", "Built for clarity":"清晰易用", "Everything you need, nothing you don’t.":"只保留你真正需要的功能。",
  "Clear pricing, focused controls, and a straightforward portfolio view keep every action easy to follow.":"清晰的价格、专注的控制和直观的投资组合，让每个操作都易于掌握。", "Explore the dashboard →":"探索仪表盘 →", "Live overview":"实时概览", "View reference prices, quantities, and performance.":"查看参考价格、数量和表现。", "Clear orders":"清晰订单", "Review the amount and asset before confirming.":"确认前检查金额和资产。", "Human support":"人工支持", "Chat with a support agent whenever you need help.":"需要帮助时可随时联系支持人员。",
  "Good questions, simple answers.":"常见问题，简单解答。",
  "Is this futures trading?":"这是期货交易吗？", "No. CryptoX currently follows a spot-order format without leverage.":"不是。CryptoX 目前采用无杠杆的现货订单形式。", "Crypto markets, made clear.":"加密市场，一目了然。",
  "Trading account":"交易账户", "Home":"首页", "Markets":"市场", "Your crypto":"我的加密货币", "Activity":"活动", "Support":"支持", "Back to website":"返回网站", "Log out":"退出登录", "Total portfolio value":"投资组合总值", "Available balance":"可用余额", "Trade now":"立即交易",
  "Portfolio":"投资组合", "View activity":"查看活动", "Account holding":"账户持仓", "Current value":"当前价值", "Return":"收益", "Your crypto holdings will appear here after your first order.":"首次下单后，你的加密货币持仓将显示在这里。", "History":"历史", "Recent activity":"最近活动", "Previous activity":"上一项活动", "Next activity":"下一项活动", "Account balance":"账户余额", "No order activity yet.":"暂无订单活动。", "Help":"帮助", "Spot order":"现货订单", "Amount in USD":"美元金额", "Quantity in":"数量", "Max":"最大", "You receive approximately":"预计获得", "Balance credit":"余额增加", "Balance after trade":"交易后余额", "Confirm buy":"确认买入", "Confirm sell":"确认卖出", "Type a message...":"输入消息...", "CryptoX Support":"CryptoX 支持", "Online":"在线",
  "Overview":"概览", "Users":"用户", "Settings":"设置", "Admin":"管理员", "Open user dashboard →":"打开用户仪表盘 →", "CryptoX control center":"CryptoX 控制中心", "Search users, chats, or activity":"搜索用户、聊天或活动", "Total users":"用户总数", "Authenticated accounts":"已验证账户", "Orders":"订单", "Recorded transactions":"已记录交易", "Open chats":"未结聊天", "Needs attention":"需要处理", "Inbox clear":"收件箱为空", "Services":"服务", "All operational":"全部正常", "Last 7 days":"最近 7 天", "Trading activity":"交易活动", "Attention needed":"需要关注", "Recent users":"最近用户", "Support inbox":"支持收件箱", "User management":"用户管理", "Accounts":"账户", "Adjust":"调整", "Reset":"重置", "Customer service":"客户服务", "All":"全部", "High priority":"高优先级", "Unassigned":"未分配", "Order activity":"订单活动", "Audit trail":"审计记录", "Admin account":"管理员账户", "Sign out":"退出登录", "Trading settings":"交易设置"
};

Object.assign(ms, {
  "Spot trading with account support and withdrawal review.": "Dagangan spot dengan sokongan akaun dan semakan pengeluaran.",
  "Access your personal CryptoX trading dashboard.": "Akses papan pemuka dagangan CryptoX peribadi anda.",
  "Account controls": "Kawalan akaun", "Clear records for every account action.": "Rekod jelas untuk setiap tindakan akaun.",
  "Orders, balances, support conversations, and withdrawal decisions remain visible through dedicated user and admin dashboards.": "Pesanan, baki, perbualan sokongan dan keputusan pengeluaran kekal kelihatan melalui papan pemuka pengguna dan pentadbir.",
  "What can I trade?": "Apa yang boleh saya dagangkan?", "CryptoX supports spot buy and sell orders across the cryptocurrencies shown in the market dashboard.": "CryptoX menyokong pesanan beli dan jual spot untuk kripto yang dipaparkan dalam papan pemuka pasaran.",
  "How do withdrawals work?": "Bagaimanakah pengeluaran berfungsi?", "Submit a withdrawal from your dashboard. It remains pending until an admin marks it successful or rejected.": "Hantar pengeluaran dari papan pemuka anda. Ia kekal belum selesai sehingga pentadbir menandakannya berjaya atau ditolak.",
  "Spot trading account": "Akaun dagangan spot", "Orders, balances, and withdrawal requests are recorded in your account.": "Pesanan, baki dan permintaan pengeluaran direkodkan dalam akaun anda.",
  "Withdraw": "Keluarkan", "Withdrawals": "Pengeluaran", "New withdrawal": "Pengeluaran baharu", "No withdrawal requests yet.": "Belum ada permintaan pengeluaran.",
  "Request withdrawal": "Minta pengeluaran", "Account withdrawal": "Pengeluaran akaun", "Withdrawal amount": "Jumlah pengeluaran", "Submit withdrawal": "Hantar pengeluaran",
  "The amount is reserved immediately and remains pending until an admin reviews it.": "Jumlah tersebut ditempah serta-merta dan kekal belum selesai sehingga pentadbir menyemaknya.",
  "Pending withdrawals": "Pengeluaran belum selesai", "Needs review": "Perlu disemak", "Queue clear": "Barisan kosong", "Review queue": "Barisan semakan", "Withdrawal requests": "Permintaan pengeluaran",
  "Review each request and mark it successful or rejected. Rejected amounts return to the user balance.": "Semak setiap permintaan dan tandakannya berjaya atau ditolak. Jumlah yang ditolak dikembalikan kepada baki pengguna.",
  "Successful": "Berjaya", "Reject": "Tolak", "Default account balance": "Baki akaun lalai", "Admin review": "Semakan pentadbir", "Funds": "Dana", "Market chart": "Carta pasaran", "Earlier": "Terdahulu", "Now": "Sekarang"
});

Object.assign(zh, {
  "Spot trading with account support and withdrawal review.": "现货交易，提供账户支持和提现审核。",
  "Access your personal CryptoX trading dashboard.": "进入您的个人 CryptoX 交易仪表盘。",
  "Account controls": "账户控制", "Clear records for every account action.": "每项账户操作都有清晰记录。",
  "Orders, balances, support conversations, and withdrawal decisions remain visible through dedicated user and admin dashboards.": "订单、余额、支持对话和提现决定均可在用户与管理员仪表盘中查看。",
  "What can I trade?": "我可以交易什么？", "CryptoX supports spot buy and sell orders across the cryptocurrencies shown in the market dashboard.": "CryptoX 支持市场仪表盘所列加密货币的现货买卖订单。",
  "How do withdrawals work?": "提现如何运作？", "Submit a withdrawal from your dashboard. It remains pending until an admin marks it successful or rejected.": "在仪表盘提交提现申请。管理员将其标记为成功或拒绝前，状态会保持待处理。",
  "Spot trading account": "现货交易账户", "Orders, balances, and withdrawal requests are recorded in your account.": "订单、余额和提现申请都会记录在您的账户中。",
  "Withdraw": "提现", "Withdrawals": "提现", "New withdrawal": "新建提现", "No withdrawal requests yet.": "暂无提现申请。",
  "Request withdrawal": "申请提现", "Account withdrawal": "账户提现", "Withdrawal amount": "提现金额", "Submit withdrawal": "提交提现",
  "The amount is reserved immediately and remains pending until an admin reviews it.": "金额会立即预留，并在管理员审核前保持待处理状态。",
  "Pending withdrawals": "待处理提现", "Needs review": "需要审核", "Queue clear": "队列为空", "Review queue": "审核队列", "Withdrawal requests": "提现申请",
  "Review each request and mark it successful or rejected. Rejected amounts return to the user balance.": "审核每项申请并标记为成功或拒绝。被拒绝的金额将退回用户余额。",
  "Successful": "成功", "Reject": "拒绝", "Default account balance": "默认账户余额", "Admin review": "管理员审核", "Funds": "资金", "Market chart": "市场图表", "Earlier": "较早", "Now": "现在"
});

Object.assign(ms, {
  "Secure account access": "Akses akaun selamat", "Welcome back.": "Selamat kembali.",
  "Sign in to manage your portfolio, orders, withdrawals, and support conversations.": "Log masuk untuk mengurus portfolio, pesanan, pengeluaran dan perbualan sokongan anda.",
  "Protected account sessions · Encrypted passwords · Recovery access": "Sesi akaun dilindungi · Kata laluan disulitkan · Akses pemulihan",
  "Sign in to CryptoX": "Log masuk ke CryptoX", "Use your CryptoX account credentials.": "Gunakan kelayakan akaun CryptoX anda.",
  "Username or email": "Nama pengguna atau e-mel", "Enter username or email": "Masukkan nama pengguna atau e-mel",
  "Create account": "Cipta akaun", "Create your account": "Cipta akaun anda", "Full name": "Nama penuh", "Your name": "Nama anda",
  "Email address": "Alamat e-mel", "Password": "Kata laluan", "Confirm password": "Sahkan kata laluan", "Remember me": "Ingat saya",
  "Forgot password?": "Lupa kata laluan?", "New to CryptoX?": "Baharu di CryptoX?", "Reset password": "Tetapkan semula kata laluan",
  "Recovery code": "Kod pemulihan", "New password": "Kata laluan baharu", "Back to sign in": "Kembali ke log masuk",
  "Account secured": "Akaun dilindungi", "Save this one-time recovery code.": "Simpan kod pemulihan sekali guna ini.", "Copy code": "Salin kod",
  "I saved it — continue": "Saya telah menyimpannya — teruskan"
});

Object.assign(zh, {
  "Secure account access": "安全账户访问", "Welcome back.": "欢迎回来。",
  "Sign in to manage your portfolio, orders, withdrawals, and support conversations.": "登录以管理您的投资组合、订单、提现和支持对话。",
  "Protected account sessions · Encrypted passwords · Recovery access": "受保护的账户会话 · 加密密码 · 恢复访问",
  "Sign in to CryptoX": "登录 CryptoX", "Use your CryptoX account credentials.": "使用您的 CryptoX 账户凭据。",
  "Username or email": "用户名或电子邮件", "Enter username or email": "输入用户名或电子邮件",
  "Create account": "创建账户", "Create your account": "创建您的账户", "Full name": "姓名", "Your name": "您的姓名",
  "Email address": "电子邮件地址", "Password": "密码", "Confirm password": "确认密码", "Remember me": "记住我",
  "Forgot password?": "忘记密码？", "New to CryptoX?": "首次使用 CryptoX？", "Reset password": "重置密码",
  "Recovery code": "恢复代码", "New password": "新密码", "Back to sign in": "返回登录",
  "Account secured": "账户已保护", "Save this one-time recovery code.": "请保存此一次性恢复代码。", "Copy code": "复制代码",
  "I saved it — continue": "我已保存 — 继续"
});

function translated(source: string, language: Language) {
  if (language === "en") return source;
  const dictionary = language === "ms" ? ms : zh;
  if (dictionary[source]) return dictionary[source];
  const patterns: Array<[RegExp, (match: RegExpMatchArray) => string]> = language === "ms" ? [
    [/^Welcome back, (.+)$/, m => `Selamat kembali, ${m[1]}`], [/^(\d+) assets$/, m => `${m[1]} aset`], [/^Buy (.+)$/, m => `Beli ${m[1]}`], [/^Sell (.+)$/, m => `Jual ${m[1]}`], [/^You own (.+)$/, m => `Anda memiliki ${m[1]}`], [/^Bought (.+)$/, m => `Membeli ${m[1]}`], [/^Sold (.+)$/, m => `Menjual ${m[1]}`], [/^(.+) this week$/, m => `${m[1]} minggu ini`], [/^(.+) today$/, m => `${m[1]} hari ini`], [/^(.+ · )Account balance$/, m => `${m[1]}Baki akaun`],
  ] : [
    [/^Welcome back, (.+)$/, m => `欢迎回来，${m[1]}`], [/^(\d+) assets$/, m => `${m[1]} 种资产`], [/^Buy (.+)$/, m => `买入 ${m[1]}`], [/^Sell (.+)$/, m => `卖出 ${m[1]}`], [/^You own (.+)$/, m => `你持有 ${m[1]}`], [/^Bought (.+)$/, m => `已买入 ${m[1]}`], [/^Sold (.+)$/, m => `已卖出 ${m[1]}`], [/^(.+) this week$/, m => `本周 ${m[1]}`], [/^(.+) today$/, m => `今日 ${m[1]}`], [/^(.+ · )Account balance$/, m => `${m[1]}账户余额`],
  ];
  for (const [pattern, replacement] of patterns) { const match = source.match(pattern); if (match) return replacement(match); }
  return source;
}

function translateDocument(language: Language) {
  document.documentElement.lang = language === "zh" ? "zh-CN" : language;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node: Text | null;
  while ((node = walker.nextNode() as Text | null)) {
    if (node.parentElement?.closest("script,style")) continue;
    const original = savedText.get(node) ?? node.data;
    if (!savedText.has(node)) savedText.set(node, original);
    const match = original.match(/^(\s*)(.*?)(\s*)$/s);
    if (!match || !match[2]) continue;
    const next = `${match[1]}${translated(match[2], language)}${match[3]}`;
    if (node.data !== next) node.data = next;
  }
  document.querySelectorAll("[placeholder],[aria-label]").forEach(element => {
    let originals = savedAttributes.get(element);
    if (!originals) { originals = new Map(); savedAttributes.set(element, originals); }
    for (const attribute of ["placeholder", "aria-label"]) {
      if (!element.hasAttribute(attribute)) continue;
      const original = originals.get(attribute) ?? element.getAttribute(attribute) ?? "";
      originals.set(attribute, original);
      element.setAttribute(attribute, translated(original, language));
    }
  });
  document.title = language === "ms" ? "CryptoX — Pasaran kripto, lebih jelas" : language === "zh" ? "CryptoX — 加密市场，一目了然" : "CryptoX — Crypto markets, made clear";
}

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const context = useContext(LanguageContext);
  if (!context) return null;
  const { language, setLanguage } = context;
  return <label className={`language-switcher ${className}`}><select aria-label="Language" value={language} onChange={event => setLanguage(event.target.value as Language)}><option value="en">English</option><option value="ms">Bahasa Melayu</option><option value="zh">中文</option></select></label>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("en");
  useEffect(() => {
    const saved = localStorage.getItem("cryptox-language");
    if (saved !== "ms" && saved !== "zh") return;
    const timer = window.setTimeout(() => setLanguage(saved), 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    translateDocument(language);
    localStorage.setItem("cryptox-language", language);
    const observer = new MutationObserver(() => translateDocument(language));
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [language]);
  return <LanguageContext.Provider value={{ language, setLanguage }}>{children}<LanguageSwitcher className="floating-language" /></LanguageContext.Provider>;
}
