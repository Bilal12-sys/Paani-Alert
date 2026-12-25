# Paani Alert

Paani Alert is a full-stack water-issue and tanker-request system for Karachi. It combines a React map interface with an Express REST API, MongoDB storage, Cloudinary photo uploads, and optional Gemini AI triage.

## Live Link

[https://client-01skddm.vercel.app/](https://client-01skddm.vercel.app/)

## What the project does

- Shows community-reported water leaks and flooded streets on an interactive map.
- Allows users to submit a report with a location, issue type, description, and photo.
- Uses Gemini Vision, when configured, to classify report urgency and recommend an action.
- Falls back to manual-review values when Gemini or Cloudinary is unavailable.
- Lets users request a 1,000, 2,000, or 3,000-gallon water tanker.
- Calculates tanker queue positions dynamically and tracks `Queued -> Dispatched -> Delivered`.
- Allows report statuses to move through `New -> In progress -> Fixed`.

## How it works

```text
Browser
  |
  | React 19 + React Router
  v
AppDataContext
  |
  | fetch / JSON or multipart-form-data
  v
Express REST API
  |             |              |
  v             v              v
MongoDB      Cloudinary     Gemini API
report and   photo storage  AI urgency triage
tanker data
```

1. The React app loads reports and tanker requests through the AppDataContext.
2. The user submits a report or tanker request.
3. The Express API validates the request.
4. Report photos are uploaded to Cloudinary or stored as a base64 data URI if Cloudinary is not configured.
5. Gemini analyzes the report description and photo. If it cannot run, the server creates a safe `Pending Review` fallback.
6. MongoDB stores the result.
7. The React app refreshes its data and displays it on the map or tanker queue.

Location search uses the Photon Komoot API, and map tiles are provided through Leaflet/OpenStreetMap and additional configured map layers. No location search API key is stored in the project.

## Project structure

```text
Pani Alert/
|-- README.md
|-- client/                         React + TypeScript frontend
|   |-- src/
|   |   |-- App.tsx                 Route shell and global providers
|   |   |-- main.tsx                React/Vite entry point
|   |   |-- context/
|   |   |   `-- AppDataContext.tsx Shared API state and mutations
|   |   |-- components/             Map, report, queue, header, and UI components
|   |   |-- pages/
|   |   |   |-- LiveMapPage.tsx     Main map dashboard
|   |   |   |-- ReportPage.tsx      Community report form
|   |   |   |-- QueuePage.tsx       Tanker request and queue page
|   |   |   `-- AboutPage.tsx       Project information
|   |   |-- services/
|   |   |   |-- api.ts              REST API calls and server-to-client mapping
|   |   |   |-- geocoding.ts        Photon place search and reverse geocoding
|   |   |   `-- geminiTriage.ts     Frontend AI integration helper
|   |   |-- data/                   Static areas and demo definitions
|   |   |-- hooks/                  Shared page animation hook
|   |   |-- styles/                 CSS design system and page styles
|   |   `-- types.ts                Frontend TypeScript models
|   |-- .env.example
|   `-- package.json
|
`-- server/                         Express + MongoDB backend
    |-- app.js                      Express middleware and route registration
    |-- server.js                   Database startup and HTTP listener
    |-- configs/
    |   |-- MongoDB.js              MongoDB connection
    |   `-- Cloudinary.js           Cloudinary connection and image upload
    |-- controllers/                Request handlers
    |-- routes/                     REST route definitions
    |-- models/
    |   |-- Report.js               Report Mongoose schema
    |   `-- TankerRequest.js       Tanker Mongoose schema
    |-- services/geminiUrgency.js  Gemini Vision and fallback triage
    |-- helper/validation.helper.js Joi validation and value normalization
    |-- middlewares/               Image upload and error handling
    |-- test/server.test.js         Node API tests
    |-- .env.example
    `-- package.json
```

## Frontend pages

### Live map: `/`

- Displays report pins and filters for status and issue type.
- Supports area/place search and browser geolocation.
- Shows quick totals for active reports, pending tankers, and resolved reports.
- Opens report details and allows status changes.
- Includes a quick report modal.

### Report issue: `/report`

- Collects a water leak or flooded street type.
- Lets the user search or pick a location and move the map pin.
- Accepts an image up to 5 MB.
- Sends the report to `POST /api/reports`.

### Tanker queue: `/queue`

- Collects requester details, area, address, and tanker size.
- Stores the user's tanker request ID in `localStorage`.
- Sends the request to `POST /api/tankers`.
- Displays live queue position and tanker status progression.

### About: `/about`

Displays project information and project purpose.

## Backend data models

### Report

Key fields include:

- `title`, `type`, `area`, `description`
- `lat`, `lng`, and `photoUrl`
- `status`: `new`, `in_progress`, or `fixed`
- `urgencyScore`, `urgencyLevel`, and Gemini analysis fields
- `aiSource`: `gemini` or `fallback`
- `createdAt`

### TankerRequest

Key fields include:

- `requesterName`, `area`, `address`
- `tankerSize`: `1000 gal`, `2000 gal`, or `3000 gal`
- `status`: `queued`, `dispatched`, or `delivered`
- `createdAt`

Queue positions are calculated in the API; they are not stored as a permanent field.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | API health and endpoint summary |
| `GET` | `/api/reports` | List reports; optional `status` and `sort` query parameters |
| `GET` | `/api/reports/:id` | Get one report |
| `POST` | `/api/reports` | Create a report with JSON or multipart photo data |
| `PATCH` | `/api/reports/:id` | Change report status |
| `DELETE` | `/api/reports/:id` | Delete a report |
| `GET` | `/api/tankers` | List tanker requests and live queue positions |
| `POST` | `/api/tankers` | Join the tanker queue |
| `PATCH` | `/api/tankers/:id` | Change tanker status |
| `DELETE` | `/api/tankers/:id` | Delete a tanker request |
| `POST` | `/api/ai/analyze` | Preview Gemini analysis for an image or report description |

## Setup

### Requirements

- Node.js
- npm
- MongoDB local instance or MongoDB Atlas
- Optional Gemini API key
- Optional Cloudinary account

### 1. Configure the backend

Create `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/paani-alert

CLOUDINARY_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```

MongoDB is required. Cloudinary and Gemini are optional:

- Without Cloudinary, uploaded photos fall back to base64 data URIs.
- Without a Gemini key, reports receive a `Pending Review` fallback result.
- Keeping secrets in the backend environment prevents them from being bundled into the frontend.

### 2. Configure the frontend

Create `client/.env.local`:

```env
VITE_API_URL=http://localhost:5000/api
```

The server defaults to port `5000`. The client also has `http://localhost:1000/api` as a fallback, so keep `VITE_API_URL` set explicitly unless the backend is running on port `1000`.

### 3. Install dependencies

Run these commands from the project root:

```powershell
cd server
npm install

cd ..\client
npm install
```

### 4. Start the backend

```powershell
cd server
npm run dev
```

For a normal process without nodemon:

```powershell
npm start
```

The API will normally be available at `http://localhost:5000`.

### 5. Start the frontend

In a second terminal:

```powershell
cd client
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`.

## Available scripts

### Frontend

```powershell
npm run dev      # Start Vite development server
npm run build    # Type-check and create the production build
npm run test     # Run Vitest tests
npm run lint     # Run Oxlint
npm run preview  # Preview the production build
```

### Backend

```powershell
npm run dev      # Start with nodemon
npm start        # Start with Node.js
npm test         # Run Node test runner tests
```

## Important implementation details

- CORS is enabled for the frontend, and Helmet adds security headers.
- Uploaded images are limited to 5 MB and must have an image MIME type.
- Report and tanker fields are validated before database writes.
- MongoDB IDs are used as React report and tanker IDs.
- Tanker queue order is oldest first; `Queued` requests receive live 1-based positions.
- `Dispatched` and `Delivered` requests do not have queue positions.
- The frontend stores only the user's tanker ID in `localStorage`.
- There is no account/login system in the current implementation.
- The API returns a standard JSON 404 and centralized error payload for unknown routes and failures.

