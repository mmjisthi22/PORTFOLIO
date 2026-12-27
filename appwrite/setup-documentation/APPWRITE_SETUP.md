# Appwrite Backend Setup Guide

This guide walks through configuring **Appwrite Cloud** (or self-hosted Appwrite) for the MJ Portfolio application with least-privilege permissions.

---

## Step 1: Create Appwrite Project & Web Platform
1. Sign in to [cloud.appwrite.io](https://cloud.appwrite.io) and create a new project (e.g. `MJ Portfolio`).
2. Copy your **Project ID** and **API Endpoint** (e.g. `https://cloud.appwrite.io/v1`) from **Settings**.
3. Under **Overview → Integrations → Platforms → Add Platform → Web App**, add:
   - `localhost` (for local development)
   - Your production domain (e.g. `yourdomain.com` or `*.netlify.app`)

---

## Step 2: Create a Temporary Setup API Key
1. Go to **Overview → Integrations → API Keys → Create API Key**.
2. Name: `Portfolio Provisioning Script` (set an expiration date, e.g. 24 hours).
3. Scopes required for provisioning & seeding:
   - **Databases**: `databases.read`, `databases.write`, `collections.read`, `collections.write`, `attributes.read`, `attributes.write`, `indexes.read`, `indexes.write`, `documents.read`, `documents.write`
   - **Storage**: `buckets.read`, `buckets.write`, `files.read`, `files.write`
   - **Auth**: `teams.read`, `teams.write`
4. Copy the generated secret key into `.env` as `APPWRITE_API_KEY=...` (NEVER prefix with `VITE_`).

---

## Step 3: Run Automated Provisioning & Seeding
```bash
npm run appwrite:setup
npm run appwrite:seed
```

### What `appwrite:setup` Creates Automatically
1. **Admin Team**: `admins` (`Portfolio Administrators`)
2. **Database**: `portfolio_db`
3. **15 Collections with Attributes, Unique/Query Indexes, and Least-Privilege Permissions**:
   - Public-read (`Role.any()` read; admin-only create/update/delete):
     - `profile`, `hero_content`, `about_content`, `skill_categories`, `skills`, `projects`, `experience`, `education`, `certifications`, `blog_categories`, `blog_posts`, `social_links`, `site_settings`, `seo_metadata`
   - Strictly Private (admin-only read/create/update/delete; NO public read):
     - `contact_messages`
4. **6 Storage Buckets** (with extension allowlists, file size caps, gzip compression, encryption, and antivirus scanning):
   - `profile_images` (5 MB — jpg, jpeg, png, webp, avif)
   - `project_thumbnails` (5 MB — jpg, jpeg, png, webp, avif)
   - `project_screenshots` (8 MB — jpg, jpeg, png, webp, avif)
   - `certification_images` (5 MB — jpg, jpeg, png, webp, avif, pdf)
   - `blog_images` (5 MB — jpg, jpeg, png, webp, avif)
   - `resume_files` (10 MB — pdf only)

---

## Step 4: Provision the Administrator Account
1. Navigate to **Auth → Users → Create User**.
2. Enter your administrator email, name, and strong password.
3. Click the newly created user → **Labels** → add label **`admin`**.
4. Navigate to **Auth → Teams → Portfolio Administrators (`admins`) → Members → Create Membership** and add your admin user.
5. Delete or revoke the temporary `Portfolio Provisioning Script` API key once setup is done.

---

## Step 5: Deploy the `contact_handler` Appwrite Function
See [`appwrite/functions/contact-handler/README.md`](../functions/contact-handler/README.md) for deployment and email notification setup.

