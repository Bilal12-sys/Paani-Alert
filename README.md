<div align="center">

# 💧 Flonix - Paani Alert System

**Real-time civic water-issue reporting, AI urgency triage, and transparent tanker queue management for Karachi.**

*Built for **CodeStorm · Hack Day Karachi (Major League Hacking)** — Task 1 of 6: Water and Rain*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-client--01skddm.vercel.app-1f7a8c?style=for-the-badge&logo=vercel&logoColor=white)](https://client-01skddm.vercel.app/)
[![Server Tests](https://img.shields.io/badge/Server%20Tests-12%2F12%20Passing-3f9872?style=for-the-badge&logo=node.js&logoColor=white)](#verification--testing)
[![Client Tests](https://img.shields.io/badge/Client%20Tests-4%2F4%20Passing-3f9872?style=for-the-badge&logo=vitest&logoColor=white)](#verification--testing)
[![Security](https://img.shields.io/badge/Security-Hardened%20API-142f36?style=for-the-badge&logo=shield&logoColor=white)](#security--hardening)

<br />

[🌐 **Open Live App**](https://client-01skddm.vercel.app/) · [🏗️ **Architecture**](#system-architecture) · [📡 **API Reference**](#api-endpoints) · [🔒 **Security**](#security--hardening) · [🚀 **Quick Start**](#local-setup)

</div>

---

## 🚨 The Problem

In Karachi, burst pipes and flooded streets often go unreported until traffic halts and neighborhoods are submerged. Residents waiting for emergency water tankers rarely know where they stand in line, and municipal teams lack a prioritized, visual command center to triage urgent cases first.

## ✨ The Solution

**Paani Alert (Flonix)** connects citizens and response teams through one fast, responsive platform:

| Challenge Requirement | Delivered in Paani Alert |
| --- | --- |
| **1. Report leak / flooded street with photo & location** | Drag-and-drop map pin, Photon geocoded place search, browser geolocation, and Cloudinary image uploads (with magic-byte validation & fallback). |
| **2. Live map showing New, In Progress & Fixed** | Interactive Leaflet map with color-coded teardrop pins, layer switcher (Light / Street / Satellite), expandable filter dock, and compact mobile cards. |
| **3. Request a water tanker & track queue position** | 1,000 / 2,000 / 3,000 gal requests with dynamic per-area FIFO queue positions (`#1`, `#2`, ...) and live `Queued → Dispatched → Delivered` progress bars. |
| **Bonus: Gemini reads photo & rates urgency** | **Gemini Vision AI triage** returns a `1–10` urgency score, severity level, reasoning, and recommended action — backed by prompt-injection delimiters and a safe fallback. |

### Beyond the Brief
- 🧭 **Header-less Modern Shell & Slide-Out Aside Sidebar** — No bulky top navbar. Every page starts cleanly with **Hamburger | Compact Search | Profile Avatar**. On desktop, the slide-out aside sidebar (`AppSidebar`) animates smoothly via GSAP; clicking Search opens a **blurred white overlay** with suggested Karachi locations, matching reports, and live Photon geocoding.
- 📱 **Polished Mobile Experience** — Full-bleed map with **Search | Profile** across the top, **Map Options** (`Locate · Layers · Reset`) docked vertically beneath Profile, **Quick Action** on bottom-left, **Report** pill on bottom-right, and a crisp white **floating BottomNav** with a curved circular cutout notch wrapping the raised center orb (`Dashboard` for Admin, `Map` for Citizen).
- 💧 **Responsive Water-Circle Loading Screen** — Animated aqua ripple ring around the floating Flonix logo and brand wordmark while telemetry loads.
- 📊 **Bento Admin Command Center (`/dashboard`)** — Starts immediately with 4 animated KPI sparkline cards, followed by a clean 2-column Bento grid: **Report Queue** (expandable rows, AI triage, status progression, reject confirm) + **Current Delivery Queue** (live progress bars & `Dispatch` / `Deliver`) on the left, and **Urgent Actions** (sliding `All | Critical | Pending` filter pills) + **Action Status Donut** (`New / In Progress / Fixed` + Monthly Digest email) on the right.
- 📝 **Zero-Box Full-Canvas Forms & Smooth Modals** — Quick Report modal rises bottom-to-up with fade on open and drops smoothly down on close. Full **Report Issue** and **Tanker Queue** pages sit directly on clean, full-width grids with smooth natural scrolling.
- ✉️ **Theme-Matched Nodemailer Emails** — Automated branded HTML/text emails for report filed, status updates (`In Progress` / `Fixed` / `Rejected`), tanker confirmations & dispatch alerts, instant admin alerts, and a **one-click Monthly Admin Summary Digest**.
- 🔐 **Role-Based Auth & Hardened API** — JWT authentication, bcrypt hashing, sliding-window rate limiting, PII address masking, magic-byte upload checks, strict CORS allowlist, and zero-error TypeScript builds.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    A["React 19 + TypeScript\n(Vite · Leaflet · GSAP)"] -->|REST + JWT| B["Express 5 API\n(Rate Limiter · Helmet · CORS)"]
    B --> C["MongoDB + Mongoose\nReports · Tankers · Users · Stats"]
    B --> D["Cloudinary\nImage Storage"]
    B --> E["Gemini Vision API\n1–10 Urgency Triage"]
    B --> F["Nodemailer (SMTP)\nCitizen & Admin Emails"]
    A --> G["Photon / OSM\nGeocoding & Map Tiles"]
```

---

## 📁 Project Structure

```text
Pani Alert/
├── client/                              # React 19 + Vite + TypeScript frontend
│   └── src/
│       ├── components/
│       │   ├── dashboard/               # KpiSparkCard & ActionStatusDonut (GSAP)
│       │   ├── AppSidebar.tsx           # GSAP slide-out aside navigation drawer
│       │   ├── BottomNav.tsx            # Mobile floating navbar with curved center notch
│       │   ├── KarachiMap.tsx           # Leaflet map, custom pins, layers, geolocation
│       │   ├── LoadingScreen.tsx        # Animated water-circle Flonix loading screen
│       │   ├── MapSearchBox.tsx         # Photon search with blurred white overlay
│       │   ├── ProfileMenuButton.tsx    # Reusable avatar + animated account menu
│       │   ├── ReportModal.tsx          # Bottom-to-up animated two-column quick report modal
│       │   └── TankerQueueTable.tsx     # Container-query responsive queue table
│       ├── context/                     # AuthContext & AppDataContext
│       ├── pages/                       # LiveMap, Dashboard, Report, Queue, Profile, Auth, About
│       ├── services/                    # Typed REST API client & Photon geocoding
│       └── styles/                      # Civic-tech design tokens & responsive CSS
│
└── server/                              # Express 5 + MongoDB backend (feature-based)
    ├── configs/                         # MongoDB & Cloudinary connections
    ├── controllers/
    │   ├── ai/ai.controller.js
    │   ├── auth/auth.controller.js
    │   ├── reports/reports.controller.js
    │   └── tankers/tankers.controller.js
    ├── middlewares/
    │   ├── auth/auth.middleware.js      # requireAuth, optionalAuth, requireAdmin
    │   ├── error/error.middleware.js    # Centralized safe error responses
    │   ├── security/rateLimit.middleware.js
    │   └── upload/upload.middleware.js  # MIME + magic-byte image validation
    ├── models/
    │   ├── email/EmailStats.js          # Monthly rejected report counter
    │   ├── reports/Report.js
    │   ├── tankers/TankerRequest.js
    │   └── users/User.js
    ├── routes/
    │   ├── ai/ai.routes.js
    │   ├── auth/auth.routes.js
    │   ├── reports/reports.routes.js
    │   └── tankers/tankers.routes.js
    ├── services/
    │   ├── ai/geminiUrgency.js          # Gemini Vision + prompt-injection defense
    │   └── email/                       # Nodemailer service & branded HTML templates
    ├── helper/validation.helper.js      # Joi schemas & URL safety validation
    ├── test/app.test.js                 # Node built-in test runner (12 tests)
    └── server.js
```

---

## 📡 API Endpoints

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/` | Public | API health check & endpoint index |
| `POST` | `/api/auth/register` | Public (rate-limited) | Register user (`bcrypt` hashed password) |
| `POST` | `/api/auth/login` | Public (rate-limited) | Sign in & receive JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Get current authenticated profile |
| `PATCH` | `/api/auth/me` | Bearer JWT | Update own profile fields |
| `GET` | `/api/reports` | Optional JWT | List reports (masks reporter name if anonymous) |
| `GET` | `/api/reports/:id` | Optional JWT | Get single report |
| `POST` | `/api/reports` | Bearer JWT | Submit report + photo + Gemini AI triage + email |
| `PATCH` | `/api/reports/:id` | Admin / Reporter* | Advance status (`new → in_progress → fixed`) or reopen |
| `DELETE` | `/api/reports/:id` | Admin | Reject & remove report + track monthly stat + email |
| `POST` | `/api/reports/admin/monthly-digest` | Admin | Send monthly HTML analytics summary email |
| `GET` | `/api/tankers` | Optional JWT | List queue with live per-area positions (masks address for non-owners) |
| `POST` | `/api/tankers` | Bearer JWT | Request a water tanker + confirmation email |
| `PATCH` | `/api/tankers/:id` | Admin | Advance status (`queued → dispatched → delivered`) + email |
| `DELETE` | `/api/tankers/:id` | Admin | Delete tanker request |
| `POST` | `/api/ai/analyze` | Bearer JWT (rate-limited) | Run Gemini Vision urgency preview |

<sub>*Only admins can move reports forward; the original reporter or an admin can reopen a `fixed` report.</sub>

---

## 🔒 Security & Hardening

- **JWT & Auth**: `JWT_SECRET` enforced in production; passwords hashed with `bcrypt`.
- **Rate Limiting**: Zero-dependency sliding-window limiters on auth, AI triage, write routes, and global `/api`.
- **Upload Defense**: 5 MB cap, strict image MIME allowlist (SVG blocked), and **magic-byte signature checks** (JPEG, PNG, GIF, WebP).
- **Safe URLs & XSS Prevention**: `photoUrl` / `avatarUrl` validated to allow only `http(s)://` or `data:image/*;base64,...`; all HTML email templates escape dynamic input.
- **PII Protection**: Tanker home addresses are returned only to the owner or an admin; `reporterName` is hidden from anonymous callers.
- **AI Prompt-Injection Guard**: Citizen text is sanitized and wrapped inside `<untrusted_citizen_input>` delimiters before calling Gemini Vision.
- **Network Safety**: Explicit CORS allowlist (`CLIENT_URL` + dev origins), Helmet headers, and redacted production 500 error messages.

---

## 🚀 Local Setup

### 1. Backend (`server/.env`)
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/paani-alert
JWT_SECRET=your-strong-random-secret

CLOUDINARY_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash

SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_PASS=
SMTP_FROM="Flonix · Paani Alert <no-reply@paanialert.pk>"
ADMIN_EMAIL=admin@example.com
CLIENT_URL=http://localhost:5173
```

### 2. Frontend (`client/.env.local`)
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Install & Run
```bash
# Terminal 1 — Backend
cd server && npm install && npm run dev

# Terminal 2 — Frontend
cd client && npm install && npm run dev
```

---

## ✅ Verification & Testing

```bash
# Backend test suite (12/12 passing)
cd server && npm test

# Frontend lint, tests (4/4 passing) & production build
cd client && npm run lint && npm test && npm run build
```

---

## 🛠️ Tech Stack

**Frontend:** React 19 · TypeScript · Vite 8 · React Router 7 · Leaflet / React-Leaflet · GSAP 3 · Sonner · React Icons  
**Backend:** Node.js (ESM) · Express 5 · MongoDB / Mongoose 9 · Joi · Multer · Nodemailer · Cloudinary · Gemini Vision API · Helmet · bcrypt · JWT

---

<div align="center">

**Built for Karachi · CodeStorm Hack Day Karachi (MLH)**  
*Keeping streets safe, leaks visible, and water deliveries fair.*

</div>
