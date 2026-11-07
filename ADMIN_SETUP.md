# Administrator Setup & Security Guide

> **Project:** Coding with Shankking94  
> **Security Model:** Zero-Trust Client Role Assignment. Administrator privileges are granted exclusively via trusted server-side SQL operations.

---

## 1. Security Architecture & RLS Protections

1. **Client Role Isolation:**
   - Public registrations through `/register` always assign `role = 'student'`.
   - The PostgreSQL trigger `public.handle_new_user()` hardcodes `'student'` when creating profiles. Any `role` field supplied in frontend `raw_user_meta_data` is explicitly ignored.
2. **Anti-Role-Escalation Database Trigger:**
   - The PostgreSQL trigger `public.prevent_role_escalation()` intercepts all `UPDATE` statements on `public.profiles`.
   - If a non-admin user attempts to alter the `role` column, PostgreSQL throws an exception and rolls back the transaction.
3. **Row-Level Security (RLS):**
   - Students can only view and update their own permitted profile fields (`full_name`, `avatar_url`, `theme_preferences`).
   - Admins can query all profiles and update any profile through verified `public.is_admin()` checks.

---

## 2. Step-by-Step Initial Administrator Setup

Follow these steps to designate the website owner account as the platform administrator:

### Step 1: Register an Account
Navigate to `http://localhost:5173/register` and register with your preferred administrator email address (e.g. `owner@example.com`).

### Step 2: Access Supabase SQL Editor
1. Open your free project dashboard at [supabase.com](https://supabase.com).
2. Click on the **SQL Editor** tab in the left sidebar.

### Step 3: Run Migration (if not already applied)
Execute the SQL script located at:
`supabase/migrations/20261107000001_create_profiles_and_auth_triggers.sql`

### Step 4: Promote User to Administrator
Execute the following query replacing with your registered email:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'owner@example.com';
```

### Step 5: Verify the Admin Promotion
Confirm that the role was updated successfully:

```sql
SELECT id, email, role, created_at
FROM public.profiles
WHERE role = 'admin';
```

### Step 6: Log In and Access Admin Routes
1. Go to `http://localhost:5173/login`.
2. Sign in with your administrator credentials.
3. Observe the **Admin** badge in the navigation bar.
4. Access `http://localhost:5173/admin` to open the Administrator Control Suite.

---

## 3. Verification & Access Control Tests

| User Type | Route: `/profile` | Route: `/dashboard` | Route: `/admin` |
|---|---|---|---|
| **Guest (Unauthenticated)** | Redirects to `/login` | Redirects to `/login` | Redirects to `/login` |
| **Registered Student** | Allowed (Own details) | Allowed | Denied (Redirects to `/unauthorized`) |
| **Administrator** | Allowed (Admin badge) | Allowed | Allowed (Full Admin Suite) |
