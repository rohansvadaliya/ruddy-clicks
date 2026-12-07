# Ruddy Clicks – Setup Guide

## 1. Supabase Setup

1. Go to [supabase.com](https://supabase.com) and create a free project
2. In the SQL Editor, run the contents of `supabase-schema.sql`
3. Go to **Storage** > **New bucket** → name it `ruddy-assets`, set to **Public**
4. Go to **Settings > API** and copy:
   - Project URL
   - `anon` public key
   - `service_role` secret key

## 2. Environment Variables

Copy `.env.local.example` to `.env.local`:
```
cp .env.local.example .env.local
```

Fill in your Supabase values:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
JWT_SECRET=any-random-string-at-least-32-chars
```

## 3. Set Initial Admin Credentials

After running the SQL schema, your default admin login is:
- **Name:** Admin
- **Mobile:** 0000000000

Change these immediately in **Admin → Settings → Admin Credentials**.

## 4. Run Locally

```bash
npm run dev
```
Open http://localhost:3000

## 5. Deploy to Vercel

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → Import your GitHub repo
3. Add Environment Variables (same as .env.local)
4. Deploy — Vercel handles the rest

## 6. First-Time Admin Setup

1. Login at `/login` with Admin / 0000000000
2. Go to **Settings** → update business name, mobile, email, address
3. Upload a logo/QR image for the payment page
4. Go to **Clients** → add your first client
5. Go to **Daily Work** → start logging projects
