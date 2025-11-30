const express = require('express');
const Razorpay = require('razorpay');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

const key_id = process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder';
const key_secret = process.env.RAZORPAY_KEY_SECRET || 'rzp_secret_placeholder';

const razorpay = new Razorpay({ key_id, key_secret });

app.get('/', (req, res) => res.json({ hello: 'server' }));

// health check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: Date.now() });
});

// orders storage using SQLite (better-sqlite3)
const Database = require('better-sqlite3');
const DB_FILE = __dirname + '/orders.db';
const db = new Database(DB_FILE);

// create table if not exists
db.prepare(`
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    paymentId TEXT,
    amount INTEGER,
    currency TEXT,
    method TEXT,
    items TEXT,
    upi TEXT,
    delivery TEXT,
    status TEXT,
    createdAt INTEGER
  )
`).run();

// users table
db.prepare(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    firstName TEXT,
    lastName TEXT,
    email TEXT UNIQUE,
    mobile TEXT,
    password TEXT,
    role TEXT,
    createdAt INTEGER
  )
`).run();

const bcrypt = require('bcryptjs');

app.get('/api/orders', (req, res) => {
  const rows = db.prepare('SELECT * FROM orders ORDER BY createdAt DESC').all();
  const orders = rows.map(r => ({ ...r, items: r.items ? JSON.parse(r.items) : [], delivery: r.delivery ? JSON.parse(r.delivery) : null }));
  res.json({ count: orders.length, orders });
});

// get specific order by id (track)
app.get('/api/orders/:id', (req, res) => {
  try {
    const id = req.params.id;
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'order not found' });
    const order = { ...row, items: row.items ? JSON.parse(row.items) : [], delivery: row.delivery ? JSON.parse(row.delivery) : null };
    res.json({ ok: true, order });
  } catch (e) {
    console.error('order lookup error', e);
    res.status(500).json({ error: String(e) });
  }
});

app.post('/api/orders', (req, res) => {
  const payload = req.body || {};
  const now = Date.now();
  const id = payload.orderId || `local_${now}`;
  const order = {
    id,
    paymentId: payload.paymentId || null,
    amount: payload.amount || null,
    currency: payload.currency || 'INR',
    method: payload.method || 'unknown',
    items: payload.items || [],
    upi: payload.upi || null,
    status: payload.status || (payload.paymentId ? 'paid' : 'created'),
    createdAt: now
  };

  const insert = db.prepare(`INSERT OR REPLACE INTO orders (id, paymentId, amount, currency, method, items, upi, delivery, status, createdAt)
    VALUES (@id, @paymentId, @amount, @currency, @method, @items, @upi, @delivery, @status, @createdAt)`);

  try {
    insert.run({ ...order, items: JSON.stringify(order.items), delivery: order.delivery ? JSON.stringify(order.delivery) : null });
    res.json({ ok: true, order });
  } catch (e) {
    console.error('db insert error', e);
    res.status(500).json({ error: String(e) });
  }
});

// auth endpoints: register/login (demo)
app.post('/api/auth/register', async (req, res) => {
  const { firstName, lastName, email, mobile, password, role } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  try {
    const now = Date.now();
    const id = 'u_' + now;
    const hash = bcrypt.hashSync(password, 10);
    const stmt = db.prepare('INSERT INTO users (id, firstName, lastName, email, mobile, password, role, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    stmt.run(id, firstName || '', lastName || '', email, mobile || '', hash, role || 'customer', now);
    const user = { id, firstName, lastName, email, mobile, role, createdAt: now };
    res.json({ ok: true, user });
  } catch (e) {
    console.error('register error', e);
    if (e && e.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'email already exists' });
    res.status(500).json({ error: String(e) });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password, role } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  try {
    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!userRow) return res.status(401).json({ error: 'invalid credentials' });
    const ok = bcrypt.compareSync(password, userRow.password);
    if (!ok) return res.status(401).json({ error: 'invalid credentials' });
    if (role && userRow.role !== role) return res.status(403).json({ error: 'role mismatch' });
    const user = { id: userRow.id, firstName: userRow.firstName, lastName: userRow.lastName, email: userRow.email, mobile: userRow.mobile, role: userRow.role, createdAt: userRow.createdAt };
    res.json({ ok: true, user });
  } catch (e) {
    console.error('login error', e);
    res.status(500).json({ error: String(e) });
  }
});

// simple admin UI to view orders (very small, no auth — for demo only)
app.get('/admin', (req, res) => {
  res.send(`<!doctype html><html><head><meta charset="utf-8"><title>Orders admin</title><style>body{font-family:Arial;margin:20px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:8px}th{background:#f4f4f4}</style></head><body><h2>Orders (admin view - demo)</h2><div id="root">Loading…</div><script>
    async function load(){
      try{
        const res = await fetch('/api/orders');
        const j = await res.json();
        const root = document.getElementById('root');
        if(!j.count){ root.innerHTML = '<p>No orders</p>'; return; }
        const rows = j.orders.map(o => `<tr><td>${o.id}</td><td>${o.paymentId||''}</td><td>₹${o.amount||''}</td><td>${o.method}</td><td>${o.upi||''}</td><td>${o.delivery? (o.delivery.fullName + ', ' + (o.delivery.phone || '')) : ''}</td><td>${o.status}</td><td>${new Date(o.createdAt).toLocaleString()}</td></tr>`).join('');
        root.innerHTML = `<table><thead><tr><th>ID</th><th>PaymentId</th><th>Amount</th><th>Method</th><th>UPI</th><th>Delivery</th><th>Status</th><th>Created</th></tr></thead><tbody>${rows}</tbody></table>`;
      }catch(e){ document.getElementById('root').innerText = 'Failed to load: '+e.message; }
    }
    load();
  </script></body></html>`);
});

// create an order
app.post('/api/create-order', async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt } = req.body;
    if (!amount) return res.status(400).json({ error: 'amount is required (in rupees, integer or string)' });

    // razorpay needs amount in paise
    const amountInPaise = Math.round(Number(amount) * 100);

    const options = {
      amount: amountInPaise,
      currency,
      receipt: receipt || `receipt_${Date.now()}`,
      payment_capture: 1
    };

    const order = await razorpay.orders.create(options);
    res.json({ orderId: order.id, amount: order.amount, currency: order.currency, key: key_id });
  } catch (err) {
    console.error('create-order error', err);
    res.status(500).json({ error: String(err) });
  }
});

// webhook to receive Razorpay events and verify signature
// set RAZORPAY_WEBHOOK_SECRET in server/.env for verification
const crypto = require('crypto');
app.post('/webhook/razorpay', express.raw({ type: '*/*' }), (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers['x-razorpay-signature'];
  const body = req.body; // raw buffer

  if (!secret || !signature) {
    console.warn('Webhook missed secret or signature');
    return res.status(400).send('missing signature or secret');
  }

  const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
  if (expected !== signature) {
    console.warn('Webhook signature mismatch', { expected, signature });
    return res.status(400).send('invalid signature');
  }

  let parsed;
  try { parsed = JSON.parse(body.toString('utf8')); } catch (e) { parsed = null; }

  // Example: update stored order status when payment.captured / payment.authorized events come in
  if (parsed && parsed.event) {
    const payload = parsed.payload || {};
    // attempt to match by order id or payment id provided in payload
    // check payment object
    const payment = payload.payment && (payload.payment.entity || payload.payment); // different shapes
    const orderIdMaybe = payment && (payment.order_id || payment.orderId || null);
    const paymentIdMaybe = payment && (payment.id || payment.payment_id || null);

    // update order in sqlite if it exists
    try {
      if (orderIdMaybe) {
        const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderIdMaybe);
        if (row) {
          db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(parsed.event, orderIdMaybe);
        }
      }
      if (paymentIdMaybe) {
        const row2 = db.prepare('SELECT * FROM orders WHERE paymentId = ?').get(paymentIdMaybe);
        if (row2) {
          db.prepare('UPDATE orders SET status = ? WHERE paymentId = ?').run(parsed.event, paymentIdMaybe);
        }
      }
    } catch (e) {
      console.error('failed to update order from webhook', e);
    }
  }

  res.json({ ok: true });
});

app.listen(PORT, () => console.log('Server listening on', PORT));
