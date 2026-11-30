import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import express from 'express';
import {
  DEFAULT_SETTINGS,
  SEED_CATEGORIES,
  SEED_GALLERY_ITEMS,
  SEED_MENU_ITEMS,
} from './src/data/seedCatalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOAD_DIR = path.resolve(__dirname, 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const db = new Database(path.join(DATA_DIR, 'nirwana.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Session signing key in memory (or from env)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const VALID_ORDER_METHODS = [
  'Delivery',
  'Bungkus / Take Away',
  'Dine In / Makan di Tempat',
  'Pickup',
  'Dine In',
] as const;
const VALID_PAYMENT_METHODS = ['COD', 'Cash', 'QRIS'] as const;
const VALID_ORDER_STATUSES = [
  'Menunggu Konfirmasi',
  'Pesanan Dikonfirmasi',
  'Menunggu Pembayaran',
  'Pembayaran Diverifikasi',
  'Sedang Diproses',
  'Siap Diambil',
  'Sedang Diantar',
  'Selesai',
  'Dibatalkan',
] as const;
const VALID_PAYMENT_STATUSES = [
  'Belum Dibayar',
  'Menunggu Verifikasi',
  'Sudah Dibayar',
  'Dibatalkan',
] as const;

// Initialize SQLite Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS admin_auth (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    username TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS menu_items (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    is_best_seller INTEGER NOT NULL DEFAULT 0,
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_available INTEGER NOT NULL DEFAULT 1,
    sub_group TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
  );

  CREATE TABLE IF NOT EXISTS delivery_zones (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    fee INTEGER NOT NULL DEFAULT 0,
    min_order INTEGER NOT NULL DEFAULT 0,
    min_order_enabled INTEGER NOT NULL DEFAULT 0,
    estimated_time TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    method TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    order_status TEXT NOT NULL,
    payment_status TEXT NOT NULL,
    subtotal INTEGER NOT NULL,
    shipping_fee INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL,
    delivery_address TEXT NOT NULL DEFAULT '',
    delivery_district TEXT NOT NULL DEFAULT '',
    delivery_zone_id TEXT NOT NULL DEFAULT '',
    delivery_landmark TEXT NOT NULL DEFAULT '',
    courier_notes TEXT NOT NULL DEFAULT '',
    pickup_time TEXT NOT NULL DEFAULT '',
    dine_in_guests INTEGER,
    table_number TEXT NOT NULL DEFAULT '',
    general_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    menu_item_id TEXT NOT NULL,
    item_name TEXT NOT NULL,
    unit_price INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    subtotal INTEGER NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS order_sequences (
    date_key TEXT PRIMARY KEY,
    last_seq INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS gallery_items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Restoran',
    image_url TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS business_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

// Migrate existing admin_auth table cleanly if username column is missing
const adminAuthCols = db.prepare('PRAGMA table_info(admin_auth)').all() as Array<{ name: string }>;
if (!adminAuthCols.some((c) => c.name === 'username')) {
  db.exec("ALTER TABLE admin_auth ADD COLUMN username TEXT NOT NULL DEFAULT ''");
}
// Clear incomplete legacy row created before username was introduced so owner can claim username+password cleanly
db.prepare("DELETE FROM admin_auth WHERE TRIM(username) = ''").run();

// Seed initial data and sync newly added seed entries idempotently
function seedDatabase() {
  const insertCat = db.prepare(
    'INSERT OR IGNORE INTO categories (id, slug, name, sort_order) VALUES (?, ?, ?, ?)'
  );
  const catTx = db.transaction(() => {
    for (const c of SEED_CATEGORIES) {
      insertCat.run(c.id, c.slug, c.name, c.sortOrder);
    }
  });
  catTx();

  const insertMenu = db.prepare(`
    INSERT OR IGNORE INTO menu_items (
      id, category_id, name, price, description, image_url,
      is_best_seller, is_featured, is_available, sub_group, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const backfillMenuImg = db.prepare(
    "UPDATE menu_items SET image_url = ? WHERE id = ? AND (image_url IS NULL OR image_url = '')"
  );
  const menuTx = db.transaction(() => {
    for (const m of SEED_MENU_ITEMS) {
      insertMenu.run(
        m.id,
        m.categoryId,
        m.name,
        m.price,
        m.description,
        m.imageUrl,
        m.isBestSeller ? 1 : 0,
        m.isFeatured ? 1 : 0,
        m.isAvailable ? 1 : 0,
        m.subGroup,
        m.sortOrder
      );
      if (m.imageUrl) {
        backfillMenuImg.run(m.imageUrl, m.id);
      }
    }
  });
  menuTx();

  const galCount = (db.prepare('SELECT COUNT(*) as cnt FROM gallery_items').get() as { cnt: number }).cnt;
  if (galCount === 0) {
    const insertGal = db.prepare(
      'INSERT INTO gallery_items (id, title, category, image_url, sort_order) VALUES (?, ?, ?, ?, ?)'
    );
    const tx = db.transaction(() => {
      for (const g of SEED_GALLERY_ITEMS) {
        insertGal.run(g.id, g.title, g.category, g.imageUrl, g.sortOrder);
      }
    });
    tx();
  }

  const settingsCount = (db.prepare('SELECT COUNT(*) as cnt FROM business_settings').get() as { cnt: number }).cnt;
  if (settingsCount === 0) {
    const insertSetting = db.prepare('INSERT INTO business_settings (key, value) VALUES (?, ?)');
    const tx = db.transaction(() => {
      insertSetting.run('restaurant', JSON.stringify(DEFAULT_SETTINGS.restaurant));
      insertSetting.run('payment', JSON.stringify(DEFAULT_SETTINGS.payment));
      insertSetting.run('orderConfig', JSON.stringify(DEFAULT_SETTINGS.orderConfig));
      insertSetting.run('website', JSON.stringify(DEFAULT_SETTINGS.website));
    });
    tx();
  } else {
    // Ensure official restaurant logo is populated if still empty
    const restaurantRow = db.prepare("SELECT value FROM business_settings WHERE key = 'restaurant'").get() as
      | { value: string }
      | undefined;
    if (restaurantRow) {
      try {
        const parsed = JSON.parse(restaurantRow.value);
        let changed = false;
        if (!parsed.logoUrl) {
          parsed.logoUrl = DEFAULT_SETTINGS.restaurant.logoUrl;
          changed = true;
        }
        if (!parsed.weekdayOpenTime) {
          parsed.weekdayOpenTime = parsed.openTime || DEFAULT_SETTINGS.restaurant.weekdayOpenTime;
          changed = true;
        }
        if (!parsed.weekdayCloseTime) {
          parsed.weekdayCloseTime = parsed.closeTime || DEFAULT_SETTINGS.restaurant.weekdayCloseTime;
          changed = true;
        }
        if (!parsed.weekendOpenTime) {
          parsed.weekendOpenTime = DEFAULT_SETTINGS.restaurant.weekendOpenTime;
          changed = true;
        }
        if (!parsed.weekendCloseTime) {
          parsed.weekendCloseTime = DEFAULT_SETTINGS.restaurant.weekendCloseTime;
          changed = true;
        }
        if (!parsed.openTime) {
          parsed.openTime = parsed.weekdayOpenTime || DEFAULT_SETTINGS.restaurant.openTime;
          changed = true;
        }
        if (!parsed.closeTime) {
          parsed.closeTime = parsed.weekdayCloseTime || DEFAULT_SETTINGS.restaurant.closeTime;
          changed = true;
        }
        if (changed) {
          db.prepare("UPDATE business_settings SET value = ? WHERE key = 'restaurant'").run(
            JSON.stringify(parsed)
          );
        }
      } catch {
        // ignore malformed json
      }
    }

    // Ensure official QRIS image is populated if still empty
    const paymentRow = db.prepare("SELECT value FROM business_settings WHERE key = 'payment'").get() as
      | { value: string }
      | undefined;
    if (paymentRow) {
      try {
        const parsed = JSON.parse(paymentRow.value);
        if (!parsed.qrisImageUrl) {
          parsed.qrisImageUrl = DEFAULT_SETTINGS.payment.qrisImageUrl;
          parsed.qrisInstructions = DEFAULT_SETTINGS.payment.qrisInstructions;
          db.prepare("UPDATE business_settings SET value = ? WHERE key = 'payment'").run(
            JSON.stringify(parsed)
          );
        }
      } catch {
        // ignore malformed json
      }
    }
  }
}

seedDatabase();

// Password hashing helpers (scrypt)
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function verifyConstantTime(candidate: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function verifyEnvPassword(candidate: string, envPass: string): boolean {
  return verifyConstantTime(candidate, envPass);
}

function signAdminToken(): string {
  const payload = {
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  if (!token || !token.includes('.')) return false;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return false;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    return payload.role === 'admin' && typeof payload.exp === 'number' && payload.exp > Date.now();
  } catch {
    return false;
  }
}

function extractBearerToken(req: express.Request): string {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = extractBearerToken(req);
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Sesi administrator tidak valid atau telah berakhir.' });
    return;
  }
  next();
}

// Helper to read settings
function getSettingsObject() {
  const rows = db.prepare('SELECT key, value FROM business_settings').all() as Array<{ key: string; value: string }>;
  const result: Record<string, Record<string, unknown>> = {
    restaurant: { ...DEFAULT_SETTINGS.restaurant },
    payment: { ...DEFAULT_SETTINGS.payment },
    orderConfig: { ...DEFAULT_SETTINGS.orderConfig },
    website: { ...DEFAULT_SETTINGS.website },
  };
  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.value);
      if (parsed && typeof parsed === 'object' && row.key in result) {
        result[row.key] = { ...result[row.key], ...parsed };
      } else {
        result[row.key] = parsed;
      }
    } catch {
      // ignore malformed
    }
  }
  return result as typeof DEFAULT_SETTINGS;
}

// Helper to map menu row
interface RawMenuRow {
  id: string;
  category_id: string;
  category_name: string | null;
  name: string;
  price: number;
  description: string;
  image_url: string;
  is_best_seller: number;
  is_featured: number;
  is_available: number;
  sub_group: string;
  sort_order: number;
}

function mapMenuRow(r: RawMenuRow) {
  return {
    id: r.id,
    categoryId: r.category_id,
    categoryName: r.category_name || '',
    name: r.name,
    price: r.price,
    description: r.description,
    imageUrl: r.image_url,
    isBestSeller: Boolean(r.is_best_seller),
    isFeatured: Boolean(r.is_featured),
    isAvailable: Boolean(r.is_available),
    subGroup: r.sub_group || '',
    sortOrder: r.sort_order,
  };
}

interface RawOrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  method: string;
  payment_method: string;
  order_status: string;
  payment_status: string;
  subtotal: number;
  shipping_fee: number;
  total: number;
  delivery_address: string;
  delivery_district: string;
  delivery_zone_id: string;
  delivery_landmark: string;
  courier_notes: string;
  pickup_time: string;
  dine_in_guests: number | null;
  table_number: string;
  general_notes: string;
  created_at: string;
  updated_at: string;
}

interface RawOrderItemRow {
  id: string;
  order_id: string;
  menu_item_id: string;
  item_name: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
}

function mapOrderRow(o: RawOrderRow, items: RawOrderItemRow[]) {
  return {
    id: o.id,
    orderNumber: o.order_number,
    customerName: o.customer_name,
    customerPhone: o.customer_phone,
    method: o.method,
    paymentMethod: o.payment_method,
    orderStatus: o.order_status,
    paymentStatus: o.payment_status,
    subtotal: o.subtotal,
    shippingFee: o.shipping_fee,
    total: o.total,
    deliveryAddress: o.delivery_address,
    deliveryDistrict: o.delivery_district,
    deliveryZoneId: o.delivery_zone_id,
    deliveryLandmark: o.delivery_landmark,
    courierNotes: o.courier_notes,
    pickupTime: o.pickup_time,
    dineInGuests: o.dine_in_guests,
    tableNumber: o.table_number,
    generalNotes: o.general_notes,
    createdAt: o.created_at,
    updatedAt: o.updated_at,
    items: items.map((it) => ({
      id: it.id,
      orderId: it.order_id,
      menuItemId: it.menu_item_id,
      itemName: it.item_name,
      unitPrice: it.unit_price,
      quantity: it.quantity,
      subtotal: it.subtotal,
    })),
  };
}

// Express App
const app = express();
app.use(express.json({ limit: '8mb' }));

// Serve uploaded images safely
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

// ============================================================
// PUBLIC API ROUTES
// ============================================================

app.get('/api/bootstrap', (_req, res) => {
  const categories = db
    .prepare('SELECT id, slug, name, sort_order as sortOrder FROM categories ORDER BY sort_order ASC, name ASC')
    .all();

  const rawMenus = db
    .prepare(`
      SELECT m.*, c.name as category_name
      FROM menu_items m
      LEFT JOIN categories c ON m.category_id = c.id
      ORDER BY m.sort_order ASC, m.name ASC
    `)
    .all() as RawMenuRow[];

  const zones = db
    .prepare(`
      SELECT id, name, fee, min_order as minOrder, min_order_enabled as minOrderEnabled,
             estimated_time as estimatedTime, is_active as isActive
      FROM delivery_zones
      WHERE is_active = 1
      ORDER BY name ASC
    `)
    .all()
    .map((z: any) => ({
      ...z,
      minOrderEnabled: Boolean(z.minOrderEnabled),
      isActive: Boolean(z.isActive),
    }));

  const gallery = db
    .prepare('SELECT id, title, category, image_url as imageUrl, sort_order as sortOrder FROM gallery_items ORDER BY sort_order ASC')
    .all();

  const settings = getSettingsObject();

  res.json({
    categories,
    menuItems: rawMenus.map(mapMenuRow),
    deliveryZones: zones,
    galleryItems: gallery,
    settings,
  });
});

// Create Order (with server-side price recalculation & atomic unique order number)
app.post('/api/orders', (req, res) => {
  const body = req.body || {};
  const customerName = String(body.customerName || '').trim();
  const customerPhone = String(body.customerPhone || '').trim();
  const method = String(body.method || '').trim();
  const paymentMethod = String(body.paymentMethod || '').trim();
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (customerName.length < 2 || customerName.length > 120) {
    res.status(400).json({ error: 'Nama pelanggan wajib diisi (minimal 2 karakter).' });
    return;
  }
  if (!VALID_ORDER_METHODS.includes(method as any)) {
    res.status(400).json({ error: 'Metode pengambilan tidak valid.' });
    return;
  }
  if (method === 'Delivery') {
    if (!/^[0-9+\-\s]{8,20}$/.test(customerPhone)) {
      res.status(400).json({ error: 'Nomor WhatsApp / telepon wajib diisi untuk Delivery.' });
      return;
    }
  }
  if (!VALID_PAYMENT_METHODS.includes(paymentMethod as any)) {
    res.status(400).json({ error: 'Metode pembayaran tidak valid.' });
    return;
  }
  if (rawItems.length === 0 || rawItems.length > 50) {
    res.status(400).json({ error: 'Keranjang belanja kosong atau melebihi batas.' });
    return;
  }

  const settings = getSettingsObject();
  if ((paymentMethod === 'COD' || paymentMethod === 'Cash') && !settings.payment.codEnabled) {
    res.status(400).json({ error: 'Metode pembayaran COD / Cash sedang dinonaktifkan.' });
    return;
  }
  if (paymentMethod === 'COD' && method !== 'Delivery') {
    res.status(400).json({ error: 'Pembayaran COD hanya tersedia untuk metode Delivery.' });
    return;
  }
  if (paymentMethod === 'Cash' && method === 'Delivery') {
    res.status(400).json({ error: 'Untuk Delivery, silakan pilih pembayaran COD atau QRIS.' });
    return;
  }
  if (paymentMethod === 'QRIS' && !settings.payment.qrisEnabled) {
    res.status(400).json({ error: 'Metode pembayaran QRIS sedang dinonaktifkan.' });
    return;
  }

  // Validate method-specific fields
  const deliveryAddress = String(body.deliveryAddress || '').trim();
  const deliveryDistrict = String(body.deliveryDistrict || '').trim();
  const deliveryZoneId = String(body.deliveryZoneId || '').trim();
  const deliveryLandmark = String(body.deliveryLandmark || '').trim();
  const courierNotes = String(body.courierNotes || '').trim();
  const pickupTime = String(body.pickupTime || '').trim();
  const dineInGuests = body.dineInGuests ? Number(body.dineInGuests) : null;
  const tableNumber = String(body.tableNumber || '').trim();
  const generalNotes = String(body.generalNotes || '').trim();

  if (method === 'Delivery') {
    if (deliveryAddress.length < 5) {
      res.status(400).json({ error: 'Alamat lengkap pengantaran wajib diisi.' });
      return;
    }
    if (!deliveryZoneId) {
      res.status(400).json({ error: 'Silakan pilih wilayah pengiriman yang tersedia.' });
      return;
    }
  } else if (method === 'Bungkus / Take Away' || method === 'Pickup') {
    if (!pickupTime) {
      res.status(400).json({ error: 'Waktu pengambilan wajib diisi.' });
      return;
    }
  } else if (method === 'Dine In / Makan di Tempat' || method === 'Dine In') {
    if (!dineInGuests || !Number.isInteger(dineInGuests) || dineInGuests < 1 || dineInGuests > 100) {
      res.status(400).json({ error: 'Jumlah tamu makan di tempat wajib diisi (1-100).' });
      return;
    }
  }

  try {
    const createOrderTx = db.transaction(() => {
      // 1. Validate & recalculate items strictly from DB
      const getMenuStmt = db.prepare('SELECT id, name, price, is_available FROM menu_items WHERE id = ?');
      let subtotal = 0;
      const verifiedItems: Array<{ menuItemId: string; itemName: string; unitPrice: number; quantity: number; subtotal: number }> = [];

      for (const reqItem of rawItems) {
        const menuItemId = String(reqItem?.menuItemId || '');
        const qty = Number(reqItem?.quantity);
        if (!menuItemId || !Number.isInteger(qty) || qty < 1 || qty > 99) {
          throw new Error('VALIDATION:Jumlah produk tidak valid.');
        }
        const dbItem = getMenuStmt.get(menuItemId) as
          | { id: string; name: string; price: number; is_available: number }
          | undefined;
        if (!dbItem) {
          throw new Error('VALIDATION:Salah satu menu tidak ditemukan.');
        }
        if (!dbItem.is_available) {
          throw new Error(`VALIDATION:Menu "${dbItem.name}" sedang tidak tersedia.`);
        }
        if (dbItem.price <= 0) {
          throw new Error(`VALIDATION:Harga menu "${dbItem.name}" belum ditetapkan. Silakan hubungi restoran via WhatsApp.`);
        }
        const lineSubtotal = dbItem.price * qty;
        subtotal += lineSubtotal;
        verifiedItems.push({
          menuItemId: dbItem.id,
          itemName: dbItem.name,
          unitPrice: dbItem.price,
          quantity: qty,
          subtotal: lineSubtotal,
        });
      }

      // 2. Verify Delivery Zone & Shipping Fee
      let shippingFee = 0;
      let resolvedDistrict = deliveryDistrict;
      if (method === 'Delivery') {
        const zone = db
          .prepare('SELECT * FROM delivery_zones WHERE id = ? AND is_active = 1')
          .get(deliveryZoneId) as
          | { id: string; name: string; fee: number; min_order: number; min_order_enabled: number }
          | undefined;
        if (!zone) {
          throw new Error('VALIDATION:Wilayah pengiriman belum tersedia atau tidak aktif.');
        }
        if (zone.min_order_enabled && subtotal < zone.min_order) {
          throw new Error(
            `VALIDATION:Minimum pembelian untuk wilayah ${zone.name} adalah Rp${zone.min_order.toLocaleString('id-ID')}.`
          );
        }
        shippingFee = zone.fee;
        if (!resolvedDistrict) {
          resolvedDistrict = zone.name;
        }
      }

      const total = subtotal + shippingFee;

      // 3. Generate Atomic Unique Order Number (e.g. NR-20261127-001)
      const now = new Date();
      const yyyy = String(now.getFullYear());
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const dateStr = `${yyyy}${mm}${dd}`;
      const prefix = (settings.orderConfig?.prefix || 'NR').replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'NR';

      const existingSeq = db
        .prepare('SELECT last_seq FROM order_sequences WHERE date_key = ?')
        .get(dateStr) as { last_seq: number } | undefined;

      const nextSeq = existingSeq ? existingSeq.last_seq + 1 : 1;
      if (existingSeq) {
        db.prepare('UPDATE order_sequences SET last_seq = ? WHERE date_key = ?').run(nextSeq, dateStr);
      } else {
        db.prepare('INSERT INTO order_sequences (date_key, last_seq) VALUES (?, ?)').run(dateStr, nextSeq);
      }

      let orderNumber = `${prefix}-${dateStr}-${String(nextSeq).padStart(3, '0')}`;
      // Safety collision check
      while (db.prepare('SELECT 1 FROM orders WHERE order_number = ?').get(orderNumber)) {
        const bump = Math.floor(Math.random() * 900 + 100);
        orderNumber = `${prefix}-${dateStr}-${String(nextSeq).padStart(3, '0')}-${bump}`;
      }

      const orderId = crypto.randomUUID();
      const isoNow = now.toISOString();
      const initialOrderStatus =
        paymentMethod === 'QRIS' ? 'Menunggu Pembayaran' : 'Menunggu Konfirmasi';
      const initialPaymentStatus =
        paymentMethod === 'QRIS' ? 'Menunggu Verifikasi' : 'Belum Dibayar';

      db.prepare(`
        INSERT INTO orders (
          id, order_number, customer_name, customer_phone, method, payment_method,
          order_status, payment_status, subtotal, shipping_fee, total,
          delivery_address, delivery_district, delivery_zone_id, delivery_landmark,
          courier_notes, pickup_time, dine_in_guests, table_number, general_notes,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        orderId,
        orderNumber,
        customerName,
        method === 'Delivery' ? customerPhone : '',
        method,
        paymentMethod,
        initialOrderStatus,
        initialPaymentStatus,
        subtotal,
        shippingFee,
        total,
        deliveryAddress,
        resolvedDistrict,
        deliveryZoneId,
        deliveryLandmark,
        courierNotes,
        pickupTime,
        dineInGuests,
        tableNumber,
        generalNotes,
        isoNow,
        isoNow
      );

      const insertOrderItem = db.prepare(`
        INSERT INTO order_items (id, order_id, menu_item_id, item_name, unit_price, quantity, subtotal)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const it of verifiedItems) {
        insertOrderItem.run(
          crypto.randomUUID(),
          orderId,
          it.menuItemId,
          it.itemName,
          it.unitPrice,
          it.quantity,
          it.subtotal
        );
      }

      const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as RawOrderRow;
      const createdItems = db
        .prepare('SELECT * FROM order_items WHERE order_id = ?')
        .all(orderId) as RawOrderItemRow[];

      return mapOrderRow(createdOrder, createdItems);
    });

    const order = createOrderTx();
    res.status(201).json({ order });
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.startsWith('VALIDATION:')) {
      res.status(400).json({ error: msg.replace('VALIDATION:', '') });
      return;
    }
    console.error('Order creation error:', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat memproses pesanan.' });
  }
});

// Public Order Status Tracking by Order Number
app.get('/api/orders/track/:orderNumber', (req, res) => {
  const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
  if (!orderNumber) {
    res.status(400).json({ error: 'Nomor pesanan wajib diisi.' });
    return;
  }
  const order = db
    .prepare('SELECT * FROM orders WHERE UPPER(order_number) = ?')
    .get(orderNumber) as RawOrderRow | undefined;

  if (!order) {
    res.status(404).json({ error: 'Nomor pesanan tidak ditemukan.' });
    return;
  }

  const items = db
    .prepare('SELECT * FROM order_items WHERE order_id = ?')
    .all(order.id) as RawOrderItemRow[];

  // Return sanitized tracking info (mask phone & address)
  const maskedName = order.customer_name.slice(0, 2) + '***';
  res.json({
    order: {
      orderNumber: order.order_number,
      customerInitial: maskedName,
      method: order.method,
      paymentMethod: order.payment_method,
      orderStatus: order.order_status,
      paymentStatus: order.payment_status,
      subtotal: order.subtotal,
      shippingFee: order.shipping_fee,
      total: order.total,
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      items: items.map((it) => ({
        itemName: it.item_name,
        unitPrice: it.unit_price,
        quantity: it.quantity,
        subtotal: it.subtotal,
      })),
    },
  });
});

// ============================================================
// ADMIN AUTH ROUTES
// ============================================================

app.get('/api/admin/auth/status', (req, res) => {
  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  const dbAdmin = db.prepare('SELECT id, username FROM admin_auth WHERE id = 1').get() as
    | { id: number; username: string }
    | undefined;
  const token = extractBearerToken(req);
  const authenticated = verifyAdminToken(token);

  res.json({
    configured: Boolean(envPass || dbAdmin),
    envLocked: Boolean(envPass),
    requiresUsername: true,
    authenticated,
  });
});

app.post('/api/admin/auth/claim', (req, res) => {
  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPass) {
    res.status(403).json({ error: 'Akun admin sudah diatur melalui environment server.' });
    return;
  }
  const existing = db.prepare('SELECT id FROM admin_auth WHERE id = 1').get();
  if (existing) {
    res.status(403).json({ error: 'Akun admin sudah pernah didaftarkan. Silakan login.' });
    return;
  }

  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');
  if (username.length < 3 || username.length > 80) {
    res.status(400).json({ error: 'Username minimal 3 karakter (maks. 80 karakter).' });
    return;
  }
  if (password.length < 8 || password.length > 100) {
    res.status(400).json({ error: 'Password minimal 8 karakter.' });
    return;
  }

  const hash = hashPassword(password);
  db.prepare('INSERT INTO admin_auth (id, username, password_hash, created_at) VALUES (1, ?, ?, ?)').run(
    username.toLowerCase(),
    hash,
    new Date().toISOString()
  );

  const token = signAdminToken();
  res.json({ token });
});

app.post('/api/admin/auth/login', (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');
  if (!username || !password) {
    res.status(400).json({ error: 'Username dan password wajib diisi.' });
    return;
  }

  const envUser = (process.env.ADMIN_USERNAME || '').trim();
  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPass) {
    const userOk = envUser ? verifyConstantTime(username.toLowerCase(), envUser.toLowerCase()) : true;
    const passOk = verifyEnvPassword(password, envPass);
    if (!userOk || !passOk) {
      res.status(401).json({ error: 'Username atau password salah.' });
      return;
    }
    res.json({ token: signAdminToken() });
    return;
  }

  const dbAdmin = db.prepare('SELECT username, password_hash FROM admin_auth WHERE id = 1').get() as
    | { username: string; password_hash: string }
    | undefined;
  if (!dbAdmin) {
    res.status(400).json({ error: 'Akun admin belum diaktivasi.' });
    return;
  }
  const usernameMatches = dbAdmin.username
    ? verifyConstantTime(username.toLowerCase(), dbAdmin.username.trim().toLowerCase())
    : true;
  if (!usernameMatches || !verifyPasswordHash(password, dbAdmin.password_hash)) {
    res.status(401).json({ error: 'Username atau password salah.' });
    return;
  }

  res.json({ token: signAdminToken() });
});

app.post('/api/admin/auth/change-password', requireAdmin, (req, res) => {
  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPass) {
    res.status(400).json({ error: 'Kredensial dikelola melalui environment variable ADMIN_PASSWORD.' });
    return;
  }
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  const newUsername = String(req.body?.newUsername || '').trim();
  if (!newUsername && !newPassword) {
    res.status(400).json({ error: 'Isi username baru atau password baru untuk diperbarui.' });
    return;
  }
  if (newPassword && (newPassword.length < 8 || newPassword.length > 100)) {
    res.status(400).json({ error: 'Password baru minimal 8 karakter.' });
    return;
  }
  if (newUsername && (newUsername.length < 3 || newUsername.length > 80)) {
    res.status(400).json({ error: 'Username baru minimal 3 karakter.' });
    return;
  }
  const dbAdmin = db.prepare('SELECT username, password_hash FROM admin_auth WHERE id = 1').get() as
    | { username: string; password_hash: string }
    | undefined;
  if (!dbAdmin || !verifyPasswordHash(currentPassword, dbAdmin.password_hash)) {
    res.status(401).json({ error: 'Password saat ini tidak sesuai.' });
    return;
  }
  const updatedUsername = newUsername ? newUsername.toLowerCase() : dbAdmin.username;
  const updatedHash = newPassword ? hashPassword(newPassword) : dbAdmin.password_hash;
  db.prepare('UPDATE admin_auth SET username = ?, password_hash = ? WHERE id = 1').run(
    updatedUsername,
    updatedHash
  );
  res.json({ ok: true });
});

// ============================================================
// ADMIN PROTECTED API ROUTES
// ============================================================

app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const totalOrders = (db.prepare('SELECT COUNT(*) as cnt FROM orders').get() as { cnt: number }).cnt;
  const todayPrefix = new Date().toISOString().slice(0, 10);
  const todayOrders = (
    db.prepare('SELECT COUNT(*) as cnt FROM orders WHERE created_at LIKE ?').get(`${todayPrefix}%`) as { cnt: number }
  ).cnt;
  const totalRevenue = (
    db
      .prepare("SELECT COALESCE(SUM(total), 0) as sum FROM orders WHERE order_status != 'Dibatalkan'")
      .get() as { sum: number }
  ).sum;
  const pendingOrders = (
    db
      .prepare(
        "SELECT COUNT(*) as cnt FROM orders WHERE order_status IN ('Menunggu Konfirmasi', 'Menunggu Pembayaran')"
      )
      .get() as { cnt: number }
  ).cnt;
  const totalMenuItems = (db.prepare('SELECT COUNT(*) as cnt FROM menu_items').get() as { cnt: number }).cnt;
  const availableMenuItems = (
    db.prepare('SELECT COUNT(*) as cnt FROM menu_items WHERE is_available = 1').get() as { cnt: number }
  ).cnt;

  const topProducts = db
    .prepare(`
      SELECT oi.item_name as itemName, SUM(oi.quantity) as totalQty, SUM(oi.subtotal) as totalSales
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.order_status != 'Dibatalkan'
      GROUP BY oi.item_name
      ORDER BY totalQty DESC
      LIMIT 8
    `)
    .all();

  res.json({
    stats: {
      totalOrders,
      todayOrders,
      totalRevenue,
      pendingOrders,
      totalMenuItems,
      availableMenuItems,
      topProducts,
    },
  });
});

// Orders Management
app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as RawOrderRow[];
  const itemStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const fullOrders = orders.map((o) => mapOrderRow(o, itemStmt.all(o.id) as RawOrderItemRow[]));
  res.json({ orders: fullOrders });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const orderId = String(req.params.id || '');
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as RawOrderRow | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    return;
  }

  const nextOrderStatus = req.body?.orderStatus ? String(req.body.orderStatus) : existing.order_status;
  const nextPaymentStatus = req.body?.paymentStatus ? String(req.body.paymentStatus) : existing.payment_status;

  if (!VALID_ORDER_STATUSES.includes(nextOrderStatus as any)) {
    res.status(400).json({ error: 'Status pesanan tidak valid.' });
    return;
  }
  if (!VALID_PAYMENT_STATUSES.includes(nextPaymentStatus as any)) {
    res.status(400).json({ error: 'Status pembayaran tidak valid.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE orders SET order_status = ?, payment_status = ?, updated_at = ? WHERE id = ?').run(
    nextOrderStatus,
    nextPaymentStatus,
    now,
    orderId
  );

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as RawOrderRow;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId) as RawOrderItemRow[];
  res.json({ order: mapOrderRow(updated, items) });
});

// Categories Management
app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (name.length < 2) {
    res.status(400).json({ error: 'Nama kategori minimal 2 karakter.' });
    return;
  }
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const id = `cat-${slug}-${Date.now().toString(36)}`;
  const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM categories').get() as { m: number }).m;
  db.prepare('INSERT INTO categories (id, slug, name, sort_order) VALUES (?, ?, ?, ?)').run(
    id,
    `${slug}-${Date.now().toString(36)}`,
    name,
    maxOrder + 1
  );
  res.status(201).json({ category: { id, slug, name, sortOrder: maxOrder + 1 } });
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  const name = String(req.body?.name || '').trim();
  if (name.length < 2) {
    res.status(400).json({ error: 'Nama kategori minimal 2 karakter.' });
    return;
  }
  const info = db.prepare('UPDATE categories SET name = ? WHERE id = ?').run(name, id);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Kategori tidak ditemukan.' });
    return;
  }
  res.json({ ok: true });
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  const count = (db.prepare('SELECT COUNT(*) as cnt FROM menu_items WHERE category_id = ?').get(id) as { cnt: number }).cnt;
  if (count > 0) {
    res.status(400).json({ error: 'Kategori masih memiliki produk menu. Pindahkan atau hapus produk terlebih dahulu.' });
    return;
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Menu Items Management
app.post('/api/admin/menu', requireAdmin, (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const categoryId = String(b.categoryId || '').trim();
  const price = Number(b.price);
  const description = String(b.description || '').trim();
  const imageUrl = String(b.imageUrl || '').trim();
  const subGroup = String(b.subGroup || '').trim();
  const isBestSeller = Boolean(b.isBestSeller);
  const isFeatured = Boolean(b.isFeatured);
  const isAvailable = b.isAvailable === undefined ? true : Boolean(b.isAvailable);

  if (name.length < 2 || !categoryId || !Number.isFinite(price) || price < 0) {
    res.status(400).json({ error: 'Data menu tidak lengkap atau harga tidak valid.' });
    return;
  }
  const cat = db.prepare('SELECT id, name FROM categories WHERE id = ?').get(categoryId) as
    | { id: string; name: string }
    | undefined;
  if (!cat) {
    res.status(400).json({ error: 'Kategori tidak ditemukan.' });
    return;
  }

  const id = `menu-${crypto.randomUUID().slice(0, 8)}`;
  const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM menu_items').get() as { m: number }).m;
  db.prepare(`
    INSERT INTO menu_items (
      id, category_id, name, price, description, image_url,
      is_best_seller, is_featured, is_available, sub_group, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    categoryId,
    name,
    Math.round(price),
    description,
    imageUrl,
    isBestSeller ? 1 : 0,
    isFeatured ? 1 : 0,
    isAvailable ? 1 : 0,
    subGroup,
    maxOrder + 1
  );

  const row = db
    .prepare('SELECT m.*, c.name as category_name FROM menu_items m LEFT JOIN categories c ON m.category_id = c.id WHERE m.id = ?')
    .get(id) as RawMenuRow;
  res.status(201).json({ item: mapMenuRow(row) });
});

app.put('/api/admin/menu/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id) as RawMenuRow | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Menu tidak ditemukan.' });
    return;
  }

  const b = req.body || {};
  const name = b.name !== undefined ? String(b.name).trim() : existing.name;
  const categoryId = b.categoryId !== undefined ? String(b.categoryId).trim() : existing.category_id;
  const price = b.price !== undefined ? Number(b.price) : existing.price;
  const description = b.description !== undefined ? String(b.description).trim() : existing.description;
  const imageUrl = b.imageUrl !== undefined ? String(b.imageUrl).trim() : existing.image_url;
  const subGroup = b.subGroup !== undefined ? String(b.subGroup).trim() : existing.sub_group;
  const isBestSeller = b.isBestSeller !== undefined ? (b.isBestSeller ? 1 : 0) : existing.is_best_seller;
  const isFeatured = b.isFeatured !== undefined ? (b.isFeatured ? 1 : 0) : existing.is_featured;
  const isAvailable = b.isAvailable !== undefined ? (b.isAvailable ? 1 : 0) : existing.is_available;

  if (name.length < 2 || !Number.isFinite(price) || price < 0) {
    res.status(400).json({ error: 'Nama atau harga menu tidak valid.' });
    return;
  }

  db.prepare(`
    UPDATE menu_items
    SET category_id = ?, name = ?, price = ?, description = ?, image_url = ?,
        is_best_seller = ?, is_featured = ?, is_available = ?, sub_group = ?
    WHERE id = ?
  `).run(
    categoryId,
    name,
    Math.round(price),
    description,
    imageUrl,
    isBestSeller,
    isFeatured,
    isAvailable,
    subGroup,
    id
  );

  const row = db
    .prepare('SELECT m.*, c.name as category_name FROM menu_items m LEFT JOIN categories c ON m.category_id = c.id WHERE m.id = ?')
    .get(id) as RawMenuRow;
  res.json({ item: mapMenuRow(row) });
});

