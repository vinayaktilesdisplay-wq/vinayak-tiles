import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  getAllProductsSorted, getProductById, createProduct, updateProduct,
  deleteProduct, reorderProducts, getSetting, setSetting, persist
} from '../database/db.js';
import {
  authenticateToken, generateToken, verifyPassword, updatePassword
} from '../middleware/auth.js';

const router = express.Router();

// Configure multer for image uploads
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'images');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path.basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .substring(0, 50);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${base}-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (jpg, jpeg, png, webp, gif) are allowed'));
    }
  }
});

// POST /api/admin/login
router.post('/login', (req, res) => {
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ error: 'Password required' });
  }

  if (!verifyPassword(password)) {
    return res.status(401).json({ error: 'Invalid password' });
  }

  const token = generateToken({ admin: true, iat: Math.floor(Date.now() / 1000) });
  res.json({ token, expiresIn: '24h' });
});

// GET /api/admin/products - All products (admin view)
router.get('/products', authenticateToken, (req, res) => {
  const products = getAllProductsSorted();
  res.json(products);
});

// POST /api/admin/products - Create product
router.post('/products', authenticateToken, upload.single('image'), async (req, res) => {
  const { category, name, display_category, sort_order } = req.body;

  if (!category || !name || !display_category) {
    return res.status(400).json({ error: 'category, name, and display_category are required' });
  }

  // Image path: either uploaded or provided via URL/path
  let image_path = req.body.image_path || '';
  if (req.file) {
    image_path = `images/${req.file.filename}`;
  }

  if (!image_path) {
    return res.status(400).json({ error: 'Image is required (upload or provide path)' });
  }

  const order = sort_order ? parseInt(sort_order) : 9999;

  const product = createProduct({
    category,
    image_path,
    name,
    display_category: req.body.display_category,
    sort_order: order
  });

  await persist();
  res.status(201).json(product);
});

// PUT /api/admin/products/:id - Update product
router.put('/products/:id', authenticateToken, upload.single('image'), async (req, res) => {
  const { id } = req.params;
  const { category, name, display_category, image_path, sort_order } = req.body;

  const existing = getProductById(parseInt(id));
  if (!existing) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const newCategory = category || existing.category;
  const newName = name || existing.name;
  const newDisplayCat = display_category || existing.display_category;
  const newSort = sort_order !== undefined ? parseInt(sort_order) : existing.sort_order;

  // Image: uploaded takes priority, then provided path, then keep existing
  let newImage = existing.image_path;
  if (req.file) {
    newImage = `images/${req.file.filename}`;
    // Delete old file if it's local and different
    if (existing.image_path && existing.image_path.startsWith('images/') && existing.image_path !== newImage) {
      const oldPath = path.join(process.cwd(), 'public', existing.image_path);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
  } else if (image_path && image_path !== existing.image_path) {
    newImage = image_path;
  }

  const product = updateProduct(parseInt(id), {
    category: newCategory,
    image_path: newImage,
    name: newName,
    display_category: newDisplayCat,
    sort_order: newSort
  });

  await persist();
  res.json(product);
});

// DELETE /api/admin/products/:id - Delete product
router.delete('/products/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  const existing = getProductById(parseInt(id));
  if (!existing) {
    return res.status(404).json({ error: 'Product not found' });
  }

  // Delete local image if present
  if (existing.image_path && existing.image_path.startsWith('images/')) {
    const imgPath = path.join(process.cwd(), 'public', existing.image_path);
    if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
  }

  const success = deleteProduct(parseInt(id));
  if (!success) {
    return res.status(404).json({ error: 'Product not found' });
  }

  await persist();
  res.json({ success: true, message: 'Product deleted' });
});

// PUT /api/admin/products/reorder - Bulk update sort_order
router.put('/products/reorder', authenticateToken, async (req, res) => {
  const { order } = req.body; // Array of product IDs in new order

  if (!Array.isArray(order)) {
    return res.status(400).json({ error: 'order must be an array of product IDs' });
  }

  const ids = order.map(id => parseInt(id));
  reorderProducts(ids);
  await persist();
  res.json({ success: true, message: 'Products reordered' });
});

// GET /api/admin/stats - Hero stats
router.get('/stats', authenticateToken, (req, res) => {
  const variants = getSetting('hero_stat_variants');
  const families = getSetting('hero_stat_families');

  res.json({
    variants: variants ? variants : '0',
    families: families ? families : '6'
  });
});

// PUT /api/admin/stats - Update hero stats
router.put('/stats', authenticateToken, async (req, res) => {
  const { variants, families } = req.body;

  if (variants !== undefined) {
    setSetting('hero_stat_variants', variants.toString());
  }
  if (families !== undefined) {
    setSetting('hero_stat_families', families.toString());
  }

  await persist();
  res.json({ success: true });
});

// PUT /api/admin/password - Change admin password
router.put('/password', authenticateToken, async (req, res) => {
  const { current_password, new_password } = req.body;

  if (!current_password || !new_password) {
    return res.status(400).json({ error: 'Both current and new password required' });
  }

  if (!verifyPassword(current_password)) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }

  if (new_password.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }

  updatePassword(new_password);
  await persist();
  res.json({ success: true, message: 'Password updated successfully' });
});

// Error handler for multer
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
});

export default router;