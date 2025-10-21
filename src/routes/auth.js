const bcrypt = require('bcryptjs');

module.exports = function registerAuthRoutes(app, { db, vulnerable }) {
  app.get('/login', (req, res) => {
    if (req.session.user) return res.redirect('/accounts');
    res.render('login', { title: 'Login' });
  });

  app.post('/auth/login', async (req, res) => {
    const { username, password } = req.body;

    try {
      if (vulnerable) {
        // Vulnerable: SQL concatenation from untrusted input
        const sql =
          "SELECT id, username, password_hash FROM users WHERE username='" +
          (username || '') +
          "' AND password_hash='" +
          (password || '') +
          "'";
        const row = await db.get(sql);
        if (row) {
          req.session.user = { id: row.id, username: row.username };
          return res.redirect('/accounts');
        }
        return res.render('login', { title: 'Login', error: 'Invalid credentials' });
      }

      // Secure: parameterized query + bcrypt verification
      const row = await db.get('SELECT id, username, password_hash FROM users WHERE username = ? LIMIT 1', [username]);
      if (!row) return res.render('login', { title: 'Login', error: 'Invalid credentials' });

      const ok = await bcrypt.compare(password || '', row.password_hash);
      if (!ok) return res.render('login', { title: 'Login', error: 'Invalid credentials' });

      req.session.user = { id: row.id, username: row.username };
      return res.redirect('/accounts');
    } catch (err) {
      return res.status(500).send('Unexpected error: ' + err.message);
    }
  });

  app.get('/logout', (req, res) => {
    req.session.destroy(() => {
      res.redirect('/login');
    });
  });

  return app;
};
