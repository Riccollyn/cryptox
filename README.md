# CryptoX

CryptoX is a full-stack cryptocurrency trading prototype with a responsive interface for exploring markets and managing a portfolio.

> CryptoX is a prototype. Balances and trades do not represent real funds or cryptocurrency ownership, and withdrawals do not transfer real assets.

## Features

- User dashboard with market listings, charts, balances, trade history, and buy and sell flows
- Withdrawal requests with administrative review
- Admin dashboard for managing users, balances, withdrawals, and support conversations
- English, Malay, and Chinese language options
- Responsive layouts for desktop and mobile

## Tech stack

- React, TypeScript, and Vinext
- Tailwind CSS
- Cloudflare Workers and D1 (SQLite)
- Drizzle ORM

## Getting started

Requires Node.js 22.13.0 or later.

```bash
npm install
npm run dev
```

Other commands:

```bash
npm run build
npm test
npm run lint
npm run db:generate
```

The application requires a compatible D1 database binding for server-side features. The public repository excludes the temporary account credentials and hosting-specific configuration; configure your own database and authentication before deployment.

## Security

This project is not ready for real-money trading. Review authentication, account security, transaction handling, and deployment settings before making it available to others.

