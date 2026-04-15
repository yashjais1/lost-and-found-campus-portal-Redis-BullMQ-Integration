# Campus Lost & Found Portal

## Demo Document

Prepared for: tomorrow's product demo  
Project: Campus Lost-and-Found System with admin-controlled custody

---

## 1. Product Summary

This system is a full-stack campus lost-and-found platform designed around controlled item custody.

The core business flow is:

1. User reports a lost item
2. Admin records a found item physically received at the office
3. System matches lost and found records
4. User sees possible matches
5. User submits a claim
6. Admin reviews the claim
7. Admin assigns a pickup slot
8. User receives slot details
9. Admin completes handover

The platform is built to demonstrate:

- role-based workflow separation between students and admins
- async matching with queue workers
- Redis-backed caching and background processing
- end-to-end claim, slot, and handover lifecycle

---

## 2. Demo Goal

The demo should show that the project is not only a CRUD app. It is a workflow system with:

- structured item custody
- reviewable matching
- controlled claim approval
- admin-assigned pickup scheduling
- final audited handover

---

## 3. Tech Stack

### Frontend

- React
- Vite
- TypeScript
- Axios
- React Router
- Basic CSS with a custom "Campus Pro" design system

### Backend

- Node.js
- Express
- TypeScript
- Prisma ORM
- MongoDB
- Redis
- BullMQ
- JWT-based authentication
- Zod validation

### Architecture Techniques

- modular backend structure by business domain
- role-based access control
- async event-driven background jobs
- Redis cache for read-heavy endpoints
- worker-based matching and notifications

---

## 4. High-Level Architecture

```mermaid
flowchart LR
    A["Student / Admin Browser"] --> B["React Frontend (Vite + TypeScript)"]
    B --> C["Express API Service"]
    C --> D["MongoDB via Prisma"]
    C --> E["Redis Cache"]
    C --> F["BullMQ Queue"]
    F --> G["Worker Service"]
    G --> D
    G --> E
```

### What each layer does

- Frontend: user and admin interface
- API Service: authentication, validation, CRUD, workflow rules
- MongoDB: stores reports, claims, slots, handovers, notifications
- Redis Cache: speeds up `GET /items` and `GET /matches/:lostReportId`
- BullMQ Worker: performs async matching and notification work

---

## 5. End-to-End Functional Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as API Service
    participant Q as BullMQ Queue
    participant W as Worker
    participant DB as MongoDB
    participant A as Admin

    U->>FE: Submit Lost Report
    FE->>API: POST /lost-reports
    API->>DB: Save LostReport
    API->>Q: Emit LOST_REPORT_CREATED
    Q->>W: Matching job
    W->>DB: Store MatchCandidate records

    A->>FE: Add found item
    FE->>API: POST /items
    API->>DB: Save ItemReport
    API->>Q: Emit ITEM_REPORTED
    Q->>W: Rematch open LostReports
    W->>DB: Update MatchCandidate records

    U->>FE: View match results
    FE->>API: GET /matches/:lostReportId
    API->>DB: Return stored MatchCandidates

    U->>FE: Submit claim
    FE->>API: POST /claims
    API->>DB: Save ClaimRequest

    A->>FE: Review claim
    FE->>API: PATCH /claims/:id/approve
    API->>DB: Update claim status

    A->>FE: Assign slot
    FE->>API: PATCH /claims/:id/assign-slot
    API->>DB: Update claim + slot

    U->>FE: Check claim status
    FE->>API: GET /claims/:id
    API->>DB: Return assigned slot details

    A->>FE: Complete handover
    FE->>API: POST /handover
    API->>DB: Mark item handed over and close report
```

---

## 6. Business Workflow Rules

### User Side

- user can log in with the magic-link style demo login
- user can create `LostReport`
- user can view only their own reports and claims
- user can claim only from actual match results
- user cannot approve claims
- user cannot assign slots

### Admin Side

- admin can create `ItemReport`
- admin can review claims
- admin can approve or reject claims
- admin can create pickup slots
- admin can assign pickup slots after approval
- admin can complete handover

### Status Progression

```mermaid
flowchart LR
    A["LostReport = LOST"] --> B["MatchCandidate created"]
    B --> C["ClaimRequest = SUBMITTED"]
    C --> D["ClaimRequest = APPROVED"]
    C --> E["ClaimRequest = REJECTED"]
    D --> F["ClaimRequest = SLOT_SELECTED"]
    F --> G["ClaimRequest = COMPLETED"]
