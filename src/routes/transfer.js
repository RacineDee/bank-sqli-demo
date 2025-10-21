const express = require('express');

module.exports = function registerTransferRoutes({ db, vulnerable }) {
  const router = express.Router();

  async function getUserAccounts(userId) {
    return db.all('SELECT id, account_number, balance FROM accounts WHERE user_id = ? ORDER BY id', [userId]);
  }

  router.get('/', async (req, res) => {
    const userId = req.session.user.id;
    const accounts = await getUserAccounts(userId);
    res.render('transfer', { title: 'Transfer', accounts });
  });

  router.post('/', async (req, res) => {
    const userId = req.session.user.id;
    const accountId = parseInt(req.body.accountId, 10);
    const note = (req.body.note || '').toString();
    const amountRaw = (req.body.amount || '').toString();

    try {
      if (vulnerable) {
        // Vulnerable: unsafe concatenation + multi-statement exec
        const sql =
          'INSERT INTO transactions (account_id, amount, note) VALUES (' +
          accountId +
          ', ' +
          amountRaw +
          ", '" +
          note +
          "');\n" +
          'UPDATE accounts SET balance = balance + (' +
          amountRaw +
          ') WHERE id = ' +
          accountId +
          ';';
        await db.exec(sql);
        return res.redirect('/transactions?accountId=' + accountId);
      }

      // Secure: validate ownership and use a transaction
      if (!Number.isFinite(Number(amountRaw))) {
        return res.status(400).send('Invalid amount');
      }
      const amount = Number(amountRaw);

      const owner = await db.get('SELECT id FROM accounts WHERE id = ? AND user_id = ? LIMIT 1', [accountId, userId]);
      if (!owner) return res.status(403).send('Forbidden: account does not belong to you');

      await db.exec('BEGIN TRANSACTION');
      try {
        await db.run('INSERT INTO transactions (account_id, amount, note) VALUES (?, ?, ?)', [accountId, amount, note]);
        await db.run('UPDATE accounts SET balance = balance + ? WHERE id = ?', [amount, accountId]);
        await db.exec('COMMIT');
      } catch (err) {
        await db.exec('ROLLBACK');
        throw err;
      }
      return res.redirect('/transactions?accountId=' + accountId);
    } catch (err) {
      return res.status(500).send('Unexpected error: ' + err.message);
    }
  });

  return router;
};
