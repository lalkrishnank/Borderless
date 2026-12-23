# Borderless

Personal finance ledger for accounts, transactions, loans, chitties, dues and documents.

## Local preview

Install Node.js 24 or later. Run `npm run dev` and open http://localhost:4173. The preview uses an in-memory SQLite database and resets when stopped.

Run `npm run build` to generate the Worker module at `dist/server/index.js`.

## Deployment

The existing application expects a hosted Worker runtime, a D1-compatible database binding named `DB`, and the hosting platform's authenticated user headers. The database schema is in `drizzle/0000_ledger.sql`. A fully independent deployment needs an identity provider and hosting/database configuration that supplies these integrations. The local preview is for development only.
