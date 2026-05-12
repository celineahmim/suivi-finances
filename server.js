var express = require('express');
var session = require('express-session');
var Database = require('better-sqlite3');
var path = require('path');
var fs = require('fs');

var app = express();
var PORT = process.env.PORT || 3000;

var DB_DIR = process.env.DB_DIR || path.join(__dirname, 'data');
if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
var db = new Database(path.join(DB_DIR, 'finances.db'));

db.exec('CREATE TABLE IF NOT EXISTS transactions (id INTEGER PRIMARY KEY AUTOINCREMENT,date TEXT NOT NULL,type TEXT NOT NULL,cat TEXT NOT NULL,amt REAL NOT NULL,cur TEXT NOT NULL,note TEXT DEFAULT \'\',created_at TEXT DEFAULT (datetime(\'now\')));CREATE TABLE IF NOT EXISTS rates (key TEXT PRIMARY KEY,val REAL NOT NULL);');

var defaultRates = { USD: 0.8423, CAD: 0.6186, DZD: 279 };
Object.keys(defaultRates).forEach(function(k) {
  db.prepare('INSERT OR IGNORE INTO rates (key, val) VALUES (?, ?)').run(k, defaultRates[k]);
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'c3l1n3_secret_2024',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 }
}));

var ADMIN_USER = process.env.ADMIN_USER || 'celine17';
var ADMIN_PASS = process.env.ADMIN_PASS || 'celine17';

function requireAuth(req, res, next) {
  if (req.session && req.session.authenticated) return next();
  res.redirect('/login');
}

app.get('/login', function(req, res) {
  if (req.session.authenticated) return res.redirect('/');
  var err = req.query.err ? '<div class="err">Identifiants incorrects</div>' : '';
  res.send('<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connexion</title><style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:system-ui,sans-serif;background:#f0f7ff;min-height:100vh;display:flex;align-items:center;justify-content:center}.card{background:white;border:1px solid #cde0f5;border-radius:16px;padding:2.5rem 2rem;width:320px;box-shadow:0 8px 32px rgba(38,128,235,.1)}h1{font-size:20px;font-weight:700;color:#0d1a2e;margin-bottom:6px;text-align:center}.sub{font-size:12px;color:#8aaac8;text-align:center;margin-bottom:1.75rem}label{font-size:11px;font-weight:600;color:#4a6080;text-transform:uppercase;letter-spacing:.05em;display:block;margin-bottom:5px}input{width:100%;padding:10px 12px;border:1px solid #a8ccee;border-radius:8px;font-size:14px;color:#0d1a2e;background:white;margin-bottom:14px}input:focus{outline:none;border-color:#2680eb}button{width:100%;background:#2680eb;color:white;border:none;border-radius:50px;padding:11px;font-size:14px;font-weight:600;cursor:pointer}.err{background:#fee4e2;color:#991b1b;border-radius:8px;padding:9px 12px;font-size:12px;margin-bottom:14px;text-align:center}</style></head><body><div class="card"><h1>Suivi Finances</h1><div class="sub">Espace personnel</div>' + err + '<form method="POST" action="/login"><label>Identifiant</label><input type="text" name="username" autofocus><label>Mot de passe</label><input type="password" name="password"><button type="submit">Se connecter</button></form></div></body></html>');
});

app.post('/login', function(req, res) {
  if (req.body.username === ADMIN_USER && req.body.password === ADMIN_PASS) {
    req.session.authenticated = true;
    return res.redirect('/');
  }
  res.redirect('/login?err=1');
});

app.get('/logout', function(req, res) {
  req.session.destroy(function() { res.redirect('/login'); });
});

app.use(requireAuth, express.static(path.join(__dirname, 'public')));

app.get('/api/transactions', requireAuth, function(req, res) {
  res.json(db.prepare('SELECT * FROM transactions ORDER BY date DESC').all());
});

app.post('/api/transactions', requireAuth, function(req, res) {
  var d = req.body;
  if (!d.date || !d.type || !d.cat || !d.amt) return res.status(400).json({ error: 'Champs manquants' });
  var info = db.prepare('INSERT INTO transactions (date,type,cat,amt,cur,note) VALUES (?,?,?,?,?,?)').run(d.date, d.type, d.cat, parseFloat(d.amt), d.cur || 'EUR', d.note || '');
  res.json({ id: info.lastInsertRowid });
});

app.delete('/api/transactions/:id', requireAuth, function(req, res) {
  db.prepare('DELETE FROM transactions WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/rates', requireAuth, function(req, res) {
  var obj = {};
  db.prepare('SELECT key,val FROM rates').all().forEach(function(r) { obj[r.key] = r.val; });
  res.json(obj);
});

app.post('/api/rates', requireAuth, function(req, res) {
  var b = req.body;
  ['USD','CAD','DZD'].forEach(function(k) {
    if (b[k] !== undefined) db.prepare('INSERT OR REPLACE INTO rates (key,val) VALUES (?,?)').run(k, parseFloat(b[k]));
  });
  res.json({ ok: true });
});

app.listen(PORT, function() { console.log('Running on port ' + PORT); });