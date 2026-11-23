# MyGrowthDiary

**Personal Academic & Skill Development Management System**

MyGrowthDiary helps users track academic progress, skills and learning
topics, projects, research activities, and achievements in one place.

## Project team

- Salman Ahmed - Backend and Database
- Sneha Baidya Rumpa - Frontend and UI/UX

## Technology stack

- Frontend: React and JavaScript
- Backend: Node.js and Express
- Database: PostgreSQL and SQL
- Communication: REST API
- Optional AI integration: OpenAI API

## Project structure

- `docs/` - Project documentation and API contract
- `frontend/` - React application (in progress)
- `backend/` - Express REST API and PostgreSQL database code
  - `backend/db/schema.sql` - 10-table normalized PostgreSQL schema
  - `backend/db/seed.sql` - Starter seed data (no plain-text passwords/secrets)
  - `backend/src/server.js` - Express server implementing all Fixed API Contract routes
  - `backend/src/analytics.js` - Explainable SQL rules for health alerts, next steps, dashboard & reports
  - `backend/src/resetDb.js` - Automated database reset and seed script (`npm run db:reset`)
  - `backend/src/testApi.js` - Automated end-to-end API contract test suite (`npm test`)

## API contract

See [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md).

## Development approach

Both team members develop their assigned parts independently.
The frontend uses mock data until backend integration.

## Backend & Database Setup

1. **Create the PostgreSQL database (first time only):**
   ```cmd
   psql -U postgres -c "CREATE DATABASE mygrowthdiary;"