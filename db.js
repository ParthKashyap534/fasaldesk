const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && process.env.DATABASE_URL.includes('neon.tech')
    ? { rejectUnauthorized: false }
    : false,
});

async function initDB() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        key VARCHAR(100) PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        google_id VARCHAR(120),
        avatar_url TEXT,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(160) UNIQUE NOT NULL,
        password_hash TEXT,
        role VARCHAR(30) NOT NULL CHECK (role IN ('buyer', 'vendor', 'delivery', 'admin')),
        buyer_type VARCHAR(30),
        company_name VARCHAR(160),
        business_size VARCHAR(120),
        gst_or_fpo_id VARCHAR(80),
        bank_account_no VARCHAR(60),
        ifsc_code VARCHAR(30),
        upi_id VARCHAR(120),
        address_line TEXT,
        city VARCHAR(80),
        state VARCHAR(80),
        pincode VARCHAR(20),
        location VARCHAR(220),
        phone VARCHAR(40),
        email_verified BOOLEAN DEFAULT TRUE,
        profile_completed BOOLEAN DEFAULT FALSE,
        is_verified BOOLEAN DEFAULT FALSE,
        admin_verified BOOLEAN DEFAULT FALSE,
        welcome_email_sent BOOLEAN DEFAULT FALSE,
        verification_note TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS verification_documents (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        doc_type VARCHAR(100) NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        file_base64 TEXT NOT NULL,
        ai_status VARCHAR(40) DEFAULT 'pending',
        ai_remarks TEXT,
        extracted_id VARCHAR(120),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        vendor_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(160) NOT NULL,
        category VARCHAR(80) NOT NULL,
        variety VARCHAR(120),
        grade VARCHAR(40) DEFAULT 'Grade A',
        available_date DATE DEFAULT CURRENT_DATE,
        packaging_type VARCHAR(80) DEFAULT 'Ventilated Crates',
        price_per_kg NUMERIC(10,2) NOT NULL DEFAULT 25.00,
        price_per_quintal NUMERIC(10,2) NOT NULL DEFAULT 2500.00,
        min_order_kg NUMERIC(10,2) DEFAULT 1.00,
        available_kg NUMERIC(10,2) NOT NULL DEFAULT 100.00,
        min_order_quintals NUMERIC(10,2) DEFAULT 1.00,
        available_quintals NUMERIC(10,2) NOT NULL DEFAULT 100.00,
        mandi_location VARCHAR(160),
        image_url TEXT,
        status VARCHAR(30) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        order_code VARCHAR(40) UNIQUE NOT NULL,
        buyer_id INTEGER REFERENCES users(id),
        vendor_id INTEGER REFERENCES users(id),
        product_id INTEGER REFERENCES products(id),
        delivery_partner_id INTEGER REFERENCES users(id),
        quantity_kg NUMERIC(10,2) NOT NULL DEFAULT 1.00,
        quantity_quintals NUMERIC(10,2) NOT NULL DEFAULT 1.00,
        unit_price NUMERIC(10,2) NOT NULL,
        total_amount NUMERIC(12,2) NOT NULL,
        delivery_address TEXT NOT NULL,
        scheduled_date DATE NOT NULL DEFAULT CURRENT_DATE,
        scheduled_time VARCHAR(60) NOT NULL DEFAULT '06:00 AM - 08:00 AM',
        pickup_stops_json TEXT,
        live_lat DOUBLE PRECISION,
        live_lng DOUBLE PRECISION,
        live_location_text VARCHAR(220) DEFAULT 'Scheduled - Awaiting Pickup',
        status VARCHAR(40) DEFAULT 'scheduled',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Safe migrations for existing Neon PostgreSQL tables
    await client.query(`
      ALTER TABLE products ADD COLUMN IF NOT EXISTS price_per_kg NUMERIC(10,2) DEFAULT 25.00;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS min_order_kg NUMERIC(10,2) DEFAULT 0.50;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS available_kg NUMERIC(10,2) DEFAULT 100.00;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT;
      ALTER TABLE products ALTER COLUMN available_quintals TYPE NUMERIC(10,2);
      ALTER TABLE products ALTER COLUMN min_order_quintals TYPE NUMERIC(10,2);

      ALTER TABLE orders ADD COLUMN IF NOT EXISTS quantity_kg NUMERIC(10,2) DEFAULT 1.00;
      ALTER TABLE orders ALTER COLUMN quantity_quintals TYPE NUMERIC(10,2);

      UPDATE products
      SET price_per_kg = ROUND(price_per_quintal / 100.0, 2)
      WHERE (price_per_kg IS NULL OR price_per_kg = 25.00) AND price_per_quintal IS NOT NULL;

      UPDATE products
      SET available_kg = available_quintals
      WHERE available_kg = 100.00 AND available_quintals IS NOT NULL;
    `);

    // Ensure Personal Admin Account exists
    const adminHash = await bcrypt.hash('Fasal@2026', 10);
    await client.query(
      `INSERT INTO users (name, email, password_hash, role, company_name, location, email_verified, profile_completed, is_verified, admin_verified)
       VALUES ('FasalDesk Master Admin', 'fasaldesk.ops@gmail.com', $1, 'admin', 'FasalDesk HQ', 'Udaipur, Rajasthan', TRUE, TRUE, TRUE, TRUE)
       ON CONFLICT (email) DO UPDATE SET role = 'admin', admin_verified = TRUE, is_verified = TRUE`,
      [adminHash]
    );

    console.log('Neon PostgreSQL (Kg Pricing + Photo Support) Ready!');
  } finally {
    client.release();
  }
}

module.exports = { pool, initDB };