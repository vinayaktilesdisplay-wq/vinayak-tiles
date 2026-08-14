import { JSONFilePreset } from 'lowdb/node';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Use Railway volume path in production, local path in development
const isProduction = process.env.NODE_ENV === 'production';
const DB_DIR = isProduction ? '/app/database' : __dirname;
const DB_PATH = path.join(DB_DIR, 'db.json');

const defaultData = {
  products: [],
  settings: {}
};

export const db = await JSONFilePreset(DB_PATH, defaultData);

export function getProducts() {
  return db.data.products;
}

export function getProductById(id) {
  return db.data.products.find(p => p.id === id);
}

export function createProduct(product) {
  const newId = db.data.products.length > 0
    ? Math.max(...db.data.products.map(p => p.id)) + 1
    : 1;
  const newProduct = {
    ...product,
    id: newId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  db.data.products.push(newProduct);
  return newProduct;
}

export function updateProduct(id, updates) {
  const index = db.data.products.findIndex(p => p.id === id);
  if (index === -1) return null;

  db.data.products[index] = {
    ...db.data.products[index],
    ...updates,
    updated_at: new Date().toISOString()
  };
  return db.data.products[index];
}

export function deleteProduct(id) {
  const index = db.data.products.findIndex(p => p.id === id);
  if (index === -1) return false;

  db.data.products.splice(index, 1);
  return true;
}

export function reorderProducts(order) {
  const productMap = new Map(db.data.products.map(p => [p.id, p]));
  const newProducts = order
    .map((id, index) => {
      const product = productMap.get(id);
      if (!product) return null;
      return { ...product, sort_order: index };
    })
    .filter(Boolean);
  db.data.products = newProducts;
}

export function getAllProductsSorted() {
  return [...db.data.products].sort((a, b) => a.sort_order - b.sort_order);
}

export function getProductsByCategory(category) {
  return db.data.products
    .filter(p => p.category === category)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export function getSetting(key) {
  return db.data.settings[key];
}

export function setSetting(key, value) {
  db.data.settings[key] = value;
}

export function getAllSettings() {
  return db.data.settings;
}

export async function persist() {
  await db.write();
}