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
| Frontend (Next.js) | **AWS Amplify** (`ap-south-1`, Mumbai) | Builds from the `main` branch with `frontend/` as the app root |
| DNS, SSL & CDN | **Cloudflare** (`binaryvidya.com`) | Routes the domain to Amplify and caches static assets |
| Backend API (Express) | **Oracle Cloud VPS** | Runs under PM2 as `binary-backend`; auto-deployed by GitHub Actions |
| Database | **MongoDB Atlas** | Shared by the frontend API routes and the backend |
| Media uploads | **Cloudinary** | Admin image/video uploads via `backend/src/routes/upload.routes.ts` |

---

## 📁 Repository Structure

```
├── .github/workflows/
│   └── deploy.yml            # Auto-deploy to the Oracle VPS on every push to main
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
- **Changing a logo image?** Logo URLs carry a cache-buster (currently `?v=3`). Bump it everywhere when you replace a logo file, otherwise browsers and Cloudflare keep serving the old image for up to a week.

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

Everything deploys from the `main` branch. Commit, then push:

```bash
git push origin main
```

1. **Frontend → AWS Amplify.** The push starts a new build automatically. Watch it in the [Amplify console (ap-south-1)](https://ap-south-1.console.aws.amazon.com/amplify/apps?region=ap-south-1) → the app → `main` branch. If it didn't start, click **Redeploy this version**.
2. **Backend → Oracle VPS.** The push runs `.github/workflows/deploy.yml` (GitHub → **Actions** → *Deploy to Oracle Cloud VPS*). It pulls `main`, runs `npm install && npm run build`, and restarts PM2. To deploy by hand over SSH:
   ```bash
   cd /home/ubuntu/binary-vidya && git pull origin main && cd backend && npm install && npm run build && pm2 restart binary-backend && pm2 save
   ```
3. **Cloudflare.** After a change to images, logos or other static files, open the `binaryvidya.com` zone → **Caching → Configuration → Purge Everything** (or purge the specific URLs).
4. **MongoDB Atlas / Cloudinary.** Nothing to deploy for code changes. Only touch them for data or credential changes.

### Environment variables
- **Amplify** (frontend): set under **App settings → Environment variables**. See WEBSITE_STRUCTURE.md §12 for the list. Server-side variables (e.g. `MONGO_URI`, `JWT_SECRET`) must reach the Next.js runtime; if API routes report `MONGO_URI is not configured`, write them to `.env.production` in the Amplify build step before `npm run build`.
- **Oracle** (backend): `/home/ubuntu/binary-vidya/backend/.env`, then `pm2 restart binary-backend`.
