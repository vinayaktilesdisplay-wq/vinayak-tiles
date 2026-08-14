import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db, createProduct, setSetting, persist } from '../database/db.js';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HTML_FILE = path.join(__dirname, '..', 'index (1).html');

function parseProductsFromHtml() {
  const html = fs.readFileSync(HTML_FILE, 'utf8');

  // Match all product-card divs with their data attributes
  const cardRegex = /<div class="product-card reveal" data-category="([^"]+)" data-img="([^"]+)" data-name="([^"]+)" data-cat="([^"]+)">/g;

  const products = [];
  let match;
  let sortOrder = 0;

  while ((match = cardRegex.exec(html)) !== null) {
    const [, category, image_path, name, display_category] = match;
    products.push({
      category,
      image_path,
      name,
      display_category,
      sort_order: sortOrder++
    });
  }

  return products;
}

async function seed() {
  console.log('Reading products from HTML...');
  const products = parseProductsFromHtml();
  console.log(`Found ${products.length} products`);

  // Clear existing products
  db.data.products = [];

  // Insert products
  for (const product of products) {
    createProduct(product);
  }
  console.log('Products seeded successfully');

  // Seed hero stats if not present
  if (!getSettingSafe('hero_stat_variants')) {
    setSetting('hero_stat_variants', products.length.toString());
  }
  if (!getSettingSafe('hero_stat_families')) {
    setSetting('hero_stat_families', '6');
  }

  // Set default admin password hash if not set
  if (!getSettingSafe('admin_password_hash')) {
    const hash = bcrypt.hashSync('vinayak2024', 10);
    setSetting('admin_password_hash', hash);
    console.log('Default admin password set to: vinayak2024');
  }

  // Set default JWT secret if not set
  if (!getSettingSafe('jwt_secret')) {
    const secret = crypto.randomBytes(32).toString('hex');
    setSetting('jwt_secret', secret);
    console.log('JWT secret generated');
  }

  await persist();

  console.log('\nSeeding complete!');
  console.log('Default admin password: vinayak2024');
  console.log('(Change it after first login via admin panel)');
}

function getSettingSafe(key) {
  return db.data.settings[key];
}

seed().catch(err => {
  console.error('Seeding failed:', err);
  process.exit(1);
});