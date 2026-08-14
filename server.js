import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';

import productsRouter from './routes/products.js';
import adminRouter from './routes/admin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public/ (images, css, html, js)
const PUBLIC_DIR = path.join(__dirname, 'public');
app.use(express.static(PUBLIC_DIR));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/products', productsRouter);
app.use('/api/admin', adminRouter);

// Serve index.html for root (using public/index.html)
app.get('/', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// Serve admin.html
app.get('/admin', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
});

// 404 for API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════╗
║  Vinayak Tiles Display — Server Running           ║
╠══════════════════════════════════════════════════╣
║                                                    ║
║  Main site:  http://localhost:${PORT}                  ║
║  Admin:     http://localhost:${PORT}/admin           ║
║                                                    ║
╚══════════════════════════════════════════════════╝
  `);
});

export default app;