```

---

## 7. Core Functional Modules

### Authentication

- endpoint: `POST /auth/send-magic-link`
- demo behavior: signs the user in immediately using email
- roles supported:
  - `USER`
  - `ADMIN`
  - `SUPER_ADMIN`

### Lost Reports

- users submit missing item reports
- stored with category, location, brand, color, description, time

### Item Intake

- admins record found items in physical custody
- new found items can trigger rematching of open lost reports

### Matching Engine

- async through BullMQ worker
- triggered by:
  - `LOST_REPORT_CREATED`
  - `ITEM_REPORTED`
- compares:
  - category
  - brand
  - color
  - description overlap
- stores top 3 matches in `MatchCandidate`

### Claims

- claim can only come from stored `MatchCandidate`
- `ClaimRequest` stores:
  - user ID
  - lost report ID
  - item report ID
  - match candidate ID
  - verification answer

### Pickup Slots

- created by admin
- assigned by admin only after approval
- stored on `ClaimRequest`
- capacity and booking counts are enforced

### Handover

- admin-only
- available only for claims with assigned pickup slot
- completion updates:
  - claim -> `COMPLETED`
  - item -> `HANDED_OVER`
  - lost report -> `CLOSED`

---

## 8. Event-Driven Features

### Domain Events

- `LOST_REPORT_CREATED`
- `ITEM_REPORTED`
- `CLAIM_CREATED`
- `CLAIM_APPROVED`

### Queue Responsibilities

- matching jobs run in background
- notification jobs run in background
- queue worker logs processing steps

### Cache Usage

Redis cache is used for:

- `GET /items`
- `GET /matches/:lostReportId`

Behavior:

- first request: DB fetch
- later request: cache hit

---

## 9. Data Model Overview

Main collections in MongoDB:

- `Campus`
- `User`
- `Category`
- `Location`
- `ItemReport`
- `LostReport`
- `MatchCandidate`
- `ClaimRequest`
- `PickupSlot`
- `HandoverRecord`
- `Notification`

Main relationships:

- one `LostReport` can have many `MatchCandidate`
- one `ItemReport` can belong to many `MatchCandidate`
- one `ClaimRequest` links user + lost report + item report
- one `PickupSlot` can be assigned to many claims until capacity is reached

---

## 10. Repository Structure

```text
Lost And Found Campus Portal/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── pages/
│   │   │   └── admin/
│   │   ├── App.tsx
│   │   └── styles.css
│   └── package.json
├── prisma/
│   └── schema.prisma
├── src/
│   ├── config/
│   ├── middlewares/
│   ├── modules/
│   │   ├── auth/
│   │   ├── claim/
│   │   ├── handover/
│   │   ├── item/
│   │   ├── lost-report/
│   │   ├── matching/
│   │   ├── notification/
│   │   ├── slot/
│   │   └── user/
│   ├── scripts/
│   ├── services/
│   │   ├── api/
│   │   ├── cache/
│   │   └── worker/
│   ├── utils/
│   ├── app.ts
│   └── server.ts
├── .env.example
└── package.json
```

---

## 11. Key API Surface

### Auth

- `POST /api/v1/auth/send-magic-link`
- `GET /api/v1/auth/me`

### User Flow

- `POST /api/v1/lost-reports`
- `GET /api/v1/lost-reports`
- `GET /api/v1/matches/:lostReportId`
- `POST /api/v1/claims`
- `GET /api/v1/claims/:id`
- `GET /api/v1/notifications`

### Admin Flow

- `POST /api/v1/items`
- `GET /api/v1/items`
- `GET /api/v1/claims`
- `PATCH /api/v1/claims/:id/approve`
- `PATCH /api/v1/claims/:id/reject`
- `POST /api/v1/slots`
- `PATCH /api/v1/claims/:id/assign-slot`
- `POST /api/v1/handover`

---

## 12. UI Screenshots

Note: these are representative working screenshots captured during active development. The exact styling may vary slightly from the latest build, but the flow remains the same.

### Login Page

![Login Page](assets/screenshots/login-page.png)

### Report Lost Item

![Report Lost Item](assets/screenshots/report-lost-item.png)

### User Dashboard

![User Dashboard](assets/screenshots/user-dashboard.png)

### Admin Item Intake

![Admin Item Intake](assets/screenshots/admin-item-intake.png)

---

## 13. Demo Credentials

Use these demo accounts:

- Admin: `admin@campus.local`
- User: `student@campus.local`

Login method:

- open `/login`
- enter email
- click `Send Magic Link`

---

## 14. Startup Commands

### Backend API

```bash
npm run dev:api
```

### Worker

```bash
npm run dev:worker
```

### Frontend

```bash
npm run frontend:dev
```

### Build Checks

```bash
npm run build
npm run frontend:build
```

### Demo Data Reset

```bash
npm run seed:demo
```

---

## 15. Demo Script

### Short 5-7 Minute Demo

1. Start on the login page
2. Log in as student
3. Show dashboard and create a lost report
4. Show match results
5. Submit claim
6. Log out and switch to admin
7. Show admin claim review
8. Approve claim
9. Create a slot
10. Assign the slot
11. Switch back to user
12. Show claim status with slot details
13. Switch back to admin
14. Complete handover

### Suggested speaking points

- "The student can only claim from system-generated match results."
- "The admin controls both review and custody handover."
- "Matching runs asynchronously through a worker."
- "Redis is used for cache and queue infrastructure."
- "The workflow prevents users from bypassing admin approval."

---

## 16. Functional Highlights

### What is working

- working login flow
- role-based user/admin separation
- lost item reporting
- found item intake
- async matching
- stored match candidate retrieval
- claim creation from matches only
- admin review and approval
- admin slot creation and assignment
- user slot visibility
- final handover completion
- notifications
- cache-backed reads for items and matches

### Validation and protections

- protected routes require authentication
- admin routes require admin role
- claim state transitions are enforced
- slot assignment is admin-only
- capacity is checked before slot assignment
- handover is blocked until slot assignment exists

---

## 17. Testing Summary

The system was manually exercised against the live local stack with:

- MongoDB running
- Redis running
- API running
- worker running
- frontend running

The following live scenarios were verified:

- lost report with no item returns empty match list
- adding item later creates async match
- item first then lost report also creates async match
- claim submission succeeds only from a stored match
- user cannot approve claims
- user cannot assign slots
- admin approval works
- admin slot creation works
- admin slot assignment works
- user sees slot details
- handover completes and closes the report

---

## 18. Operational Notes

### Important runtime dependency

The worker must be running, otherwise async matching jobs will remain queued and match results may stay empty.

Start it with:

```bash
npm run dev:worker
```

### Frontend URL

Use:

- `http://localhost:3000`

### Backend URL

Use:

- `http://localhost:4000`

---

## 19. Conclusion

This project demonstrates a complete lost-and-found workflow with:

- student reporting
- admin-controlled custody
- async matching
- structured claim review
- controlled slot scheduling
- final audited handover

It is suitable for a technical demo because it shows both user-facing functionality and backend architectural depth.
