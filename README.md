# Lost And Found Campus Portal

A comprehensive digital solution for managing lost and found items within a university campus environment.

## Features

- **User Dashboard**: Report lost items and track claims.
- **Admin Dashboard**: Manage found items, verify claims, and schedule handovers.
- **Matching Algorithm**: Intelligent matching of found items with lost reports.
- **Real-time Notifications**: Notify users when their lost items are found.
- **Slot Management**: Automated scheduling for item collection.

## Tech Stack

- **Frontend**: React (Vite), TypeScript, Vanilla CSS.
- **Backend**: Node.js, Express, TypeScript.
- **Database**: PostgreSQL (Prisma ORM).
- **Caching & Queues**: Redis (BullMQ).

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL
- Redis

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   cd frontend && npm install
   ```
3. Set up environment variables:
   Copy `.env.example` to `.env` and fill in the details.

4. Run migrations:
   ```bash
   npx prisma migrate dev
   ```

5. Start the development server:
   ```bash
   npm run dev
   ```

## Documentation

See the [docs](docs/) directory for detailed guides and demo instructions.
