# Ashini Ashini — Personal Website (Beginner Setup & Deployment Guide)

Welcome! This is your complete, production-ready personal website built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **PostgreSQL + Prisma ORM**, **Auth.js (NextAuth v5)**, and **Cloudinary** image storage.

Everything is **100% free** to run on the starter tiers of Vercel + Neon Postgres + Cloudinary + Resend (optional).

> **Note:** Your original `Ashini+Personal (1).tar.gz` archive was kept untouched in this folder as a design reference only. None of its placeholder/stock images were copied into this app.

---

## 1. Project Folder Structure

```text
website/
├── prisma/
│   ├── schema.prisma          # Database tables (User, Profile, SiteSettings, Folder, Photo, Conversation, Message, tokens, RateLimit)
│   └── seed.ts                # Seeds your profile, 6 empty default folders, rules & single ADMIN account
├── src/
│   ├── app/
│   │   ├── globals.css        # Pink / rose / white / soft purple theme variables & button/card styles
│   │   ├── layout.tsx         # Root layout with Fraunces & DM Sans fonts, Auth & Toast providers
│   │   ├── page.tsx           # Public Home / Profile / About / Topics / Rules / Contact page
│   │   ├── not-found.tsx      # Friendly 404 page
│   │   ├── error.tsx          # Friendly error page
│   │   ├── photos/
│   │   │   ├── page.tsx       # Photo folders grid
│   │   │   └── [id]/page.tsx  # Folder gallery (enforces locked folder privacy on the server!)
│   │   ├── chat/page.tsx      # Private 1-to-1 chat page (login required)
│   │   ├── login/page.tsx     # Visitor login
│   │   ├── register/page.tsx  # Visitor registration (server checks registrationEnabled)
│   │   ├── forgot-password/   # Request password reset link
│   │   ├── reset-password/    # Reset password using token
│   │   ├── verify-email/      # Email verification page
│   │   ├── admin/
│   │   │   ├── login/page.tsx # Dedicated Admin login page
│   │   │   └── (panel)/       # Server-protected Admin area (redirects non-admin to /admin/login)
│   │   │       ├── layout.tsx # Sidebar shell + PostgreSQL admin verification
│   │   │       ├── page.tsx   # Dashboard stats + quick actions
│   │   │       ├── messages/  # Private Inbox (reply, delete msg/chat, block visitor)
│   │   │       ├── profile/   # Profile / Bio Editor + main photo upload
│   │   │       ├── folders/   # Folders Manager (add/edit/lock/reorder/delete+move photos)
│   │   │       ├── photos/    # Photos Manager (multi-upload, caption, move, reorder, cover, main photo, delete)
│   │   │       ├── visitors/  # Visitors Manager (approve locked access, block/unblock, delete)
│   │   │       └── settings/  # Chat ON/OFF, registration ON/OFF, locked access mode, rules, change password
│   │   └── api/
│   │       ├── auth/          # NextAuth, register, forgot-password, reset-password, verify-email
│   │       ├── public/        # profile, folders, folders/[id] (never leaks locked URLs!)
│   │       ├── chat/          # Private visitor chat (strictly scoped to logged-in visitor)
│   │       └── admin/         # Server-guarded + CSRF-checked admin APIs
│   ├── components/            # Navbar, FooterD, Toast, PhotoGalleryClient, ChatClient, LoginForm, RegisterForm, AdminShell
│   │   └── admin/             # Admin client components
│   ├── lib/                   # prisma, constants, data, validation (Zod), security, cloudinary, email, auth-guards
│   ├── types/next-auth.d.ts   # TypeScript session role augmentation
│   ├── auth.config.ts         # Edge-safe Auth.js config
│   ├── auth.ts                # Full Auth.js config (bcrypt + PostgreSQL + rate limit)
│   └── middleware.ts          # Redirects unauthenticated /admin requests to /admin/login
├── .env.example               # Template for all secret environment variables
├── .gitignore
├── next.config.ts             # Security headers + Cloudinary image domain
├── package.json
├── postcss.config.mjs
├── tailwind.config.ts
└── tsconfig.json
```

---

## 2. Step-by-Step: Free Accounts & API Keys (`.env` / `.env.local`)

First, copy `.env.example` to `.env`:
- On **Windows PowerShell**: `copy .env.example .env`
- On **Mac / Linux**: `cp .env.example .env`

> **Why `.env` instead of only `.env.local`?** Prisma CLI (`db:push`, `db:migrate`, `db:seed`) automatically reads `.env`. Next.js also reads `.env` automatically. Never commit `.env` or `.env.local` to GitHub (both are already in `.gitignore`).

