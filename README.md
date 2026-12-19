# Ashini Ashini — Personal Website

Full-stack personal friendship website built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, **PostgreSQL + Prisma ORM**, **Auth.js (NextAuth v5)**, and **Cloudinary**.

## Quick Start

1. Copy `.env.example` to `.env` and fill in your values.
2. Run:
   ```bash
   npm install
   npx prisma generate && npm run db:push && npm run db:seed
   npm run dev
   ```
3. Open `http://localhost:3000` (Public site) and `http://localhost:3000/admin/login` (Admin panel).

For complete beginner-friendly setup instructions (free Neon Postgres, Cloudinary, optional Resend emails, Vercel deployment, Facebook photo upload steps, testing checklist, and troubleshooting), see **[SETUP_AND_DEPLOY_GUIDE.md](./SETUP_AND_DEPLOY_GUIDE.md)**.
