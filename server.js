const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { google } = require('googleapis');
const { pool, initDB } = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const PYTHON_AGENT_URL = process.env.PYTHON_AGENT_URL || 'http://127.0.0.1:8000';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const JWT_SECRET = process.env.JWT_SECRET || 'fasaldesk_secret_key_2026';
const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || `http://localhost:${PORT}/api/auth/google/callback`;

let pyProc = null;

function startPythonAgent() {
  const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
  pyProc = spawn(pyCmd, ['-m', 'uvicorn', 'ai_agent:app', '--host', '127.0.0.1', '--port', '8000'], {
    stdio: 'inherit',
  });
  pyProc.on('error', (err) => {
    console.error('Python Agent spawn notice:', err.message);
  });
}

function stopPythonAgent() {
  if (pyProc && !pyProc.killed) {
    try {
      pyProc.kill();
    } catch {}
  }
}

process.on('exit', stopPythonAgent);
process.on('SIGINT', () => {
  stopPythonAgent();
  process.exit(0);
});
process.on('SIGTERM', () => {
  stopPythonAgent();
  process.exit(0);
});

function createOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    REDIRECT_URI
  );
}

async function callPythonAgent(endpoint, body = null, method = 'POST') {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body && method !== 'GET') {
    opts.body = JSON.stringify(body);
  }

  let lastErr = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45000);
      const res = await fetch(`${PYTHON_AGENT_URL}${endpoint}`, { ...opts, signal: controller.signal });
      clearTimeout(timeout);

      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { detail: text };
      }

      if (!res.ok) throw new Error(data.detail || `Support AI service status ${res.status}`);
      return data;
    } catch (err) {
      lastErr = err;
      const msg = String(err.message || '');
      if (msg.includes('ECONNREFUSED') || msg.includes('fetch failed')) {
        await new Promise((r) => setTimeout(r, 900));
        continue;
      }
      throw err;
    }
  }
  throw lastErr || new Error('Support AI service unavailable');
}

app.use(cors());
app.use(express.json({ limit: '15mb' }));

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Please sign in' });
  }
  try {
    const token = authHeader.split(' ')[1];
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Session expired, please sign in again' });
  }
}

async function requireVerified(req, res, next) {
  if (req.user.role === 'admin') return next();
  const r = await pool.query('SELECT admin_verified FROM users WHERE id = $1', [req.user.id]);
  if (!r.rows[0]?.admin_verified) {
    return res.status(403).json({ error: 'Please complete "Become a Verified Member" first to perform live actions.' });
  }
  next();
}

// =========================================================================
// 1. GOOGLE SIGN-IN + EVERY-LOGIN TEMPLATED WELCOME / WELCOME-BACK EMAIL
// =========================================================================
app.get('/api/auth/google/start', (req, res) => {
  const role = ['buyer', 'vendor', 'delivery'].includes(req.query.role) ? req.query.role : 'buyer';
  const oauth2Client = createOAuthClient();
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'select_account',
    scope: ['openid', 'email', 'profile'],
    state: `login:${role}`,
  });
  res.json({ url });
});

app.get('/api/admin/gmail/status', authenticate, async (req, res) => {
  const r = await pool.query(`SELECT updated_at FROM system_settings WHERE key = 'gmail_refresh_token'`);
  res.json({ connected: r.rows.length > 0, redirect_uri: REDIRECT_URI });
});

app.get('/api/admin/gmail/auth-url', authenticate, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const oauth2Client = createOAuthClient();
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    login_hint: 'fasaldesk.ops@gmail.com',
    scope: ['[https://www.googleapis.com/auth/gmail.send](https://www.googleapis.com/auth/gmail.send)', 'openid', 'email', 'profile'],
    state: 'admin_gmail_connect',
  });
  res.json({ url });
});

