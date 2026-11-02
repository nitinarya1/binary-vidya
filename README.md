# Binary Vidya - Technical Learning Platform

A full-stack, enterprise-grade educational platform built with Next.js 14, Node.js + Express, and MongoDB Atlas.

> 📖 **Complete System Architecture & Directory Map**: For an exhaustive breakdown of all 50+ API routes, pages, CRM workflows, database models, and components, see [WEBSITE_STRUCTURE.md](WEBSITE_STRUCTURE.md).

---

## 🚀 Features

- **Dual-Identifier Authentication**: Log in seamlessly via **Email** or **Mobile Number**.
- **Google Instant OAuth**: Direct Google Sign-In with active system profile discovery.
- **Transactional Password Recovery**: 6-digit OTP delivery directly to verified inboxes via Nodemailer with anti-spam optimization.
- **Modern Light Design System**: Clean, responsive light mode in the brand orange of the Binary Vidya logo, with warm neutral greys.
- **Full-Stack Architecture**:
  - `frontend/`: Next.js 14 (App Router), TypeScript, Vanilla CSS Modules.
  - `backend/`: Express.js, TypeScript, Mongoose (MongoDB Atlas), Bcrypt, JWT, Socket.IO, Cloudinary uploads.

---

## ☁️ Production Infrastructure

| Layer | Service | Notes |
|---|---|---|
| DNS, SSL & CDN | **Cloudflare** (`binaryvidya.com`) | Proxies all traffic to the Oracle VPS and caches static assets |
| Frontend (Next.js) | **Oracle Cloud VPS** | `next start` on port 3000 under PM2 as `binary-frontend` |
| Backend API (Express) | **Oracle Cloud VPS** | Port 5000 under PM2 as `binary-backend` |
| Deploys | **GitHub Actions** | Auto on push to `main`, plus one-click buttons (see below) |
| Database | **MongoDB Atlas** | Shared by the frontend API routes and the backend |
| Media uploads | **Cloudinary** | Admin image/video uploads via `backend/src/routes/upload.routes.ts` |

---

## 📁 Repository Structure

```
├── .github/workflows/
│   ├── deploy.yml            # Full deploy (backend + frontend): auto on push to main, or one click
│   └── deploy-frontend.yml   # One-click frontend-only deploy
├── backend/                  # Node.js + Express API server
│   ├── src/
│   │   ├── assets/          # Email logo attachment (binary-vidya-logo.png)
│   │   ├── config/          # MongoDB, Nodemailer, Cloudinary & env config
│   │   ├── controllers/     # Auth, courses, CRM, payments, certificates, live
│   │   ├── middleware/      # JWT protection, CRM roles, rate limiting
│   │   ├── models/          # Mongoose models
│   │   ├── routes/          # Express API route declarations
│   │   └── socket/          # Socket.IO live-class server
│   ├── package.json
│   └── tsconfig.json
├── frontend/                 # Next.js 14 Web Application
│   ├── public/images/       # Brand logo, icon sizes & wordmark
│   ├── src/
│   │   ├── app/             # App Router pages + serverless API routes
│   │   ├── components/      # Navbar, Footer, modals, CRM components
│   │   ├── context/         # AuthContext & CrmContext
│   │   └── lib/             # API client, DB connection, mailer helpers
│   ├── vercel.json          # Legacy: redirects old Vercel URLs to binaryvidya.com
│   └── package.json
└── README.md
```

---

## 🎨 Brand & Theme

- **Logo files** live in `frontend/public/images/` (`binary-vidya-icon*.png`, `binary-vidya-logo.png`, `binary-vidya-wordmark.png`). The favicon and app icons are `frontend/public/favicon.ico`, `frontend/src/app/icon.png` and `apple-icon.png`. Emails use `backend/src/assets/binary-vidya-logo.png`.
- **Theme tokens** are in `frontend/src/app/globals.css`: `--brand-primary` (`#ea580c`), `--brand-primary-hover` (`#c2410c`), `--brand-primary-light` (`#fff7ed`) and `--accent-amber` (`#d97706`). Text uses warm stone greys (`#1c1917` / `#78716c`).
- **Changing a logo image?** Logo URLs carry a cache-buster (currently `?v=4`). Bump it everywhere when you replace a logo file, otherwise browsers and Cloudflare keep serving the old image for up to a week.

---

## 🛠️ Local Development Setup

### 1. Backend Setup
```bash
cd backend
npm install
# Create backend/.env (see WEBSITE_STRUCTURE.md §12 for the variables)
npm run dev
```
Backend API will start at `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
npm install
# Create .env.local from .env.example (see WEBSITE_STRUCTURE.md §12)
npm run dev
```
Open `http://localhost:3000` in your browser. Without `MONGO_URI` the pages load but course lists stay empty.

---

## 🌐 Making Changes Live

Everything deploys to the Oracle VPS from the `main` branch.

### Automatic (on every push)
```bash
git push origin main
```
This runs **Deploy to Oracle Cloud VPS** (`.github/workflows/deploy.yml`). It resets the server to `origin/main`, runs `npm ci && npm run build` for the backend and frontend, restarts both PM2 processes, and health-checks ports 5000 and 3000. The run fails (red ✗) if any step fails.

### One click (no push needed)
GitHub → **Actions** → pick a workflow → **Run workflow** → **Run workflow**:
- **Deploy Frontend (one-click)**: rebuilds and restarts only the website (`binary-frontend`).
- **Deploy to Oracle Cloud VPS**: redeploys backend and frontend together.

Only one deploy runs at a time; a second click waits for the first to finish.

### After a deploy
1. Check the run is green and its log ends with "live on commit …" showing the commit you expect.
2. If images, logos or static files changed: Cloudflare → `binaryvidya.com` → **Caching → Configuration → Purge Everything**.
3. Open https://binaryvidya.com and hard refresh (Cmd/Ctrl + Shift + R).

### Manual deploy over SSH (fallback)
```bash
cd /home/ubuntu/binary-vidya && git fetch origin main && git reset --hard origin/main
cd frontend && npm ci && npm run build && pm2 restart binary-frontend && pm2 save
cd ../backend && npm ci && npm run build && pm2 restart binary-backend && pm2 save
```
`git reset --hard` only discards changes to tracked files; untracked `.env` / `.env.local` files are kept.

### Environment variables
- **Frontend**: `/home/ubuntu/binary-vidya/frontend/.env.local` on the server. `NEXT_PUBLIC_*` values are baked in at build time, so redeploy the frontend after changing them.
- **Backend**: `/home/ubuntu/binary-vidya/backend/.env`, then `pm2 restart binary-backend --update-env`.
- **MongoDB Atlas / Cloudinary**: nothing to deploy for code changes.
