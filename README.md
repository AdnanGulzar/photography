# Qais Photography — Website

Wedding & ceremony photography website for **Qais Photography, Bhalwal** with an admin panel at `/admin`.

- **Website:** plain HTML/CSS/JS (no framework), hosted on **Vercel**
- **Admin panel, data, photos & videos:** **Supabase** (free tier is enough)
- Works even before Supabase is set up: it shows the built-in sample content.

```
public/
  index.html          ← the website
  admin.html          ← admin panel (/admin)
  assets/
    site.css, site.js ← website styles & animations
    admin.css, admin.js
    defaults.js       ← sample content shown until real content is added
    db.js             ← Supabase connection
  config.js           ← generated at build time from env vars (not committed)
supabase/schema.sql   ← database, security rules & storage bucket
scripts/build-config.mjs
vercel.json
```

---

## 1. Set up Supabase (≈5 minutes)

1. Create a free account at <https://supabase.com> → **New project** (pick a region close to Pakistan, e.g. Singapore or Mumbai).
2. Open **SQL Editor → New query**, paste everything from [`supabase/schema.sql`](supabase/schema.sql) and press **Run**.
3. Create the admin login: **Authentication → Users → Add user → Create new user**
   enter the email + password Qais will use, tick **Auto Confirm User**.
4. Make that user an admin — back in **SQL Editor**, run (with the real email):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'qais@example.com';
   ```
5. **Lock down sign-ups (important):** **Authentication → Sign In / Providers → Email** → turn **off** “Allow new users to sign up”.
   Only accounts you create by hand (step 3) can then exist — and only those listed in `admins` can edit anything.
6. **Password reset link:** **Authentication → URL Configuration** → set **Site URL** to your Vercel URL and add
   `https://your-site.vercel.app/admin` to **Redirect URLs** (do this after step 3 of the Vercel section).
7. Go to **Project Settings → API** and copy:
   - **Project URL** → `SUPABASE_URL`
   - **anon public** key → `SUPABASE_ANON_KEY`

   (The anon key is meant to be public. All data is protected by the Row Level Security rules in `schema.sql`. **Never** use the `service_role` key here.)

## 2. Push to GitHub

```bash
cd qais-photography
git add .
git commit -m "Initial website"
git branch -M main
git remote add origin https://github.com/<your-username>/qais-photography.git
git push -u origin main
```

## 3. Deploy on Vercel

1. <https://vercel.com/new> → **Import** the GitHub repository.
2. Framework preset: **Other** (the settings in `vercel.json` are picked up automatically).
3. **Environment Variables** → add `SUPABASE_URL` and `SUPABASE_ANON_KEY` from step 1.7.
4. **Deploy.** Every `git push` to `main` redeploys automatically.

Optional: **Settings → Domains** to connect a domain like `qaisphotography.pk`.

## 4. Using the admin panel

Go to `https://your-site.vercel.app/admin` and sign in. (There is no link to it on the public site — bookmark it.)

**Security built in:**
- Email + password login (Supabase Auth); only users in the `admins` table get in — everyone else is signed out immediately.
- Every write is checked on the server by Row Level Security, so even someone with the public key can't change anything.
- Booking enquiries can be submitted by anyone but read only by admins.
- Automatic sign-out after 30 minutes of inactivity; short lock-out after 5 wrong passwords.
- “Forgot password?” sends a reset link by email.
- `/admin` is hidden from search engines (`noindex` + `robots.txt`).

| Tab | What you can do |
|---|---|
| **Enquiries** | See booking-form submissions, reply on WhatsApp in one click, mark as handled |
| **Studio Info** | Name, phone, email, address, social links, all page text, counters, services |
| **Main Photos** | Hero slideshow (1–6 photos), About photos, service photos, booking background |
| **Gallery** | Drag-and-drop photos, set title / place / category, reorder, delete |
| **Films** | Upload MP4 videos (≤ 50 MB), cover photos, reorder |
| **Packages** | Prices, what's included, "Most Loved" highlight, add/remove |
| **Reviews** | Add real client reviews (sample reviews disappear automatically) |

Photos are resized in the browser before upload (max 2400 px) so the site stays fast.
To add another admin, create the user in Supabase and run the `insert into public.admins …` line again.

## Local development

```bash
cp .env.example .env     # then fill in your Supabase values
npm run dev              # http://localhost:3000  (admin: http://localhost:3000/admin.html)
```

Without a `.env`, the site still runs with sample content.

## Before going live — checklist

- [ ] Real phone / WhatsApp, email and address (Admin → Studio Info)
- [ ] Real numbers for weddings / years / places (currently samples)
- [ ] Real package prices
- [ ] Real photos in the hero, about, services and gallery
- [ ] At least one real review (sample reviews are labelled as samples until then)
- [ ] Social media links
