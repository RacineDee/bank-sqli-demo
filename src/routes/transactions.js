const express = require('express');

module.exports = function registerTransactionRoutes({ db, vulnerable }) {
  const router = express.Router();

  // Helper: fetch user's accounts for dropdown
  async function getUserAccounts(userId) {
    return db.all('SELECT id, account_number FROM accounts WHERE user_id = ? ORDER BY id', [userId]);
  }

  router.get('/', async (req, res) => {
    const userId = req.session.user.id;
    const q = (req.query.q || '').toString();
    let accountId = parseInt(req.query.accountId, 10);

    try {
      const accounts = await getUserAccounts(userId);
      if (!accounts.length) return res.render('transactions', { title: 'Transactions', accounts: [], accountId: null, q, rows: [] });

      if (!accountId || !Number.isInteger(accountId)) accountId = accounts[0].id;

      if (vulnerable) {
        // Vulnerable: no ownership check; direct string concatenation
        const sql =
          'SELECT id, amount, note FROM transactions WHERE account_id = ' +
          accountId +
          " AND note LIKE '%" +
          q +
          "%' ORDER BY created_at DESC";
        const rows = await db.all(sql);
        return res.render('transactions', { title: 'Transactions', accounts, accountId, q, rows });
      }

      // Secure: verify account ownership then parameterized search
      const owner = await db.get('SELECT id FROM accounts WHERE id = ? AND user_id = ? LIMIT 1', [accountId, userId]);
      if (!owner) return res.status(403).send('Forbidden: account does not belong to you');

      const rows = await db.all(
        'SELECT id, amount, note FROM transactions WHERE account_id = ? AND note LIKE ? ORDER BY created_at DESC',
        [accountId, `%${q}%`]
      );
      return res.render('transactions', { title: 'Transactions', accounts, accountId, q, rows });
    } catch (err) {
      return res.status(500).send('Unexpected error: ' + err.message);
    }
  });

  return router;
};