app.get('/api/auth/google/callback', async (req, res) => {
  const { code, state } = req.query;
  if (!code) return res.status(400).send('Authorization code missing');

  try {
    const oauth2Client = createOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    if (state === 'admin_gmail_connect') {
      if (tokens.refresh_token) {
        await pool.query(
          `INSERT INTO system_settings (key, value, updated_at)
           VALUES ('gmail_refresh_token', $1, CURRENT_TIMESTAMP)
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP`,
          [tokens.refresh_token]
        );
      }
      return res.redirect(`${FRONTEND_URL}/?gmail=connected`);
    }

    const chosenRole = (state || 'login:buyer').replace('login:', '');
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const { data: profile } = await oauth2.userinfo.get();

    const cleanEmail = profile.email.toLowerCase();
    const existing = await pool.query('SELECT * FROM users WHERE email = $1', [cleanEmail]);
    const isReturningUser = existing.rows.length > 0;

    let user;
    if (isReturningUser) {
      const updated = await pool.query(
        `UPDATE users SET
          google_id = $1,
          avatar_url = $2,
          role = CASE WHEN admin_verified = FALSE AND role != 'admin' THEN $3 ELSE role END
         WHERE email = $4 RETURNING *`,
        [profile.id, profile.picture || '', chosenRole, cleanEmail]
      );
      user = updated.rows[0];
    } else {
      const inserted = await pool.query(
        `INSERT INTO users (google_id, avatar_url, name, email, role, email_verified, profile_completed, admin_verified, welcome_email_sent)
         VALUES ($1, $2, $3, $4, $5, TRUE, FALSE, FALSE, FALSE)
         RETURNING *`,
        [profile.id, profile.picture || '', profile.name || cleanEmail.split('@')[0], cleanEmail, chosenRole]
      );
      user = inserted.rows[0];
    }

    if (user.role !== 'admin') {
      callPythonAgent('/agent/send-welcome-email', {
        user_id: user.id,
        is_returning: isReturningUser,
      })
        .then(async (mailRes) => {
          console.log(isReturningUser ? 'Welcome-Back template sent:' : 'Welcome template sent:', mailRes);
          if (mailRes.sent && !user.welcome_email_sent) {
            await pool.query('UPDATE users SET welcome_email_sent = TRUE WHERE id = $1', [user.id]);
          }
        })
        .catch((e) => console.error('Login email failed:', e.message));
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
    res.redirect(`${FRONTEND_URL}/?token=${encodeURIComponent(token)}`);
  } catch (err) {
    res.status(500).send('Google Sign-In Error: ' + err.message);
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
    if (result.rows.length === 0) return res.status(401).json({ error: 'Account not found' });
    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash || '');
    if (!valid) return res.status(401).json({ error: 'Invalid password' });

    if (user.role !== 'admin') {
      callPythonAgent('/agent/send-welcome-email', { user_id: user.id, is_returning: true })
        .then((mailRes) => console.log('Portal Welcome-Back template sent:', mailRes))
        .catch((e) => console.error('Portal login email failed:', e.message));
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
    delete user.password_hash;
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', authenticate, async (req, res) => {
  const result = await pool.query(
    `SELECT id, google_id, avatar_url, name, email, role, buyer_type, company_name, business_size, gst_or_fpo_id,
            bank_account_no, ifsc_code, upi_id, address_line, city, state, pincode, location, phone,
            profile_completed, admin_verified, verification_note
     FROM users WHERE id = $1`,
    [req.user.id]
  );
  res.json(result.rows[0]);
});

app.post('/api/profile/complete', authenticate, async (req, res) => {
  const {
    buyer_type,
    company_name,
    business_size,
    gst_or_fpo_id,
    bank_account_no,
    ifsc_code,
    upi_id,
    address_line,
    city,
    state,
    pincode,
    phone,
  } = req.body;

  if (!company_name || !address_line || !city || !state || !pincode || !phone || !upi_id) {
    return res.status(400).json({ error: 'Please fill all required business/household, UPI, and address fields' });
  }

  const fullLocation = `${address_line}, ${city}, ${state} - ${pincode}`;
  const autoApproveBuyer = req.user.role === 'buyer';

  try {
    const updated = await pool.query(
      `UPDATE users SET
        buyer_type = $1,
        company_name = $2,
        business_size = $3,
        gst_or_fpo_id = $4,
        bank_account_no = $5,
        ifsc_code = $6,
        upi_id = $7,
        address_line = $8,
        city = $9,
        state = $10,
        pincode = $11,
        location = $12,
        phone = $13,
        profile_completed = TRUE,
        admin_verified = CASE WHEN $14 THEN TRUE ELSE admin_verified END,
        is_verified = CASE WHEN $14 THEN TRUE ELSE is_verified END
       WHERE id = $15
       RETURNING *`,
      [
        buyer_type || null,
        company_name.trim(),
        business_size || '',
        (gst_or_fpo_id || '').trim().toUpperCase(),
        (bank_account_no || '').trim(),
        (ifsc_code || '').trim().toUpperCase(),
        upi_id.trim(),
        address_line.trim(),
        city.trim(),
        state.trim(),
        pincode.trim(),
        fullLocation,
        phone.trim(),
        autoApproveBuyer,
        req.user.id,
      ]
    );

    callPythonAgent('/agent/send-legalities-email', { user_id: req.user.id })
      .then((mailRes) => console.log('Legalities template sent:', mailRes))
      .catch((e) => console.error('Legalities email trigger notice:', e.message));

    const user = updated.rows[0];
    delete user.password_hash;
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// 2. DOCUMENT UPLOAD & VERIFICATION
// =========================================================================
app.get('/api/documents/mine', authenticate, async (req, res) => {
  const result = await pool.query(
    `SELECT id, doc_type, file_name, mime_type, ai_status, extracted_id, ai_remarks, created_at
     FROM verification_documents WHERE user_id = $1 ORDER BY created_at DESC`,
    [req.user.id]
  );
  res.json(result.rows);
});

app.post('/api/documents/upload', authenticate, async (req, res) => {
  const { doc_type, file_name, mime_type, file_base64 } = req.body;
  if (!doc_type || !file_name || !file_base64) {
    return res.status(400).json({ error: 'Please select document type and file' });
  }
  try {
    const cleanBase64 = file_base64.includes(',') ? file_base64.split(',')[1] : file_base64;
    const inserted = await pool.query(
      `INSERT INTO verification_documents (user_id, doc_type, file_name, mime_type, file_base64, ai_status)
       VALUES ($1, $2, $3, $4, $5, 'analyzing') RETURNING id`,
      [req.user.id, doc_type, file_name, mime_type || 'application/pdf', cleanBase64]
    );

    const docId = inserted.rows[0].id;
    const aiResult = await callPythonAgent('/agent/verify-document', { document_id: docId });
    res.json({ document_id: docId, verification: aiResult });
  } catch (err) {
    res.status(500).json({ error: 'Document verification error: ' + err.message });
  }
});

// =========================================================================
// 3. VENDOR TODAY + 7-DAY PRODUCE LISTINGS (₹ / KG + REAL PHOTO UPLOAD)
// =========================================================================
function isValidImageUrl(url) {
  if (!url) return true;
  return typeof url === 'string' && (url.startsWith('data:image/') || url.startsWith('https://'));
}

app.get('/api/products', authenticate, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*,
             COALESCE(p.price_per_kg, ROUND(p.price_per_quintal / 100.0, 2)) AS price_per_kg,
             COALESCE(p.available_kg, p.available_quintals) AS available_kg,
             u.name AS vendor_name, u.company_name AS vendor_company, u.location AS vendor_location,
             u.upi_id AS vendor_upi, u.admin_verified AS vendor_verified
      FROM products p
      JOIN users u ON p.vendor_id = u.id
      WHERE u.admin_verified = TRUE OR p.vendor_id = $1
      ORDER BY p.available_date ASC, p.created_at DESC
    `, [req.user.id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products', authenticate, requireVerified, async (req, res) => {
  if (req.user.role !== 'vendor' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only verified Vendors can list produce' });
  }
  const {
    title,
    category,
    variety,
    grade,
    available_date,
    packaging_type,
    price_per_kg,
    min_order_kg,
    available_kg,
    mandi_location,
    image_url,
  } = req.body;

  const rateKg = Number(price_per_kg);
  const stockKg = Number(available_kg);
  const minKg = Number(min_order_kg) || 0.5;

  if (!title || !Number.isFinite(rateKg) || rateKg <= 0 || !Number.isFinite(stockKg) || stockKg <= 0) {
    return res.status(400).json({ error: 'Valid produce name, positive rate (₹/kg), and positive stock (kg) are required' });
  }
  if (!isValidImageUrl(image_url)) {
    return res.status(400).json({ error: 'Invalid photo format' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO products (
        vendor_id, title, category, variety, grade, available_date, packaging_type,
        price_per_kg, price_per_quintal, min_order_kg, min_order_quintals, available_kg, available_quintals,
        mandi_location, image_url
      )
       VALUES ($1, $2, $3, $4, $5, COALESCE($6::date, CURRENT_DATE), $7, $8, $9, $10, $11, $12, $13, $14, $15) RETURNING *`,
      [
        req.user.id,
        title.trim(),
        category || 'Vegetables',
        (variety || 'Fresh Harvest').trim(),
        grade || 'Grade A',
        available_date || null,
        packaging_type || 'Ventilated Crates',
        rateKg,
        rateKg * 100,
        minKg,
        minKg,
        stockKg,
        stockKg,
        (mandi_location || 'Local Mandi').trim(),
        image_url || null,
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/products/:id/photo', authenticate, async (req, res) => {
  const { image_url } = req.body;
  if (!image_url || !isValidImageUrl(image_url)) {
    return res.status(400).json({ error: 'Please provide a valid photo' });
  }
  try {
    const result = await pool.query(
      `UPDATE products SET image_url = $1 WHERE id = $2 AND (vendor_id = $3 OR $4 = 'admin') RETURNING *`,
      [image_url, req.params.id, req.user.id, req.user.role]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Produce item not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// 4. SCHEDULED MULTI-VENDOR BASKET & LIVE GPS TRACKING (500G / 1KG / BULK KG)
// =========================================================================
app.post('/api/orders/batch', authenticate, requireVerified, async (req, res) => {
  const { items, delivery_address, scheduled_date, scheduled_time, notes } = req.body;
  if (!Array.isArray(items) || items.length === 0 || !delivery_address || !scheduled_date || !scheduled_time) {
    return res.status(400).json({ error: 'Please add items and select delivery address, date, and time slot' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const createdOrders = [];
    const pickupStops = [];

    for (const item of items) {
      const qtyKg = Number(item.quantity_kg);
      if (!Number.isFinite(qtyKg) || qtyKg <= 0) {
        throw new Error('Each item must have a valid positive weight in kg');
      }

      const prodRes = await client.query(
        `SELECT p.*, COALESCE(p.available_kg, p.available_quintals) AS stock_kg,
                COALESCE(p.price_per_kg, ROUND(p.price_per_quintal / 100.0, 2)) AS rate_kg,
                u.company_name AS vendor_company, u.location AS vendor_location
         FROM products p JOIN users u ON p.vendor_id = u.id
         WHERE p.id = $1 FOR UPDATE`,
        [item.product_id]
      );
      if (prodRes.rows.length === 0) throw new Error('Produce lot not found');
      const prod = prodRes.rows[0];
      if (qtyKg > Number(prod.stock_kg)) {
        throw new Error(`Only ${prod.stock_kg} kg available for ${prod.title}`);
      }
      pickupStops.push({
        vendor: prod.vendor_company,
        pickup_location: prod.mandi_location || prod.vendor_location,
        item: `${prod.title} (${qtyKg} kg)`,
      });
    }

    const batchGroup = 'FD-' + Math.floor(100000 + Math.random() * 900000);

    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      const prodRes = await client.query(
        `SELECT *, COALESCE(price_per_kg, ROUND(price_per_quintal / 100.0, 2)) AS rate_kg FROM products WHERE id = $1`,
        [item.product_id]
      );
      const prod = prodRes.rows[0];
      const qtyKg = Number(item.quantity_kg);
      const rateKg = Number(prod.rate_kg);
      const totalAmount = Math.round(qtyKg * rateKg * 100) / 100;
      const orderCode = items.length > 1 ? `${batchGroup}-S${idx + 1}` : batchGroup;

      await client.query(
        `UPDATE products
         SET available_kg = GREATEST(0, COALESCE(available_kg, available_quintals) - $1),
             available_quintals = GREATEST(0, COALESCE(available_kg, available_quintals) - $1)
         WHERE id = $2`,
        [qtyKg, prod.id]
      );

      const ordRes = await client.query(
        `INSERT INTO orders (
          order_code, buyer_id, vendor_id, product_id, quantity_kg, quantity_quintals, unit_price, total_amount,
          delivery_address, scheduled_date, scheduled_time, pickup_stops_json, notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
        [
          orderCode,
          req.user.id,
          prod.vendor_id,
          prod.id,
          qtyKg,
          qtyKg,
          rateKg,
          totalAmount,
          delivery_address.trim(),
          scheduled_date,
          scheduled_time,
          JSON.stringify(pickupStops),
          notes || '',
        ]
      );
      createdOrders.push(ordRes.rows[0]);
    }

    await client.query('COMMIT');
    res.status(201).json({ batch_code: batchGroup, orders: createdOrders });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.get('/api/orders', authenticate, async (req, res) => {
  try {
    let query = `
      SELECT o.*, COALESCE(o.quantity_kg, o.quantity_quintals) AS quantity_kg,
             p.title AS product_title, p.mandi_location, p.image_url AS product_image,
             b.name AS buyer_name, b.company_name AS buyer_company, b.buyer_type, b.phone AS buyer_phone,
             v.name AS vendor_name, v.company_name AS vendor_company, v.phone AS vendor_phone,
             d.name AS delivery_name, d.company_name AS delivery_company, d.phone AS delivery_phone
      FROM orders o
      JOIN products p ON o.product_id = p.id
      JOIN users b ON o.buyer_id = b.id
      JOIN users v ON o.vendor_id = v.id
      LEFT JOIN users d ON o.delivery_partner_id = d.id
    `;
    const params = [];
    if (req.user.role === 'buyer') {
      query += ' WHERE o.buyer_id = $1';
      params.push(req.user.id);
    } else if (req.user.role === 'vendor') {
      query += ' WHERE o.vendor_id = $1';
      params.push(req.user.id);
    } else if (req.user.role === 'delivery') {
      query += ` WHERE o.delivery_partner_id = $1 OR o.delivery_partner_id IS NULL`;
      params.push(req.user.id);
    }
    query += ' ORDER BY o.created_at DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/orders/:id/status', authenticate, requireVerified, async (req, res) => {
  const { status, live_lat, live_lng, live_location_text } = req.body;
  const allowedStatuses = ['scheduled', 'confirmed', 'picked_up', 'in_transit', 'delivered', 'cancelled'];
  if (status && !allowedStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status' });
  }

  try {
    if (req.user.role === 'delivery') {
      const result = await pool.query(
        `UPDATE orders SET
          status = COALESCE($1, status),
          delivery_partner_id = COALESCE(delivery_partner_id, $2),
          live_lat = COALESCE($3, live_lat),
          live_lng = COALESCE($4, live_lng),
          live_location_text = COALESCE($5, live_location_text)
         WHERE id = $6 AND (delivery_partner_id = $2 OR delivery_partner_id IS NULL) RETURNING *`,
        [status || null, req.user.id, live_lat ?? null, live_lng ?? null, live_location_text || null, req.params.id]
      );
      if (result.rows.length === 0) return res.status(403).json({ error: 'Order assigned to another driver' });
      return res.json(result.rows[0]);
    }

    const result = await pool.query(
      `UPDATE orders SET status = $1
       WHERE id = $2 AND (buyer_id = $3 OR vendor_id = $3 OR $4 = 'admin') RETURNING *`,
      [status, req.params.id, req.user.id, req.user.role]
    );
    if (result.rows.length === 0) return res.status(403).json({ error: 'Not authorized to update this order' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// 5. ADMIN CONTROL PANEL & SMART PRODUCE / SUPPORT AI BRIDGE
// =========================================================================
app.get('/api/admin/overview', authenticate, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  try {
    const [usersRes, docsRes, ordersRes, productsRes] = await Promise.all([
      pool.query('SELECT * FROM users ORDER BY created_at DESC'),
      pool.query(`
        SELECT d.id, d.user_id, d.doc_type, d.file_name, d.mime_type, d.ai_status, d.extracted_id, d.ai_remarks, d.created_at,
               u.name, u.email, u.role, u.company_name
        FROM verification_documents d JOIN users u ON d.user_id = u.id ORDER BY d.created_at DESC
      `),
      pool.query(`
        SELECT o.*, COALESCE(o.quantity_kg, o.quantity_quintals) AS quantity_kg,
               p.title AS product_title, b.company_name AS buyer_company, b.buyer_type,
               v.company_name AS vendor_company, d.company_name AS delivery_company
        FROM orders o
        JOIN products p ON o.product_id = p.id
        JOIN users b ON o.buyer_id = b.id
        JOIN users v ON o.vendor_id = v.id
        LEFT JOIN users d ON o.delivery_partner_id = d.id
        ORDER BY o.created_at DESC
      `),
      pool.query(`
        SELECT p.*, COALESCE(p.price_per_kg, ROUND(p.price_per_quintal / 100.0, 2)) AS price_per_kg,
               COALESCE(p.available_kg, p.available_quintals) AS available_kg,
               u.company_name AS vendor_company
        FROM products p JOIN users u ON p.vendor_id = u.id ORDER BY p.available_date ASC
      `),
    ]);

    const nonAdmin = usersRes.rows.filter((u) => u.role !== 'admin').map(({ password_hash, ...rest }) => rest);
    res.json({
      stats: {
        total_google_signins: nonAdmin.length,
        exploring_users: nonAdmin.filter((u) => !u.admin_verified).length,
        hotels: nonAdmin.filter((u) => u.role === 'buyer' && u.buyer_type === 'hotel').length,
        individuals: nonAdmin.filter((u) => u.role === 'buyer' && u.buyer_type === 'individual').length,
        vendors: nonAdmin.filter((u) => u.role === 'vendor' && u.admin_verified).length,
        delivery_partners: nonAdmin.filter((u) => u.role === 'delivery' && u.admin_verified).length,
        verified_count: nonAdmin.filter((u) => u.admin_verified).length,
        total_orders: ordersRes.rows.length,
        gmv: ordersRes.rows.reduce((s, o) => s + Number(o.total_amount), 0),
      },
      users: nonAdmin,
      documents: docsRes.rows,
      orders: ordersRes.rows,
      products: productsRes.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/documents/:id/download', authenticate, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const r = await pool.query('SELECT file_name, mime_type, file_base64 FROM verification_documents WHERE id = $1', [req.params.id]);
  if (r.rows.length === 0) return res.status(404).send('Not found');
  const doc = r.rows[0];
  const buf = Buffer.from(doc.file_base64, 'base64');
  res.setHeader('Content-Type', doc.mime_type);
  res.setHeader('Content-Disposition', `inline; filename="${doc.file_name}"`);
  res.send(buf);
});

app.get('/api/ai/status', async (req, res) => {
  try {
    const data = await callPythonAgent('/agent/ml/status', null, 'GET');
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai/predict-price', async (req, res) => {
  try {
    const data = await callPythonAgent('/agent/ml/predict-price', req.body, 'POST');
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai/predict-spoilage', async (req, res) => {
  try {
    const data = await callPythonAgent('/agent/ml/predict-spoilage', req.body, 'POST');
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai/rag-search', async (req, res) => {
  try {
    const data = await callPythonAgent('/agent/rag/search', req.body, 'POST');
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const reply = await callPythonAgent('/agent/chat', req.body, 'POST');
    res.json(reply);
  } catch (err) {
    console.error('Support AI Bridge Error:', err.message);
    res.status(503).json({
      reply: 'Our support assistant is experiencing high traffic right now. Please tap Send again in a moment.',
    });
  }
});

const clientDist = path.join(__dirname, 'client', 'dist');
app.use(express.static(clientDist));
app.get('/{*path}', (req, res) => {
  const indexHtml = path.join(clientDist, 'index.html');
  if (fs.existsSync(indexHtml)) {
    return res.sendFile(indexHtml);
  }
  res.status(200).json({
    service: 'FasalDesk Backend API Running',
    frontend_dev_url: FRONTEND_URL,
  });
});

initDB()
  .then(() => {
    startPythonAgent();
    app.listen(PORT, () => {
      console.log(`FasalDesk Production Server + Support AI running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => console.error(err));