const express = require('express');

module.exports = function registerAccountRoutes({ db, vulnerable }) {
  const router = express.Router();

  router.get('/', async (req, res) => {
    const userId = req.session.user.id;

    try {
      if (vulnerable) {
        // Vulnerable path doesn't strictly demonstrate much here, but we'll still avoid parameterization
        const sql = `SELECT id, account_number, balance FROM accounts WHERE user_id = ${userId} ORDER BY id`;
        const accounts = await db.all(sql);
        return res.render('accounts', { title: 'Accounts', accounts });
      }

      const accounts = await db.all(
        'SELECT id, account_number, balance FROM accounts WHERE user_id = ? ORDER BY id',
        [userId]
      );
      return res.render('accounts', { title: 'Accounts', accounts });
    } catch (err) {
      return res.status(500).send('Unexpected error: ' + err.message);
    }
  });

  return router;
};
