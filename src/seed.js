const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const { createDb } = require('./lib/db');

async function seed() {
  const dataDir = path.join(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'demo.db');
  const db = createDb(dbPath);

  const schemaSql = fs.readFileSync(path.join(__dirname, '..', 'seed', 'seed.sql'), 'utf-8');
  await db.exec(schemaSql);

  // Users
  const users = [
    { username: 'alice', password: 'password123' },
    { username: 'bob', password: 'password123' },
    { username: 'charlie', password: 'hunter2' }
  ];
  for (const u of users) {
    const hash = await bcrypt.hash(u.password, 10);
    await db.run('INSERT INTO users (username, password_hash) VALUES (?, ?)', [u.username, hash]);
  }

  // Accounts
  // Fetch user ids to ensure mapping
  const alice = await db.get('SELECT id FROM users WHERE username = ? LIMIT 1', ['alice']);
  const bob = await db.get('SELECT id FROM users WHERE username = ? LIMIT 1', ['bob']);
  const charlie = await db.get('SELECT id FROM users WHERE username = ? LIMIT 1', ['charlie']);

  const accounts = [
    { user_id: alice.id, account_number: 'AL-10001', balance: 1520.75 },
    { user_id: alice.id, account_number: 'AL-20002', balance: 240.10 },
    { user_id: bob.id, account_number: 'BO-30003', balance: 980.00 },
    { user_id: charlie.id, account_number: 'CH-40004', balance: 50.00 }
  ];

  const createdAccountIds = [];
  for (const a of accounts) {
    const res = await db.run('INSERT INTO accounts (user_id, account_number, balance) VALUES (?, ?, ?)', [a.user_id, a.account_number, a.balance]);
    createdAccountIds.push({ id: res.lastID, ...a });
  }

  // Transactions
  function txRowsForAccount(accountId) {
    return [
      { account_id: accountId, amount: 200.00, note: 'Initial deposit' },
      { account_id: accountId, amount: -35.90, note: 'Grocery Store' },
      { account_id: accountId, amount: -12.49, note: 'Coffee and snacks' },
      { account_id: accountId, amount: 150.00, note: 'Paycheck' }
    ];
  }

  for (const acc of createdAccountIds) {
    for (const t of txRowsForAccount(acc.id)) {
      await db.run('INSERT INTO transactions (account_id, amount, note) VALUES (?, ?, ?)', [t.account_id, t.amount, t.note]);
    }
  }

  await db.close();
  // eslint-disable-next-line no-console
  console.log('Seed complete: demo.db ready with users, accounts, and transactions');
}

seed().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Seed failed:', err);
  process.exit(1);
});
