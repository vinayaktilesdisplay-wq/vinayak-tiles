# Vinayak Tiles Display — MS Tile Display Stands

Premium mild steel tile display stands manufacturer website with admin panel.

## Features
- **Product Catalog**: 27+ display stands across 5 categories
- **Admin Panel**: Manage products, reorder, upload images
- **WhatsApp Enquiry**: Direct enquiry from product cards
- **Responsive Design**: Mobile-first, dark theme
- **API**: RESTful endpoints for products and settings

## Tech Stack
- **Backend**: Node.js + Express (ES Modules)
- **Database**: lowdb (JSON file-based, persistent via Railway volume)
- **Auth**: JWT + bcrypt
- **Frontend**: Vanilla HTML/CSS/JS (single-page, no build step)
- **Deployment**: Railway (recommended), Render, Fly.io, or any Node.js host

---

## Quick Start (Local Development)

```bash
# Install dependencies
npm install

# Seed database with 27 products + default admin
npm run seed

# Start development server
npm run dev
# Server runs at http://localhost:3000
# Admin panel at http://localhost:3000/admin
```

**Default Admin Password**: `vinayak2024` (change on first login)

---

## Deploy to Railway (Recommended - Free Tier)

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
# Create repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/vinayak-tiles.git
git push -u origin main
```

### 2. Create Railway Project
1. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**
2. Select your repository
3. Railway auto-detects Node.js via `railway.toml`

### 3. Add Persistent Volume (Required for Database)
1. In Railway dashboard → **Settings** → **Volumes** → **Add Volume**
2. Name: `database` | Mount Path: `/app/database` | Size: 1 GB
3. This persists `database/db.json` across deployments

### 4. Set Environment Variables
In Railway → **Variables** tab:
```
NODE_ENV=production
PORT=3000
```

### 5. Deploy
- Automatic on push to main (via GitHub Actions)
- Or manual: `railway up` (after installing Railway CLI)

### 6. Custom Domain (Optional)
- Railway → **Settings** → **Domains** → **Add Custom Domain**
- Add CNAME record pointing to `your-app.railway.app`

---

## Deploy to Render (Alternative)

1. Push to GitHub
2. Render → **New Web Service** → Connect GitHub
3. Build Command: `npm install`
4. Start Command: `npm start`
5. **Add Disk**: Settings → Disks → Add Disk
   - Name: `database` | Mount Path: `/app/database` | Size: 1 GB
6. Environment Variables: `NODE_ENV=production`

---

## Project Structure
```
├── server.js              # Express app entry point
├── railway.toml           # Railway deployment config
├── package.json           # Dependencies & scripts
├── routes/
│   ├── products.js        # Public product API
│   └── admin.js           # Admin API (auth required)
├── middleware/
│   └── auth.js            # JWT authentication
├── database/
│   ├── db.js              # lowdb setup (uses /app/database in production)
│   └── db.json            # Data file (gitignored, persisted via volume)
├── scripts/
│   └── seed.js            # Parse products from HTML & seed DB
├── public/
│   ├── index.html         # Main site (fetches products from API)
│   ├── admin.html         # Admin panel (login, CRUD products)
│   └── images/            # Product images (gitignored, upload via admin)
├── .github/workflows/
│   └── deploy.yml         # Auto-deploy on push
��── .gitignore
```

---

## API Endpoints

### Public
- `GET /api/products` — All products (optional `?category=` filter)
- `GET /api/products/stats` — Hero stats (variants, families)
- `GET /api/products/:id` — Single product

### Admin (Require `Authorization: Bearer <token>`)
- `POST /api/admin/login` — Login, returns JWT
- `GET /api/admin/products` — All products (admin view)
- `POST /api/admin/products` — Create product (multipart: image + fields)
- `PUT /api/admin/products/:id` — Update product
- `DELETE /api/admin/products/:id` — Delete product
- `PUT /api/admin/products/reorder` — Bulk reorder `{ order: [id1, id2, ...] }`
- `GET /api/admin/stats` — Hero stats
- `PUT /api/admin/stats` — Update hero stats `{ variants, families }`
- `PUT /api/admin/password` — Change admin password

---

## Admin Panel Usage
1. Visit `/admin`
2. Login with password (default: `vinayak2024`)
3. **Products**: Add, edit, delete, drag-drop reorder
4. **Hero Stats**: Update "Stand Variants" and "Product Families" counters
5. **Settings**: Change admin password

---

## Updating Products
**Option A: Admin Panel** (Recommended)
- Login at `/admin` → Add/Edit products with image upload

**Option B: Re-seed from HTML**
```bash
# Edit index (1).html with new product cards, then:
npm run seed
```

**Option C: Direct API**
```bash
curl -X POST https://your-app.railway.app/api/admin/products \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "category=booklet" \
  -F "name=New Stand" \
  -F "display_category=Booklet Stand" \
  -F "image=@new-stand.jpg"
```

---

## Environment Variables
| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | 3000 | Server port |
| `NODE_ENV` | No | development | `production` enables Railway volume path |

---

## License
MIT — Built for Vinayak Tiles Display, Pipli, Gujarat