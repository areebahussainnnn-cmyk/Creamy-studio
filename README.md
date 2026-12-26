# Creamy Studio — Netlify & Supabase Deployment Guide

*A Little Scoop of Happiness!*

Production-ready ice cream e-commerce storefront and business management dashboard built with **React + Vite + TypeScript + Tailwind CSS + React Router**, **Netlify Functions**, and **Supabase (PostgreSQL, Auth, Storage)**.

## Project Structure

- `src/` — React storefront and protected admin dashboard
- `netlify/functions/` — Serverless backend endpoints (`create-order`, `track-order`, `update-order-status`, `admin-reports`, `admin-inventory`, `admin-settings`)
- `supabase/migrations/001_initial_schema.sql` — Database tables, enums, triggers, RLS policies, and `product-images` storage bucket
- `supabase/migrations/002_seed_catalog.sql` — Categories (Scoops, Tubs, Cones), 5 signature flavors with base prices, variants, and default settings
- `netlify.toml` & `public/_redirects` — Netlify build configuration, functions bundler, security headers, and SPA routing fallback
- `.env.example` — Environment variable template (no secrets)

## 1. Set Up Supabase

1. Create a new Supabase project.
2. Open **SQL Editor** and run `supabase/migrations/001_initial_schema.sql`.
3. Next, run `supabase/migrations/002_seed_catalog.sql`.
4. Copy your credentials from **Project Settings → API**:
   - Project URL → `VITE_SUPABASE_URL`
   - Publishable / anon key → `VITE_SUPABASE_PUBLISHABLE_KEY`
   - Service role secret key → `SUPABASE_SERVICE_ROLE_KEY` (server-side only!)

### Granting Administrator Access

All new signups receive `role = 'customer'` by default. Never grant admin privileges through client code. Promote an administrator directly in Supabase SQL Editor:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE id = (SELECT id FROM auth.users WHERE email = 'admin@yourdomain.com');
```

## 2. Configure Environment Variables

Copy `.env.example` to `.env` for local development (`netlify dev`), and add the same keys inside **Netlify → Site configuration → Environment variables**:

| Variable | Visibility | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | Public (Frontend & Functions) | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public (Frontend) | Supabase anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret (Functions ONLY)** | Trusted server-side key for order validation, reports, and inventory |
| `ALLOWED_ORIGINS` | Optional (Functions) | Comma-separated allowed CORS origins |

**Never** prefix `SUPABASE_SERVICE_ROLE_KEY` with `VITE_`.

## 3. Deploy to Netlify

1. Push this repository to GitHub.
2. Import the repository in Netlify.
3. Netlify reads `netlify.toml` automatically:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
4. Add the environment variables above and trigger a deploy.
5. Verify SPA routing by directly refreshing `/shop`, `/cart`, `/checkout`, `/login`, `/admin`, `/admin/products`, `/admin/orders`, `/admin/inventory`, and `/admin/reports`.

## 4. Business Rules Enforced (Frontend + Server)

- **Discount:** 10% off when subtotal is **strictly greater than** Rs. 5,000.
  - Rs. 5,000 subtotal → Rs. 0 discount
  - Rs. 5,500 subtotal → Rs. 550 discount
- **Delivery Minimum:** Rs. 250 minimum subtotal for delivery orders; pickup orders have **no minimum**.
- **Delivery Fee:** Default Rs. 0 until configured in `/admin/settings`.
- **Payments:** Cash on Delivery and Cash on Pickup, stored separately from `order_status`.
- **Security:** Client-submitted prices, discounts, and role claims are never trusted.
