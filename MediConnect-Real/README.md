# MediConnect v3 (100% Real — Zero Demo / Zero Mock Data)

Centralized Hospital & Patient Health Record Management System powered by **HTML5, CSS3, Vanilla JS, Supabase (PostgreSQL + Auth + Storage), Gemini API, PDF.js, Tesseract.js, Web Speech API, Geolocation API, and Browser Notifications**.

## Run Real Version on Your Personal Local PC (5 Minutes)

### Step 1: Install Prerequisites
- Install **Node.js (LTS)** and **VS Code**.
- Install Vercel CLI globally so your PC can run both the frontend and `/api/explain.js`:
  ```bash
  npm install -g vercel
  ```

### Step 2: Setup Free Supabase Database & Storage
1. Create a free project at **https://supabase.com**.
2. Open **SQL Editor**, paste the entire `supabase-schema.sql` file, and click **RUN**.
3. Go to **Project Settings -> API** and copy your **Project URL** and **anon public key**.
4. Open `js/supabase-client.js` and paste them into `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
5. *(Recommended for quick local testing)* In Supabase **Authentication -> Providers -> Email**, you can toggle off "Confirm email" so new registrations log in immediately without waiting for emails.

### Step 3: Create Your Real Super Admin Account
1. In Supabase **Authentication -> Users**, click **Add user -> Create new user**.
2. Enter your Admin email & password.
3. Click the created user -> **Edit User Metadata** (or run in SQL Editor):
   ```sql
   update auth.users
   set raw_user_meta_data = '{"role": "admin", "full_name": "Super Admin"}'::jsonb
   where email = 'your-admin-email@example.com';
   ```

### Step 4: Setup Free Gemini API Key (Local PC)
1. Get a free API key from **https://aistudio.google.com**.
2. Copy `.env.example` to `.env.local` in the root folder and paste your key:
   ```env
   GEMINI_API_KEY=AIza...your_key_here
   ```

### Step 5: Launch Locally
Open VS Code Terminal inside `MediConnect-Real/` and run:
```bash
vercel dev
```
Open **http://localhost:3000** in Chrome or Edge.

### Deploy Live for Free
Push this folder to **GitHub**, import it on **Vercel**, and add `GEMINI_API_KEY` in Vercel Project Settings -> Environment Variables.
