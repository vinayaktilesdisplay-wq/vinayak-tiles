import express from 'express';
import { getAllProductsSorted, getProductsByCategory, getProductById, getSetting, persist } from '../database/db.js';

const router = express.Router();

// GET /api/products - All products with optional category filter
router.get('/', (req, res) => {
  const { category } = req.query;

  let products;
  if (category && category !== 'all') {
    products = getProductsByCategory(category);
  } else {
    products = getAllProductsSorted();
  }

  // Return only public fields
  const publicProducts = products.map(p => ({
    id: p.id,
    category: p.category,
    image_path: p.image_path,
    name: p.name,
    display_category: p.display_category,
    sort_order: p.sort_order
  }));

  res.json(publicProducts);
});

// GET /api/products/stats - Hero stats (must come before /:id)
router.get('/stats', (req, res) => {
  const products = getAllProductsSorted();
  const variantsSetting = getSetting('hero_stat_variants');
  const familiesSetting = getSetting('hero_stat_families');

  res.json({
    variants: variantsSetting ? parseInt(variantsSetting) : products.length,
    families: familiesSetting ? parseInt(familiesSetting) : 6,
    material: 'MS Powder Coated Steel'
  });
});

// GET /api/products/:id - Single product
router.get('/:id', (req, res) => {
  const product = getProductById(parseInt(req.params.id));
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(product);
});

export default router;