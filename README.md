# MJ — Full-Stack Personal Developer Portfolio

A production-grade, database-driven personal developer portfolio and separate Administrator Dashboard built with **React (JSX)**, **Vite**, **Tailwind CSS**, **GSAP (ScrollTrigger + SplitText)**, and **Appwrite** (Authentication, Databases, Storage, and Functions).

---

## Key Features

### Public Portfolio Website (`/`)
- **Orange + Dark Editorial Identity**: Deep charcoal obsidian (`#09090b`) canvas with vertical fluted vibrant orange (`#ff5c00`) light curtain backdrop, framed editorial containers, interlocking circular skill orbit nodes, and tabular slide counters.
- **Dynamic Content from Appwrite**: Profile, Hero, About, Skills & Categories, Projects Showcase, Experience Timeline, Education, Certifications & Achievements, optional Blog, Social Links, Section Visibility toggles, and SEO Metadata.
- **Projects Showcase (`/projects`, `/projects/:slug`)**: Interactive featured studio carousel (`01 / 04`), category tabs, technology filter, Individual/Group filter, keyword search, lightbox screenshot gallery, and individual SEO-friendly case study URLs.
- **GSAP Motion System**: Coordinated timelines, `SplitText` character reveals, `ScrollTrigger` section & timeline rail animations, magnetic hover accents, desktop custom cursor, route transitions with `ScrollTrigger.refresh()`, low-power degradation, and full `prefers-reduced-motion` support.
- **Secure Contact Form (`/contact`)**: React Hook Form + Zod validation, spam honeypot + timing guard, client & server-side rate limiting, Appwrite private database storage, and optional server-side email notifications via Appwrite Function.
- **Technical SEO & Static Prerendering**: `react-helmet-async` runtime metadata + post-build static HTML prerenderer (`scripts/prerender.mjs`) + dynamic `sitemap.xml` & `robots.txt` generator (`scripts/generate-sitemap.mjs`) + JSON-LD structured data (`Person`, `WebSite`, `SoftwareApplication`, `Article`, `BreadcrumbList`).

### Separate Administrator Dashboard (`/admin/*`)
- Strictly isolated layout & lazy-loaded code-split bundle (never shipped in the initial public load).
- **No public signup/registration**: Admin accounts are provisioned solely through Appwrite Console and authorized via Appwrite labels (`admin`) / team membership (`admins`) + server-side collection & bucket permissions.
- Full CRUD with validation, loading/empty states, confirmation dialogs, and Appwrite Storage file management across:
  - `/admin/dashboard` — Live counts, recent contact messages, recent updates, quick actions
  - `/admin/profile` — Personal details, availability badge, profile photo, downloadable CV PDF
  - `/admin/hero` — Split giant typography, headlines, CTAs, portrait cutout
  - `/admin/about` — Narrative, background, objectives, strengths, engineering interests
  - `/admin/skills` — Skill categories & skills with real brand SVG icons
  - `/admin/projects` — Visual project card manager with search, status/category/tech filters, and sorting
  - `/admin/projects/new` & `/admin/projects/:id/edit` — Dedicated full-page project editor with TipTap rich-text editor, drag-and-drop media gallery, Skills tech picker, and per-project Theme Configuration (6 color tokens, 8 presets, auto-detect from thumbnail, live preview)
  - `/admin/experience` — Professional experience timeline
  - `/admin/education` — Degrees, coursework, academic notes
  - `/admin/certifications` — Certifications, courses, awards, certificate upload & verification links
  - `/admin/blog` — Technical articles & blog categories (toggleable on/off)
  - `/admin/messages` — Private contact inbox with read/replied/archived status & internal notes
  - `/admin/social-links` — Social networking profiles
  - `/admin/settings` — Section visibility switches + global & per-page SEO configuration

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19 (JSX), Vite 8, Tailwind CSS 4, React Router DOM 7, Lucide React |
| **Animations** | GSAP 3, GSAP ScrollTrigger, GSAP SplitText |
| **Rich Text & Forms** | TipTap 3 (`@tiptap/react`), React Hook Form, Zod 4, `@hookform/resolvers`, Sonner |
| **Backend / BaaS** | Appwrite (Auth, Databases, Storage, Functions) |
| **Security & SEO** | DOMPurify, React Helmet Async, Static Route Prerenderer, Sitemap Generator |
| **Testing & Tooling** | Vitest, React Testing Library, ESLint 9, Sharp (asset optimization) |