app.delete('/api/admin/menu/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  db.prepare('DELETE FROM menu_items WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Delivery Zones Management
app.get('/api/admin/delivery-zones', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(`
      SELECT id, name, fee, min_order as minOrder, min_order_enabled as minOrderEnabled,
             estimated_time as estimatedTime, is_active as isActive
      FROM delivery_zones
      ORDER BY name ASC
    `)
    .all()
    .map((z: any) => ({
      ...z,
      minOrderEnabled: Boolean(z.minOrderEnabled),
      isActive: Boolean(z.isActive),
    }));
  res.json({ zones: rows });
});

app.post('/api/admin/delivery-zones', requireAdmin, (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const fee = Number(b.fee);
  const minOrder = Number(b.minOrder || 0);
  const minOrderEnabled = Boolean(b.minOrderEnabled);
  const estimatedTime = String(b.estimatedTime || '').trim();
  const isActive = b.isActive === undefined ? true : Boolean(b.isActive);

  if (name.length < 2 || !Number.isFinite(fee) || fee < 0 || !Number.isFinite(minOrder) || minOrder < 0) {
    res.status(400).json({ error: 'Data wilayah atau tarif ongkir tidak valid.' });
    return;
  }

  const id = `zone-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(`
    INSERT INTO delivery_zones (id, name, fee, min_order, min_order_enabled, estimated_time, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, Math.round(fee), Math.round(minOrder), minOrderEnabled ? 1 : 0, estimatedTime, isActive ? 1 : 0);

  res.status(201).json({
    zone: {
      id,
      name,
      fee: Math.round(fee),
      minOrder: Math.round(minOrder),
      minOrderEnabled,
      estimatedTime,
      isActive,
    },
  });
});