### A. Free PostgreSQL Database — Neon (Recommended for beginners)
1. Go to [https://neon.tech](https://neon.tech) and click **Sign Up** (use your Google/GitHub account).
2. Click **Create a project**. Give it a name like `ashini-website`, choose the closest region (e.g. **Singapore**), and click **Create Project**.
3. On the project Dashboard, click **Connection Details**.
4. Copy the **Connection string** (starts with `postgresql://...` and ends with `?sslmode=require`).
5. Paste it in `.env` as:
   ```env
   DATABASE_URL="postgresql://YOUR_COPIED_STRING_HERE"
   ```
*(Alternative: Supabase → Project Settings → Database → Connection String → URI.)*

### B. Authentication Secret (`AUTH_SECRET`)
1. Open [https://generate-secret.vercel.app/32](https://generate-secret.vercel.app/32) (or run `openssl rand -base64 32` in your terminal).
2. Copy the random text.
3. Paste it in `.env`:
   ```env
   AUTH_SECRET="paste-your-random-secret-here"
   ```

### C. Single Admin Account (Ashini)
In `.env`, set:
```env
ADMIN_EMAIL="princessheemavari@gmail.com"
ADMIN_NAME="Ashini Ashini"
ADMIN_PASSWORD="ChooseAStrongPassword123!"
```
> **Important:** Make sure `ADMIN_PASSWORD` is at least **10 characters**. Nobody else can ever register with `princessheemavari@gmail.com` or become `ADMIN`.

### D. Free Image Storage — Cloudinary
1. Go to [https://cloudinary.com](https://cloudinary.com) and click **Sign Up for Free**.
2. Open your **Dashboard** (Home).
3. Copy these 3 values:
   - **Cloud name**
   - **API Key**
   - **API Secret** (click the eye/copy icon)
4. Paste them into `.env`:
   ```env
   CLOUDINARY_CLOUD_NAME="your-cloud-name"
   CLOUDINARY_API_KEY="your-api-key"
   CLOUDINARY_API_SECRET="your-api-secret"
   CLOUDINARY_FOLDER="ashini-personal"
   ```

### E. Optional Free Emails — Resend (for Verification & Forgot Password)
- If you leave `RESEND_API_KEY=""` empty, everything still works locally — verification & reset links are printed safely in your terminal window.
- When ready for real emails:
  1. Sign up free at [https://resend.com](https://resend.com).
  2. Click **API Keys** → **Create API Key**.
  3. Copy the key (`re_...`) and paste it into `.env`:
     ```env
     RESEND_API_KEY="re_your_key_here"
     EMAIL_FROM="Ashini Website <onboarding@resend.dev>"
     ```
  *(Note: On Resend's free sandbox domain `onboarding@resend.dev`, you can test by sending to your own Resend account email; to email all visitors, add a custom domain in Resend.)*

---

## 3. Step-by-Step: Run Locally on Your Computer

1. **Install Node.js (LTS version 20 or 22)** from [https://nodejs.org](https://nodejs.org) if you don't have it yet.
   - Check in terminal: `node -v` and `npm -v`.
2. **Open this project folder in Terminal / VS Code**.
3. **Install all packages:**
   ```bash
   npm install
   ```
4. **Create `.env`** and fill in all values from Step 2 above.
5. **Generate Prisma client and create database tables:**
   ```bash
   npx prisma generate
   npm run db:push
   ```
   *(Or for tracked migrations: `npm run db:migrate -- --name init`)*
6. **Seed your profile, 6 empty default folders, rules, and single ADMIN account:**
   ```bash
   npm run db:seed
   ```
   You should see:
   - `Created 6 default empty photo folders.`
   - `Created single ADMIN user: princessheemavari@gmail.com`
7. **Run typecheck & production build (optional check):**
   ```bash
   npm run typecheck
   npm run build
   ```
8. **Start the development server:**
   ```bash
   npm run dev
   ```
9. Open your browser:
   - **Public Website:** `http://localhost:3000`
   - **Photo Folders:** `http://localhost:3000/photos`
   - **Visitor Chat:** `http://localhost:3000/chat`
   - **Admin Login:** `http://localhost:3000/admin/login` (use `princessheemavari@gmail.com` + your `ADMIN_PASSWORD`)

---

## 4. Step-by-Step: Deploy Live on Vercel (Free)

1. **Create a GitHub account** (if you don't have one) at [https://github.com](https://github.com).
2. **Create a new PRIVATE repository** named `ashini-personal-website`.
3. **Push your code to GitHub** (`.env` is automatically ignored so your secrets stay safe):
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Ashini personal website"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/ashini-personal-website.git
   git push -u origin main
   ```
4. Go to [https://vercel.com](https://vercel.com) → **Sign Up / Log In with GitHub**.
5. Click **Add New…** → **Project** → select `ashini-personal-website` → click **Import**.
6. Before clicking Deploy, open **Environment Variables** and add EVERY variable from your `.env` file:
   - `DATABASE_URL`
   - `AUTH_SECRET`
   - `ADMIN_EMAIL` (`princessheemavari@gmail.com`)
   - `ADMIN_NAME` (`Ashini Ashini`)
   - `ADMIN_PASSWORD` (your strong password — only needed for seeding; safe to remove after seeding!)
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `CLOUDINARY_FOLDER` (`ashini-personal`)
   - `RESEND_API_KEY` (optional)
   - `EMAIL_FROM` (optional)
7. Click **Deploy** and wait ~1–2 minutes.
8. Once deployed, copy your live URL (e.g. `https://ashini-personal-website.vercel.app`).
9. Go to **Vercel Project → Settings → Environment Variables**, and add/update:
   - `NEXT_PUBLIC_APP_URL` = `https://ashini-personal-website.vercel.app`
   - `AUTH_URL` = `https://ashini-personal-website.vercel.app`
10. Click **Deployments → Redeploy** so the updated URL variables take effect.
11. If you used the same Neon database from local testing, your tables and Admin account are **already created and ready** on Vercel!

---

## 5. How to Upload Your Real Facebook Photos

1. Open your Facebook profile: [https://www.facebook.com/61596980470138](https://www.facebook.com/61596980470138).
2. Click any photo you want on your website.
3. Click the **three dots (`...`)** → **Download** (or right-click → **Save image as...** on computer / long-press → **Save photo** on phone).
4. Log in to your Admin Panel: `https://YOUR-SITE/admin/login`.
5. Click **Photos** in the sidebar.
6. Choose the folder (e.g. **My Favourites**, **Modelling**, **Traditional**, **Daily Life**, **Travel**, or **Special Moments**).
7. Tap the dashed upload box and select **one or many photos** at once from your phone or computer.
8. Edit captions, click **Cover** to make a photo the folder cover, or click **Main Photo** to show it in your Home page hero section!

---

## 6. Complete Testing Checklist

- [ ] **Visitor Register:** Open `/register`, create a test account (different email from `princessheemavari@gmail.com`). Confirm you cannot register using `princessheemavari@gmail.com`.
- [ ] **Visitor Chat Privacy:** Send a message from Visitor A on `/chat`. Register Visitor B in another browser/incognito window. Confirm Visitor B CANNOT see Visitor A's messages or name.
- [ ] **Admin Route Protection:** While logged out (or logged in as Visitor A), open `/admin`. Confirm you are immediately redirected to `/admin/login`.
- [ ] **Admin Login:** Log in at `/admin/login` with `princessheemavari@gmail.com` and your `ADMIN_PASSWORD`.
- [ ] **Admin Reply:** Open **Messages** → select Visitor A → reply as Ashini. Check Visitor A's `/chat` — reply appears automatically with read/unread status.
- [ ] **Add / Edit Folder:** Open **Folders** → create a new folder → edit its name/description → reorder up/down.
- [ ] **Upload Photo:** Open **Photos** → upload 1–2 JPG/PNG/WEBP photos → add captions → click **Main Photo** → confirm it appears on `/`.
- [ ] **Delete Photo:** Delete a test photo in **Photos** → confirm it disappears from `/photos` AND from your Cloudinary Media Library.
- [ ] **Delete Folder:** Delete a test folder containing a photo → verify popup asks whether to **move photos** OR **delete photos inside**.
- [ ] **Edit Bio:** Open **Profile / Bio** → edit tagline or add an Instagram handle → click **Save Profile** → verify `/` updates immediately and Instagram appears in Contact.
- [ ] **Locked Folder:** In **Settings**, test both `Only Admin` and `Admin + Approved Logged-in Visitors`. Put a photo in **Special Moments** (Locked). Confirm visitors cannot see the image URL (even in DevTools) until approved in **Visitors Manager**.
- [ ] **Blocked Visitor:** In **Visitors**, click **Block** on Visitor A → confirm Visitor A cannot send messages or access chat.
- [ ] **Chat ON/OFF:** In **Settings**, turn **Private Chat** OFF → confirm `/chat` shows "Chat is closed right now".
- [ ] **No WhatsApp / No Adult Content:** Confirm no WhatsApp link, rates, booking menu, or stock photos appear anywhere.

---

## 7. Common Errors & Easy Fixes

| Error | Easy Fix |
|---|---|
| `Environment variable not found: DATABASE_URL` | Make sure you copied `.env.example` to `.env` (not just `.env.local`) and pasted your Neon connection string. |
| `ADMIN_PASSWORD is missing or shorter than 10 characters` | Update `ADMIN_PASSWORD` in `.env` to at least 10 characters and run `npm run db:seed` again. |
| `Cloudinary is not configured yet` | Check `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` in `.env` / Vercel Env Vars, then restart server. |
| `Only JPG, PNG, and WEBP image files are allowed` | Some phone photos are `.HEIC` (iPhone). Convert to JPG/PNG/WEBP or take a screenshot before uploading. |
| `Image is too large` | Max size is **5 MB** per image (and ~**4 MB** on Vercel Hobby/free plan due to serverless request limits). Compress large camera files before uploading. |
| `Invalid admin email or password` | Confirm you ran `npm run db:seed` and are using `princessheemavari@gmail.com` with the exact `ADMIN_PASSWORD`. |
| Forgot your Admin password locally | Run `npm run db:studio` or delete the admin row and re-run `npm run db:seed` with your new password in `.env`. On production, use `/forgot-password` if Resend is configured. |
| `PrismaClientInitializationError` on Vercel | Ensure `DATABASE_URL` is added to Vercel Environment Variables (including `?sslmode=require`) and click **Redeploy**. |
