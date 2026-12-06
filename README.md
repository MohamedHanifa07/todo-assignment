# Taskflow — Full-Stack Todo App (Next.js + FastAPI + Supabase)

A production-ready full-stack Todo web application designed to deploy seamlessly on Vercel:

- **Frontend:** Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, `next-themes` (dark/light mode), `@supabase/supabase-js`
- **Backend:** Python FastAPI serverless API (`/api/index.py`) validating Supabase JWTs via `supabase.auth.get_user(token)`
- **Database & Auth:** Supabase Postgres (`todos` table with Row Level Security) + Supabase Email/Password Auth

## Setup

### 1. Configure Supabase Database

Run the SQL in [`supabase/schema.sql`](./supabase/schema.sql) inside your Supabase project's **SQL Editor** to create the `todos` table and Row Level Security policies.

### 2. Configure Environment Variables

Update `.env.local` (and add the same variables in Vercel Project Settings -> Environment Variables):

```env
NEXT_PUBLIC_SUPABASE_URL=https://bmdktdvxtuwavmalhrbu.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
SUPABASE_URL=https://bmdktdvxtuwavmalhrbu.supabase.co
SUPABASE_KEY=your_supabase_publishable_or_anon_key
```

### 3. Install Dependencies

```bash
# Frontend
npm install

# Backend (recommended inside a Python virtual environment)
python -m pip install -r requirements.txt
```

### 4. Run Locally

Start the FastAPI backend on port `8000`:

```bash
npm run api:dev
```

In a second terminal, start the Next.js dev server on port `3000`:

```bash
npm run dev
```

Next.js automatically proxies `/api/:path*` to `http://127.0.0.1:8000/api/:path*` during local development.

## Deploying to Vercel

Push the repository to GitHub/GitLab/Bitbucket and import it into Vercel:

1. Add the four environment variables from `.env.example` to your Vercel project.
2. Deploy — `vercel.json` automatically routes `/api/(.*)` to `/api/index.py` as a Python Serverless Function while Next.js serves the frontend.
