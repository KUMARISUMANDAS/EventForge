# EventForge — Event Management & Registration Platform

A full-stack, multi-tenant SaaS Event Management & Registration Platform built with **ASP.NET Core 10 Web API**, **Entity Framework Core**, **Microsoft SQL Server**, **React**, **TypeScript**, **Vite**, and **Tailwind CSS**.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features Implemented](#features-implemented)
3. [Technology Stack & Rationale](#technology-stack--rationale)
4. [System Architecture & ER Diagram](#system-architecture--er-diagram)
5. [Local Setup Instructions](#local-setup-instructions)
6. [Environment Configuration](#environment-configuration)
7. [API Documentation](#api-documentation)
8. [Demo Credentials](#demo-credentials)
9. [Screenshots](#screenshots)
10. [Demo Video](#demo-video)
11. [Assumptions & Known Limitations](#assumptions--known-limitations)
12. [Deployment Guide](#deployment-guide)

---

## Project Overview

EventForge empowers organizations to register their workspace, create and publish events, design no-code custom landing pages, build dynamic participant registration forms, configure ticket tiers with capacity controls, accept public registrations, manage attendees, and inspect analytics—all with strict server-side organization isolation.

---

## Features Implemented

### Core Modules
1. **Organization Registration & Authentication:**
   - Organization sign-up (name, email, phone, password, logo upload, description, website)
   - ASP.NET Core Identity password hashing + JWT Bearer authentication
   - Forgot password & reset password workflow
   - Organization profile & logo management
   - Strict server-side tenant isolation (`org_id` claim enforced across every query/command)
2. **Organization Dashboard:**
   - KPI summary cards: Total Events, Published Events, Draft Events, Total Registrations, Total Tickets Sold
   - 14-day Registration & Ticket Sales trend chart
   - Upcoming & Past events timeline and Recent Registrations table
   - Modern responsive SaaS sidebar navigation
3. **Event Creation & Management:**
   - Complete CRUD with search & status filters (`Draft`, `Published`, `Completed`, `Cancelled`)
   - Supports Offline, Online, and Hybrid modes (`OnlineMeetingUrl`, full address, venue)
   - Event banner, event logo, gallery image uploads, and promotional video link
   - Publish, unpublish, close/reopen registrations, cancel, and delete with confirmation
4. **No-Code Event Landing Page Builder:**
   - 3 switchable templates (`Modern Gradient`, `Classic Editorial`, `Tech Summit Dark`)
   - Custom primary, accent, background colors, and font family (`Inter`, `Space Grotesk`, `Playfair Display`)
   - Hero headline, subheadline, highlights, and banner editing
   - Modular sections (*About*, *Event Schedule*, *Speakers / Guests*, *Sponsors*, *Venue Details*, *FAQs*, *Contact Information*)
   - Add, remove, toggle visibility, and reorder sections via drag-and-drop or up/down buttons
   - Live split-pane & full-screen preview before publishing
5. **Dynamic Registration Form Builder:**
   - Add, remove, and reorder custom participant fields per event
   - Supports 9 field types: `ShortText`, `LongText`, `Email`, `Phone`, `Number`, `Dropdown`, `Radio`, `Checkbox`, `Date`
   - Custom options for dropdown/radio/checkbox, mandatory/optional toggle, and min/max validation rules
6. **Ticket Categories & Capacity:**
   - Multiple tiers per event (e.g., *General Admission*, *Silver Pass*, *Gold Pass*, *VIP Pass*)
   - Supports free (`0`) tickets and paid tickets (clearly marked as *Pending Payment Integration*)
   - Sale start/end windows, active/paused/sold-out status, and SQL Server serializable transaction oversell protection
7. **Publishing & Public Event URL:**
   - Clean slug-based public URLs: `/events/{event-slug}` (e.g., `/events/annual-tech-conference-2026`)
   - Draft/cancelled events are inaccessible publicly
8. **Public Participant Registration:**
   - Client & server validation for core + dynamic form fields
   - Duplicate registration protection per event & email
   - Unique reference ID (`REG-YYYY-XXXXXX`), confirmation screen, downloadable/printable **QR code ticket**, and optional SMTP confirmation email
9. **Registrations, Attendee Management & Reports:**
   - Search by attendee name, email, phone, or reference number
   - Filter by event, ticket category, status, and registration date
   - Inspect full participant details & custom responses, update statuses (`Confirmed`, `CheckedIn`, `PendingPayment`), cancel registrations (restoring ticket inventory), and export filtered data to CSV
   - Analytics reports with Available vs. Sold bar charts and 30-day registration trends
10. **Platform Admin Panel (Bonus):**
    - Separate `PlatformAdmin` login to view platform-wide metrics, activate/deactivate organizations, and take down events

---

## Technology Stack & Rationale

| Layer | Choice | Reason |
| :--- | :--- | :--- |
| **Backend** | ASP.NET Core 10 Web API, C#, EF Core 10 | Strongly typed, high-performance REST APIs, native Dependency Injection, Identity, and first-class transaction support |
| **Database** | Microsoft SQL Server | Relational integrity for multi-tenant isolation, foreign keys, `RowVersion` concurrency tokens, and `Serializable` transactions to prevent ticket overselling |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS | Fast component-driven UI, strict TypeScript API contracts, responsive styling |
| **Forms & Charts** | React Hook Form, Recharts, Lucide, QRCode.react | Clean form state, responsive charts, crisp iconography, and instant QR pass generation |

---

## System Architecture & ER Diagram

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [database/schema.sql](database/schema.sql).

```text
EventManagementPlatform/
├── backend/
│   ├── src/
│   │   ├── EventPlatform.Domain/
│   │   ├── EventPlatform.Application/
│   │   ├── EventPlatform.Infrastructure/
│   │   └── EventPlatform.API/
│   └── tests/
│       └── EventPlatform.Tests/
├── frontend/
├── database/schema.sql
├── docs/ARCHITECTURE.md
├── .env.example
└── README.md
```

---

## Local Setup Instructions

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)
- [Node.js 20+](https://nodejs.org/)
- Microsoft SQL Server (LocalDB, SQL Server Express, or SQL Server Developer Edition)

### 1. Configure Environment Variables
Copy `.env.example` to `.env` at the repository root and update `ConnectionStrings__DefaultConnection` and `Jwt__SecretKey`:
```bash
cp .env.example .env
```

### 2. Apply Database Migrations & Run Backend
```bash
dotnet restore backend/EventManagementPlatform.slnx
dotnet ef database update --project backend/src/EventPlatform.Infrastructure --startup-project backend/src/EventPlatform.API
dotnet run --project backend/src/EventPlatform.API --launch-profile http
```
*(Alternatively, you can initialize the database manually using [database/schema.sql](database/schema.sql) and then run `dotnet run --project backend/src/EventPlatform.API --launch-profile http`.)*

- API runs at `http://localhost:5000`
- Swagger UI runs at `http://localhost:5000/swagger/index.html` (or `http://localhost:5000/swagger` in Development)
- OpenAPI JSON runs at `http://localhost:5000/swagger/v1/swagger.json`

### 3. Run Frontend
```bash
cd frontend
npm install
npm run dev
```
- Frontend runs at `http://localhost:5173` (proxies `/api` and `/uploads` to `http://localhost:5000`).

### 4. Run Automated Tests
```bash
dotnet test backend/EventManagementPlatform.slnx
```

---

## Environment Configuration

| Variable | Purpose |
| :--- | :--- |
| `ConnectionStrings__DefaultConnection` | SQL Server connection string |
| `Jwt__SecretKey` | Signing secret for JWT tokens (min 32 characters) |
| `Jwt__Issuer` / `Jwt__Audience` | Token issuer & audience |
| `Cors__AllowedOrigins__0` | Frontend origin allowed by CORS |
| `Email__Enabled`, `Email__SmtpHost`, ... | Optional SMTP email configuration for registration confirmations |
| `Seed__EnableDemoData` | Set `true` in development to seed demo organization, events, and admin user |
| `VITE_API_BASE_URL` | Optional frontend API override (defaults to `/api` via Vite proxy) |

---

## API Documentation

Interactive OpenAPI/Swagger UI documentation is available at `http://localhost:5000/swagger` (OpenAPI spec at `http://localhost:5000/swagger/v1/swagger.json`) when running in Development mode, with JWT Bearer **Authorize** support enabled.

Key endpoints:
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- `GET/PUT /api/organization/profile`, `POST /api/organization/logo`
- `GET /api/dashboard/summary`
- `GET/POST/PUT/DELETE /api/events`, `PATCH /api/events/{id}/status`, `POST /api/events/{id}/media`
- `GET/PUT /api/events/{eventId}/landing-page`
- `GET/PUT /api/events/{eventId}/form-fields`
- `GET/POST/PUT/DELETE /api/events/{eventId}/tickets`
- `GET /api/public/events/{slug}`, `POST /api/public/events/{slug}/register`, `GET /api/public/events/{slug}/confirmation/{referenceNumber}`
- `GET /api/registrations`, `PATCH /api/registrations/{id}/status`, `POST /api/registrations/{id}/cancel`, `GET /api/registrations/export`
- `GET /api/reports/overview`
- `GET /api/admin/overview`, `GET /api/admin/organizations`, `PATCH /api/admin/organizations/{id}/toggle-active`, `GET /api/admin/events`, `PATCH /api/admin/events/{id}/takedown`

---

## Demo Credentials

When `Seed:EnableDemoData=true` in Development:

- **Organization Admin:** `demo@addonshareware.test` / `DemoOrg@123!`
  - Pre-seeded published event URL: `http://localhost:5173/events/annual-tech-conference-2026`
- **Platform Admin (Bonus):** `admin@eventplatform.test` / `Admin@123!`

---

## Screenshots

All application screenshots are stored in `docs/screenshots/`:

### 1. Login Page (`docs/screenshots/01-login-page.png`)
![Login Page](docs/screenshots/01-login-page.png)

### 2. Organization Dashboard (`docs/screenshots/02-organization-dashboard.png`)
![Organization Dashboard](docs/screenshots/02-organization-dashboard.png)

### 3. Event Management (`docs/screenshots/03-event-management.png`)
![Event Management](docs/screenshots/03-event-management.png)

### 4. Event Landing Page Builder (`docs/screenshots/04-landing-page-builder.png`)
![Event Landing Page Builder](docs/screenshots/04-landing-page-builder.png)

### 5. Dynamic Registration Form Builder (`docs/screenshots/05-dynamic-registration-form.png`)
![Dynamic Registration Form Builder](docs/screenshots/05-dynamic-registration-form.png)

### 6. Public Event Landing Page (`docs/screenshots/06-public-event-landing-page.png`)
![Public Event Landing Page](docs/screenshots/06-public-event-landing-page.png)

### 7. Registration Confirmation & QR Pass (`docs/screenshots/07-registration-confirmation.png`)
![Registration Confirmation](docs/screenshots/07-registration-confirmation.png)

### 8. Attendee Management (`docs/screenshots/08-attendee-management.png`)
![Attendee Management](docs/screenshots/08-attendee-management.png)

### 9. Reports Dashboard (`docs/screenshots/09-reports-dashboard.png`)
![Reports Dashboard](docs/screenshots/09-reports-dashboard.png)

---

## Demo Video

- **3–5 Minute Walkthrough Video:** [Watch EventForge Demo Video](https://drive.google.com/file/d/1yH-a8ONZwd71sd7lJ2mKT_9kga-FjN8L/view?usp=sharing)

---

## Assumptions & Known Limitations

1. **Paid Ticket Handling:** Online payment gateway integration is outside assignment scope; tickets with `Price > 0` are marked as `PendingPayment` (*Pending Payment Integration*) rather than implementing fake card processing.
2. **Email Delivery:** When `Email__Enabled=false` (default local setup), confirmation emails and password reset tokens are logged cleanly rather than failing registration; in Development mode, `/api/auth/forgot-password` returns `devResetToken` so password reset can be tested locally without an SMTP server.
3. **File Storage:** Uploaded logos, event banners, and gallery images are stored locally under `wwwroot/uploads/` (can be swapped via `IFileStorageService` to Azure Blob / S3).
4. **Dynamic File Upload Field:** The 9 core dynamic form field types (`ShortText`, `LongText`, `Email`, `Phone`, `Number`, `Dropdown`, `Radio`, `Checkbox`, `Date`) are implemented; participant file-upload fields in the dynamic form were deferred as an optional bonus.

---

## Deployment Guide

1. **Database:** Provision Azure SQL / AWS RDS SQL Server and run `database/schema.sql` or `dotnet ef database update`.
2. **Backend:** Publish `EventPlatform.API` (`dotnet publish -c Release`) to Azure App Service, Render, or Railway with `ConnectionStrings__DefaultConnection`, `Jwt__SecretKey`, `Cors__AllowedOrigins__0`, and `ASPNETCORE_ENVIRONMENT=Production`.
3. **Frontend:** Build `frontend/` (`npm run build`) and deploy `frontend/dist/` to Vercel or Netlify with `VITE_API_BASE_URL=https://<your-api-domain>/api`.
