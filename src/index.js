const path = require('path');
const fs = require('fs');
const express = require('express');
const session = require('express-session');
const dotenv = require('dotenv');

dotenv.config();

const { createDb } = require('./lib/db');
const registerAuthRoutes = require('./routes/auth');
const registerAccountRoutes = require('./routes/accounts');
const registerTransactionRoutes = require('./routes/transactions');
const registerTransferRoutes = require('./routes/transfer');

const app = express();

// Config
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const HOST = process.env.HOST || '127.0.0.1';
const DEMO_VULNERABLE = String(process.env.DEMO_VULNERABLE || '').toLowerCase() === 'true';

// Ensure data directory exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));

// Middleware
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(
  session({
    name: 'demo.sid',
    secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax' }
  })
);

// Mode indicator for all views
app.use((req, res, next) => {
  res.locals.mode = DEMO_VULNERABLE ? 'Vulnerable' : 'Secure';
  res.locals.isVulnerable = DEMO_VULNERABLE;
  res.locals.user = req.session.user || null;
  next();
});

// Database
const db = createDb(path.join(dataDir, 'demo.db'));

// Auth helpers
function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.redirect('/login');
  }
  next();
}

// Routes
registerAuthRoutes(app, { db, vulnerable: DEMO_VULNERABLE });

app.get('/', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  res.redirect('/accounts');
});

app.use('/accounts', requireLogin, registerAccountRoutes({ db, vulnerable: DEMO_VULNERABLE }));
app.use('/transactions', requireLogin, registerTransactionRoutes({ db, vulnerable: DEMO_VULNERABLE }));
app.use('/transfer', requireLogin, registerTransferRoutes({ db, vulnerable: DEMO_VULNERABLE }));

// 404
app.use((req, res) => {
  res.status(404).render('404', { title: 'Not Found' });
});

app.listen(PORT, HOST, () => {
  // eslint-disable-next-line no-console
  console.log(`[${DEMO_VULNERABLE ? 'VULNERABLE' : 'SECURE'}] SQLi demo listening at http://${HOST}:${PORT}`);
});
