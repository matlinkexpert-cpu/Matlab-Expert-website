# MATLAB Expert — Engineering & Research Consultancy Platform

**Tagline:** *Engineering Intelligence. Simulation Excellence.*

A full-stack TypeScript, React, Tailwind CSS, Framer Motion, and Express web application for **MATLAB Expert** — covering 20 specialized MATLAB & Simulink services, 6 multidisciplinary research domains, 12 interactive demonstration projects, a searchable Knowledge Hub with downloadable `.m` templates, and validated contact/consultation workflows.

---

## 1. Central Contact & Brand Configuration

Update company email, WhatsApp number, domain, and social profiles in one file:

- `src/config/siteConfig.ts`

You can also override public contact fields without editing source code using environment variables (prefixed with `VITE_`):

- `VITE_BUSINESS_EMAIL`
- `VITE_WHATSAPP_NUMBER`
- `VITE_SITE_DOMAIN`

Leave placeholders untouched until real details are ready; the UI handles placeholder state safely without broken `mailto:` or `wa.me` links.

---

## 2. Environment Variables

Copy `.env.example` to `.env` if needed:

- `PORT` (defaults to `3000`)
- `APP_URL` (used for canonical URLs and `/sitemap.xml`)
- `ENQUIRY_WEBHOOK_URL` (optional HTTPS webhook endpoint for forwarding validated enquiries)

---

## 3. Local Development & Verification

```bash
npm install
npm run dev
```

The Express + Vite server listens on `http://localhost:3000`.

Type-check and build for production:

```bash
npm run lint
npm run build
NODE_ENV=production npm start
```