app.put('/api/admin/delivery-zones/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const fee = Number(b.fee);
  const minOrder = Number(b.minOrder || 0);
  const minOrderEnabled = Boolean(b.minOrderEnabled);
  const estimatedTime = String(b.estimatedTime || '').trim();
  const isActive = Boolean(b.isActive);

  if (name.length < 2 || !Number.isFinite(fee) || fee < 0) {
    res.status(400).json({ error: 'Data wilayah pengiriman tidak valid.' });
    return;
  }

  const info = db
    .prepare(`
      UPDATE delivery_zones
      SET name = ?, fee = ?, min_order = ?, min_order_enabled = ?, estimated_time = ?, is_active = ?
      WHERE id = ?
    `)
    .run(name, Math.round(fee), Math.round(minOrder), minOrderEnabled ? 1 : 0, estimatedTime, isActive ? 1 : 0, id);

  if (info.changes === 0) {
    res.status(404).json({ error: 'Wilayah pengiriman tidak ditemukan.' });
    return;
  }
  res.json({ ok: true });
});

app.delete('/api/admin/delivery-zones/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  db.prepare('DELETE FROM delivery_zones WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Gallery Management
app.post('/api/admin/gallery', requireAdmin, (req, res) => {
  const title = String(req.body?.title || '').trim();
  const category = String(req.body?.category || 'Hidangan').trim();
  const imageUrl = String(req.body?.imageUrl || '').trim();
  if (!title || !imageUrl) {
    res.status(400).json({ error: 'Judul dan gambar galeri wajib diisi.' });
    return;
  }
  const id = `gal-${crypto.randomUUID().slice(0, 8)}`;
  const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM gallery_items').get() as { m: number }).m;
  db.prepare('INSERT INTO gallery_items (id, title, category, image_url, sort_order) VALUES (?, ?, ?, ?, ?)').run(
    id,
    title,
    category,
    imageUrl,
    maxOrder + 1
  );
  res.status(201).json({ item: { id, title, category, imageUrl, sortOrder: maxOrder + 1 } });
});

app.delete('/api/admin/gallery/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  db.prepare('DELETE FROM gallery_items WHERE id = ?').run(id);
  res.json({ ok: true });
});