---

## Project Architecture

```text
MJ-PORTFOLIO/
├── assets/                          # Original source assets (HERO.png)
├── appwrite/
│   ├── functions/
│   │   └── contact-handler/         # Server-side validated, rate-limited contact + email Function
│   ├── schemas/
│   │   ├── collections.js           # Authoritative schema for all 15 Appwrite collections
│   │   └── buckets.js               # Authoritative schema for all 6 Appwrite storage buckets
│   ├── scripts/
│   │   ├── setup.mjs                # Repeatable Appwrite database/collections/buckets provisioner
│   │   └── seed.mjs                 # Optional editable sample content seeder (+ HERO.png upload)
│   └── setup-documentation/
│       └── APPWRITE_SETUP.md        # Detailed step-by-step Appwrite Cloud / self-hosted guide
├── public/
│   ├── favicon/                     # SVG & generated PNG favicons / PWA icons
│   ├── images/                      # Generated 1200x630 Open Graph cover
│   ├── _headers                     # Netlify security headers
│   ├── _redirects                   # Netlify SPA fallback routing
│   ├── manifest.webmanifest
│   ├── robots.txt
│   └── sitemap.xml
├── scripts/
│   ├── optimize-assets.mjs          # Compresses assets/HERO.png to WebP/PNG + OG image + favicons
│   ├── generate-sitemap.mjs         # Generates sitemap.xml & robots.txt (reads live Appwrite slugs)
│   └── prerender.mjs                # Generates crawler-ready static route HTML with SEO & JSON-LD
├── src/
│   ├── app/                         # App root, providers, lazy-loaded router
│   ├── assets/                      # Optimized images & custom SVG technology logos
│   ├── components/
│   │   ├── admin/                   # Reusable admin UI controls & Appwrite Storage uploader
│   │   ├── animations/              # GSAP config, ScrollReveal, CustomCursor, PageTransition, MagneticWrap
│   │   ├── common/                  # SeoHead, Breadcrumbs, ErrorBoundary, SocialIcon
│   │   ├── layout/                  # PublicLayout, AdminLayout, Footer
│   │   ├── navigation/              # Sticky responsive Navbar + GSAP mobile drawer
│   │   └── sections/                # Hero, About, Skills, FeaturedProjects, Experience, Education/Certs, Blog, Contact
│   ├── constants/                   # Centralized asset map & clearly labeled sample seed data
│   ├── contexts/                    # AuthContext & PortfolioContext
│   ├── features/authentication/     # AdminRouteGuard
│   ├── hooks/                       # Reduced motion & device capability helpers
│   ├── pages/
│   │   ├── public/                  # Home, About, Projects, ProjectDetail, Blog, BlogDetail, Contact, 404
│   │   └── admin/                   # Login + all 13 Admin CRUD management modules
│   ├── services/
│   │   ├── appwrite/                # config, client, authService, storageService, portfolioService
│   │   ├── email/                   # contactService (invokes server-side Appwrite Function)
│   │   └── seo/                     # Metadata resolver & JSON-LD builders
│   ├── styles/                      # Tailwind CSS 4 + Orange-Dark design tokens & utilities
│   ├── test/                        # Vitest security, validation, and functional test suite
│   └── utils/                       # Zod schemas, sanitization, formatters
├── .env.example                     # Safe placeholder environment variables template
├── netlify.toml                     # Netlify build, security headers & SPA rewrites
└── package.json
```

---

## Installation & Local Setup

