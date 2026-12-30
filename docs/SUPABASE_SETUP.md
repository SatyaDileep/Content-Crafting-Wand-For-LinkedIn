# Supabase Setup — Google Sign-In + Cloud Draft Sync

My LinkedIn Wand is **local-first**: with no Supabase env vars it runs entirely in the browser (localStorage drafts, no account). Add Supabase and the same app gains Google sign-in and per-user cloud draft sync — your local drafts migrate into your account on first sign-in, then stay synced. This takes ~10 minutes.

## 1. Create the Supabase project

1. [supabase.com](https://supabase.com) → **New project** (free tier is enough).
2. Wait for provisioning, then open the project dashboard.

## 2. Create the drafts table (RLS included)

1. Dashboard → **SQL Editor** → **New query**.
2. Paste the contents of [`supabase/schema.sql`](../supabase/schema.sql) → **Run**.
   - Creates `public.drafts` (id, user_id, title, content, status, scheduled_at, posted_at, reminded_at, timestamps), an index, Row Level Security, an "own drafts" policy (users can only read/write their own rows), and grants for the `authenticated` role.
   - Safe to re-run.

## 3. Create a Google OAuth client

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → **Create credentials → OAuth client ID** (project of your choice).
2. Application type: **Web application**.
3. **Authorized JavaScript origins:** `http://localhost:5173` and your production origin (e.g. `https://your-app.vercel.app`).
4. **Authorized redirect URI:** `https://<PROJECT_REF>.supabase.co/auth/v1/callback` (your project ref is in the Supabase dashboard URL / Project Settings → General).
5. Copy the **Client ID** and **Client secret**.

## 4. Enable Google in Supabase Auth

1. Dashboard → **Authentication → Providers → Google** → enable.
2. Paste the Client ID + Client secret from step 3 → **Save**.

## 5. Configure redirect URLs

Dashboard → **Authentication → URL Configuration**:

- **Site URL:** your production URL (e.g. `https://your-app.vercel.app`). For local-only testing, `http://localhost:5173` is fine too.
- **Redirect URLs:** add both origins:
  - `http://localhost:5173`
  - `https://your-app.vercel.app` (your production origin)

(The app signs in with `redirectTo = <current origin>`, so both must be allow-listed.)

## 6. Add env vars

Copy the **Project URL** and **anon (publishable) key** from Dashboard → **Project Settings → API**, then:

```env
# .env (local) — and in your host's dashboard (Vercel/Netlify → Environment Variables)
VITE_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-publishable-key>
```

> ⚠️ Never expose the **service_role** key in any `VITE_` variable — everything prefixed `VITE_` is shipped to the browser. The anon key is safe to expose because Row Level Security restricts every row to its owner.

## 7. Verify

1. `npm run dev` → open `http://localhost:5173`.
2. Header now shows **G Sign in** → click → Google account chooser → back signed in (avatar in header).
3. Click **Save** draft → open the Drafts panel (sync line shows your email) → check **Table Editor → drafts** in Supabase: your row is there.
4. Sign out and back in on another browser/incognito → drafts are pulled down and merged (newer wins).

## How sync works

- **Signed out / no env:** drafts live in localStorage only (`cc_drafts`). Nothing changes from the original app.
- **First sign-in:** cloud drafts are pulled and merged with local ones by id (newer `updatedAt` wins); the merged set is pushed up — existing local drafts migrate into the account.
- **After that:** every draft change is debounced (600 ms) and upserted; deletions remove the cloud row. Cap is 50 drafts, matching local storage.
- **Privacy:** AI keys are *never* synced — provider keys/models stay in localStorage per browser. Only drafts (title/content/status/dates) go to Supabase, and RLS guarantees a user can only ever read their own rows.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Sign-in button missing | Both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` must be set, then restart `npm run dev` (Vite reads env at startup). |
| Google error `redirect_uri_mismatch` | Step 3.4 redirect URI must be exactly `https://<PROJECT_REF>.supabase.co/auth/v1/callback`. |
| Loop back to app signed-out | Add your origin under Authentication → URL Configuration → Redirect URLs (step 5). |
| Drafts save locally but never appears in table | You must be signed in (header avatar). Signed-out drafts are local-only by design. |
| `permission denied` / 403 from API | Re-run `supabase/schema.sql` (grants + policy), and confirm you're using the **anon** key, not service_role. |