function normalizeServerTime24h(raw: unknown): string | null {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/\s*WIB$/i, '')
    .replace('.', ':');
  const match = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Business & Website Settings Management
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const current = getSettingsObject();
  const b = req.body || {};

  const incomingRest = b.restaurant && typeof b.restaurant === 'object' ? { ...b.restaurant } : null;
  if (incomingRest) {
    const timeFields = [
      'weekdayOpenTime',
      'weekdayCloseTime',
      'weekendOpenTime',
      'weekendCloseTime',
      'openTime',
      'closeTime',
    ] as const;

    for (const field of timeFields) {
      if (incomingRest[field] !== undefined && String(incomingRest[field]).trim() !== '') {
        const normalized = normalizeServerTime24h(incomingRest[field]);
        if (!normalized) {
          res.status(400).json({
            error: 'Format jam operasional tidak valid. Gunakan format 24 jam (contoh: 10:00 atau 22:00).',
          });
          return;
        }
        incomingRest[field] = normalized;
      }
    }

    if (incomingRest.weekdayOpenTime) {
      incomingRest.openTime = incomingRest.weekdayOpenTime;
    } else if (incomingRest.openTime) {
      incomingRest.weekdayOpenTime = incomingRest.openTime;
    }

    if (incomingRest.weekdayCloseTime) {
      incomingRest.closeTime = incomingRest.weekdayCloseTime;
    } else if (incomingRest.closeTime) {
      incomingRest.weekdayCloseTime = incomingRest.closeTime;
    }
  }

  const next = {
    restaurant: incomingRest ? { ...current.restaurant, ...incomingRest } : current.restaurant,
    payment: b.payment ? { ...current.payment, ...b.payment } : current.payment,
    orderConfig: b.orderConfig ? { ...current.orderConfig, ...b.orderConfig } : current.orderConfig,
    website: b.website ? { ...current.website, ...b.website } : current.website,
  };

  const upsert = db.prepare(
    'INSERT INTO business_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  const tx = db.transaction(() => {
    upsert.run('restaurant', JSON.stringify(next.restaurant));
    upsert.run('payment', JSON.stringify(next.payment));
    upsert.run('orderConfig', JSON.stringify(next.orderConfig));
    upsert.run('website', JSON.stringify(next.website));
  });
  tx();

  res.json({ settings: next });
});