### Prerequisites
- **Node.js** v20+ (`node -v`)
- **npm** v10+ (`npm -v`)
- An **Appwrite Cloud** account ([cloud.appwrite.io](https://cloud.appwrite.io)) or self-hosted Appwrite instance

### 1. Clone & Install Dependencies
```bash
git clone <your-repository-url>
cd MJ-PORTFOLIO
npm install
```

### 2. Optimize Source Assets (if modifying `assets/HERO.png`)
```bash
npm run optimize:assets
```
This compresses `assets/HERO.png` into responsive WebP/PNG outputs in `src/assets/images/`, generates `public/images/og-cover.png`, and builds PNG favicons.

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Populate your Appwrite Project ID, Endpoint, and canonical `VITE_SITE_URL`. Never prefix secret API keys with `VITE_` and never commit `.env` to Git.

> **Preview Mode Note:** If you start the dev server before filling in `.env`, the public site runs in read-only **Sample Preview Mode** with editable placeholder content (`Luman AI`, `HireHive`, `ZORE`, `Authentication System`) and a dismissible notice banner. Administrator sign-in (`/admin/*`) remains strictly locked until Appwrite is configured.

### 4. Provision Appwrite Collections, Indexes, Buckets & Permissions
Follow [`appwrite/setup-documentation/APPWRITE_SETUP.md`](appwrite/setup-documentation/APPWRITE_SETUP.md) or run the automated provisioning scripts after setting a temporary server `APPWRITE_API_KEY` in `.env`:

```bash
# Creates database, all 15 collections, attributes, indexes, least-privilege permissions, and 6 storage buckets
npm run appwrite:setup

# Optional: Uploads assets/HERO.png and seeds initial editable sample content
npm run appwrite:seed
```
> **Security Best Practice:** After running setup/seeding, delete or revoke the broad setup `APPWRITE_API_KEY` from your local `.env`.

### 5. Provision Your Administrator Account
1. Open **Appwrite Console → Auth → Users → Create User** with your private admin email and a strong password.
2. Open that user's profile and add the label **`admin`** (matching `VITE_APPWRITE_ADMIN_LABEL`).
3. Also add that user to the **`admins`** team (`APPWRITE_ADMIN_TEAM_ID`).
4. Add your local (`localhost`) and production domains under **Appwrite Console → Overview → Integrations → Platforms (Web App)**.

### 6. Configure Contact Email Delivery (Resend + Appwrite Cloud Function)
The contact form submits exclusively through the server-side Appwrite Cloud Function (`contact_handler` in `appwrite/functions/contact-handler/`). No email API keys are ever stored in frontend React files or `VITE_*` variables.

1. Set the following **server-side** environment variables in your local `.env` (gitignored) **or** directly in **Appwrite Console → Functions → `contact_handler` → Settings → Environment Variables**:
   - `RESEND_API_KEY` *(mark as Secret in Appwrite Console)* — your Resend API key (`re_...`)
   - `CONTACT_EMAIL` — your receiving email address (e.g. `jisthi.sshmm@hotmail.com`)
   - `EMAIL_FROM` *(optional)* — verified sender address. Defaults to `Portfolio Contact <onboarding@resend.dev>`.
2. Deploy the function and sync secrets securely:
   ```bash
   npm run appwrite:deploy-fn
   ```
3. Verify live Resend delivery end-to-end (tests `/health`, sends a test email with `Reply-To`, and cleans up the test database row):
   ```bash
   npm run email:test
   ```

> **Resend Sender & Domain Verification Note:**
> - With Resend's default testing sender (`onboarding@resend.dev`), Resend only allows sending to the **email address registered on your Resend account**.
> - To send from your own address (e.g. `Portfolio Contact <contact@yourdomain.com>`) or deliver to any external recipient address, verify your domain under **Resend Dashboard → Domains**, add the required DNS records (`DKIM`/`SPF`), set `EMAIL_FROM` to an address on that verified domain, and re-run `npm run appwrite:deploy-fn`.

### 7. Run Locally
```bash
npm run dev
```
- Public Portfolio: `http://localhost:5173`
- Admin Dashboard Login: `http://localhost:5173/admin/login`

---

## Available npm Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Vite local development server |
| `npm run build` | Builds production bundle, generates `sitemap.xml` & `robots.txt`, and prerenders static SEO HTML routes |
| `npm run build:spa` | Runs Vite build only without prerender step |
| `npm run preview` | Serves the production `dist/` build locally |
| `npm test` | Runs Vitest security, validation, and functional test suite |
| `npm run lint` | Runs ESLint across `src/`, `scripts/`, and `appwrite/` |
| `npm run optimize:assets` | Re-optimizes `assets/HERO.png`, OG cover, and favicons |
| `npm run appwrite:setup` | Provisions all 15 collections, indexes, permissions, and 6 storage buckets in Appwrite |
| `npm run appwrite:seed` | Seeds editable sample content and uploads `assets/HERO.png` to Appwrite |
| `npm run appwrite:deploy-fn` | Deploys `contact_handler` Appwrite Function and syncs Resend/contact environment variables |
| `npm run appwrite:deploy-site` | Builds & deploys the frontend directly to Appwrite Sites (`*.appwrite.network`) with CORS & env vars |
| `npm run appwrite:migrate-themes` | Adds optional `themeConfig` column to `projects` and backfills existing projects safely |
| `npm run email:test` | Verifies live Resend + Appwrite Cloud Function email delivery end-to-end |
| `npm run seo:sitemap` | Regenerates `public/sitemap.xml` and `public/robots.txt` |

---

## Deployment Instructions

### Appwrite Sites (Automated One-Command Deploy)
With your Appwrite credentials in local `.env` (gitignored), deploy directly to **Appwrite Sites**:
```bash
npm run appwrite:deploy-site
```
This automatically provisions the Vite Static Site (`fallbackFile: index.html`), binds your `*.appwrite.network` domain, registers it as a Web Platform in Appwrite for CORS/auth, sets only public `VITE_*` build variables, uploads a clean source archive, and builds live on Appwrite Cloud.

### Netlify (Git-Based Alternative)
1. Push your repository to GitHub (verify `.env` is ignored).
2. Import the repository into **Netlify** (`Add new site → Import an existing project → GitHub`).
3. Netlify reads `netlify.toml` automatically (`Build command: npm run build`, `Publish directory: dist`, `Node 22`).
4. Add all public `VITE_*` variables from `.env.example` under **Site configuration → Environment variables** (never add `APPWRITE_API_KEY` or `RESEND_API_KEY` to Netlify; they stay server-side in Appwrite Functions).
   - `VITE_SITE_URL` is optional on Netlify because `scripts/generate-sitemap.mjs` and `scripts/prerender.mjs` automatically fall back to Netlify's built-in `URL` / `DEPLOY_PRIME_URL`.
5. Register your Netlify hostname (e.g., `your-site.netlify.app` or `*.netlify.app`) inside **Appwrite Console → Overview → Integrations → Platforms → Add Platform → Web App** so CORS & admin sessions work cleanly.
6. `netlify.toml`, `public/_headers`, and `public/_redirects` are preconfigured with production security headers (`HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Robots-Tag: noindex` on `/admin/*`, immutable asset caching) and SPA fallback rewrites.

### Triggering SEO Rebuilds After Content Updates
Because `npm run build` pulls published project and blog slugs from Appwrite to generate `sitemap.xml` and prerendered HTML files (`dist/projects/<slug>/index.html`, `dist/blog/<slug>/index.html`), you can optionally connect a Netlify Build Hook (**Site configuration → Build & deploy → Build hooks**) to an Appwrite Database Event Webhook whenever you publish a new project or article!

---

## Security Overview
- **Zero frontend secrets**: Only public `VITE_APPWRITE_ENDPOINT` and `VITE_APPWRITE_PROJECT_ID` are exposed to browsers.
- **No public admin signup**: Admin accounts are provisioned strictly in Appwrite Console.
- **Server-side authorization**: Appwrite Collection & Storage Bucket permissions restrict all writes and `contact_messages` reads to `Role.label("admin")` / `Role.team("admins")`.
- **XSS prevention**: Rich HTML blog posts are sanitized through `DOMPurify` (`sanitizeRichHtml`); external URLs are verified against safe protocols (`http:`, `https:`, `mailto:`).
- **Upload validation**: Both client validation (`validateUploadFile`) and Appwrite bucket rules enforce strict MIME/extension allowlists, file size limits, encryption, and antivirus scanning.
- **Contact anti-abuse**: Server-side Appwrite Function enforces validation, honeypot rejection, timing checks, and persistent IP/email rate limiting.

---

## Troubleshooting
- **CORS / 401 errors when signing into `/admin/login`**: Verify your exact hostname (e.g., `localhost` or `yourdomain.com`) is registered in **Appwrite Console → Overview → Platforms → Web App**.
- **"Not authorized to access the administrator dashboard"**: Ensure your Appwrite Auth user has the `admin` label AND/OR belongs to the `admins` team.
- **Contact form fails in production**: Confirm the `contact_handler` Appwrite Function is deployed, active, has `Role.any()` execute permission, and has `APPWRITE_API_KEY` configured in its Function Variables.
- **Sample Preview Banner still visible**: Confirm `.env` exists in the project root with real `VITE_APPWRITE_ENDPOINT` and `VITE_APPWRITE_PROJECT_ID` values, then restart `npm run dev` or rebuild.

