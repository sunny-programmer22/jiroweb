# Jiroweb.com Deployment & Supabase Setup Guide

## 1. Supabase Backend Setup

1. Create a new Supabase Project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in Supabase.
3. Run the complete migration found in `supabase/migrations/20261224000000_init.sql`.
4. Enable **Google Provider** in Auth Settings if Google Sign-In is desired.
5. Retrieve your `API URL` and `anon key` from `Project Settings -> API`.

## 2. Environment Setup

Create `.env.local` based on `.env.example`:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-project-url.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## 3. GitHub Repository Publishing (No Watermarks)

Push the repository cleanly to GitHub:

```bash
git remote add origin https://github.com/your-username/jiroweb.git
git branch -M main
git push -u origin main
```

## 4. Vercel Deployment

1. Import the `jiroweb` repository into Vercel.
2. Set Environment Variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
3. Deploy!
