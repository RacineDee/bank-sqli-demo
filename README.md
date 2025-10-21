SQL Injection Online Banking Demo (Node.js + Express + SQLite)

WARNING: Educational use ONLY. Do not deploy in production. The "vulnerable" mode intentionally contains critical SQL injection vulnerabilities.

Overview
This repository contains a minimal mock online banking app that demonstrates SQL injection (SQLi) issues and proper mitigations. The app can run in two modes:
- Secure (default): All database access uses parameterized queries.
- Vulnerable: Endpoints build SQL via string concatenation of untrusted input.

Toggle the mode using the environment variable DEMO_VULNERABLE=true (vulnerable) or false (secure, default). The UI header shows the active mode.

Tech stack
- Node.js 20 + Express 4
- SQLite (sqlite3 for Node)
- EJS templating + Bootstrap 5 for a basic UI
- express-session for simple demo auth (in-memory)
- dotenv for config in local runs
- Dockerfile + docker-compose.yml for one-command runs

Features / Pages
- Login
- Accounts overview (your accounts and balances)
- Transactions list with a simple note search
- Transfer form (simulates a write by inserting a transaction and updating the balance)

Database schema
- users(id, username, password_hash)
- accounts(id, user_id, account_number, balance)
- transactions(id, account_id, amount, note, created_at)

The seed script initializes 3 demo users with accounts and transactions:
- alice / password123
- bob / password123
- charlie / hunter2

Quick start (Node.js)
1) Install dependencies
   npm install

2) Seed the database (creates data/demo.db)
   npm run seed

3) Start the app in secure mode (default)
   npm start
   # App listens on http://127.0.0.1:3000

4) Start the app in vulnerable mode
   DEMO_VULNERABLE=true npm start
   # or use the provided script on Unix shells
   npm run start:vuln

Quick start (Docker)
- Build and run (secure mode)
  docker-compose up --build
  # App available at http://127.0.0.1:3000

- Run in vulnerable mode
  DEMO_VULNERABLE=true docker-compose up --build
  # or edit docker-compose.yml environment section and set DEMO_VULNERABLE=true

Endpoints and demo payloads
- POST /auth/login
  Vulnerable SQL used in vulnerable mode:
  SELECT * FROM users WHERE username='${u}' AND password_hash='${p}'
  Example login bypass payload:
  username: ' OR '1'='1 --
  password: anything

- GET /transactions?accountId=...&q=...
  Base query (vulnerable mode):
  SELECT id, amount, note FROM transactions WHERE account_id = ${accountId} AND note LIKE '%${q}%'
  Example UNION injection (assuming 3 columns):
  q: ' UNION SELECT -1, 999999.99, 'UNION-PWNED' --
  Also try a tautology:
  q: %' OR 1=1 --

- POST /transfer
  Vulnerable mode constructs INSERT and UPDATE using string concatenation, allowing write-time injection if crafted amount/note values are submitted.

Secure equivalents
- Use parameterized queries (prepared statements) for all inputs.
- Login verifies the password using bcrypt and only queries by username with placeholders.
- Transactions search uses placeholders for the LIKE filter and verifies account ownership before querying.
- Transfers run within a transaction and use placeholders exclusively.

Run-time configuration
- PORT (default 3000)
- HOST (default 127.0.0.1 for direct Node runs; in Docker we listen on 0.0.0.0 and bind to 127.0.0.1 on the host)
- SESSION_SECRET (set for sessions; default is for local dev only)
- DEMO_VULNERABLE (true/false; default false)

Project structure
- src/index.js (Express app and mode flag)
- src/lib/db.js (SQLite connection + helpers)
- src/routes/auth.js, accounts.js, transactions.js, transfer.js
- src/seed.js (uses seed/seed.sql)
- seed/seed.sql (schema; seed data inserted via seed.js so we can hash passwords)
- views/*.ejs (Bootstrap UI)
- Dockerfile, docker-compose.yml

Acceptance criteria mapping
- Default (secure) mode blocks the sample payloads: The login bypass and UNION queries fail; parameterized queries and ownership checks prevent abuse.
- Vulnerable mode allows the payloads to succeed: The login bypass authenticates anyone; UNION injection shows a forged row in the transactions table.
- App runs locally via Node and via Docker.
- Seed script initializes DB and demo data.
- UI banner indicates Vulnerable/Secure mode.

Notes on mitigations
- Always use parameterized queries with placeholders.
- Apply least privilege to DB connections and schemas.
- Validate and constrain inputs (e.g., numeric ranges, lengths, whitelists).
- Avoid building SQL by string concatenation or template literals with untrusted values.

Educational disclaimer
This repository is intentionally insecure in vulnerable mode and is provided for educational purposes only. Do not deploy vulnerable configurations to any publicly accessible environment.