// Secure Image Upload Endpoint (PNG, JPEG, WebP up to 5MB with magic-byte verification)
app.post('/api/admin/upload', requireAdmin, (req, res) => {
  const dataUrl = String(req.body?.dataUrl || '');
  const rawName = String(req.body?.filename || 'image');

  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: 'Format file tidak didukung. Gunakan PNG, JPG, atau WebP.' });
    return;
  }

  const mime = match[1];
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, 'base64');

  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    res.status(400).json({ error: 'Ukuran gambar maksimal 5 MB.' });
    return;
  }

  // Verify magic bytes
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  let ext = '';
  if ((mime === 'image/png') && isPng) ext = 'png';
  else if ((mime === 'image/jpeg' || mime === 'image/jpg') && isJpeg) ext = 'jpg';
  else if ((mime === 'image/webp') && isWebp) ext = 'webp';
  else {
    res.status(400).json({ error: 'Konten file gambar tidak valid atau rusak.' });
    return;
  }

  const safeSlug = rawName
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 32) || 'upload';
  const filename = `${safeSlug}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const targetPath = path.resolve(UPLOAD_DIR, filename);

  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(400).json({ error: 'Path file tidak valid.' });
    return;
  }

  fs.writeFileSync(targetPath, buffer);
  res.json({ url: `/uploads/${filename}` });
});

// ============================================================
// VITE MIDDLEWARE / STATIC SERVING
// ============================================================

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nirwana River Cafe & Resto server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
