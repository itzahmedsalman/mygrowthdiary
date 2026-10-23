
# MyGrowthDiary API Contract

**Project:** MyGrowthDiary  
**Frontend owner:** Sneha Baidya Rumpa  
**Backend/database owner:** Salman Ahmed  
**Status:** Initial agreement — both members should review it.

## 1. Purpose

This document defines how the React frontend and Node.js/Express
backend exchange data.

Both members must use the same endpoint names and JSON field names.
The frontend can use mock data until the real backend is ready.

## 2. General rules

- API base URL during local development: `http://localhost:5000/api`
- Data format: JSON.
- Dates and timestamps: ISO 8601 strings, for example
  `2026-10-23T12:00:00Z`.
- Progress percentages: numbers from 0 to 100.
- IDs: strings in API responses.
- Missing or invalid data must produce a clear error.
- Never commit passwords, tokens, or API keys to GitHub.

## 3. Standard error format

Example:

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "CGPA must be between 0 and 4."
  }
}

## 4. Endpoints

### Health

GET /api/health

Example response:

{
  "status": "ok"
}

### Authentication

POST /api/auth/register

Request:
{
  "name": "Salman Ahmed",
  "email": "salman@example.com",
  "password": "example-only-not-a-real-password"
}

Successful response:
{
  "user": {
    "id": "user-1",
    "name": "Salman Ahmed",
    "email": "salman@example.com"
  }
}

POST /api/auth/login

Request:
{
  "email": "salman@example.com",
  "password": "example-only-not-a-real-password"
}

Successful response:
{
  "user": {
    "id": "user-1",
    "name": "Salman Ahmed",
    "email": "salman@example.com"
  },
  "token": "example-token"
}

Authentication details and token handling must be agreed before real login is implemented. Passwords must be securely hashed by the backend and never returned.

### Dashboard

GET /api/dashboard

Example response:

{
  "academic": {
    "currentCGPA": 3.48,
    "maximumCGPA": 4.0,
    "currentSemester": 6,
    "totalSemesters": 12,
    "semesterRecords": [
      {"semester": 1, "cgpa": 2.5},
      {"semester": 2, "cgpa": 2.7}
    ]
  },
  "skillsSummary": {
    "activeCount": 6
  },
  "projectsSummary": {
    "ongoingCount": 2
  },
  "researchSummary": {
    "activeCount": 1
  },
  "achievementsSummary": {
    "thisSemester": 3
  },
  "attentionItems": [],
  "nextSteps": [],
  "recentActivity": [],
  "timeline": []
}

These values are illustrative mock data, not actual user records.

### Academic records

GET /api/academic-records

POST /api/academic-records

Record shape:

{
  "id": "academic-1",
  "semester": 6,
  "cgpa": 3.48,
  "recordedAt": "2026-10-23T12:00:00Z"
}

CGPA must be between 0 and 4.0.

### Skills and learning topics

GET /api/skills

POST /api/skills

Record shape:

{
  "id": "skill-1",
  "name": "C++",
  "status": "in_progress",
  "progressPercent": 75,
  "lastActivityAt": "2026-10-16T12:00:00Z",
  "topics": []
}

Suggested status values: not_started, in_progress, completed, paused.

### Projects

GET /api/projects

POST /api/projects

Record shape:

{
  "id": "project-1",
  "name": "Project 1",
  "status": "in_progress",
  "lastProgressAt": "2026-10-20T12:00:00Z",
  "milestones": []
}

### Research

GET /api/research

POST /api/research

Record shape:

{
  "id": "research-1",
  "title": "Research proposal",
  "status": "in_progress",
  "lastActivityAt": "2026-10-20T12:00:00Z",
  "milestones": []
}

### Achievements

GET /api/achievements

POST /api/achievements

Record shape:

{
  "id": "achievement-1",
  "title": "University coding competition",
  "date": "2026-10-20",
  "description": "Participated in the competition."
}

### Development health

GET /api/health-check

Example item:

{
  "id": "health-1",
  "category": "skill",
  "title": "C++ has been inactive for 7 days",
  "detail": "No recent learning activity was recorded.",
  "severity": "warning",
  "suggestedAction": "Continue C++ learning"
}

Health alerts must be based on recorded dates and documented rules.

### Reports

GET /api/reports/summary

Example response:

{
  "generatedAt": "2026-10-23T12:00:00Z",
  "highlights": [],
  "risks": [],
  "suggestions": []
}

### Next steps

GET /api/next-steps

Example item:

{
  "id": "next-1",
  "title": "Continue C++ learning",
  "reason": "Three topics remain incomplete.",
  "actionLabel": "Continue",
  "targetType": "skill",
  "targetId": "skill-1"
}

### AI Development Assistant

POST /api/assistant/message

Request:

{
  "message": "What should I focus on this week?"
}

Response:

{
  "answer": "Continue the learning topics you left incomplete.",
  "relatedItems": []
}

The assistant must not invent facts about the user's records. If AI integration is unavailable, a rule-based fallback may be used.

## 5. Frontend and backend responsibilities

Frontend (Sneha):
- Build pages and components using mock JSON data.
- Use the field names and response structures defined here.
- Keep API calls in a separate service layer so mock data can later be replaced by HTTP requests.

Backend (Salman):
- Implement the agreed endpoints using Express and PostgreSQL.
- Validate inputs and return the agreed response shapes.
- Add database queries and tests.
- Document how to run the backend locally.

## 6. Change process

If either member needs to change a field or endpoint:
1. Discuss the proposed change.
2. Record it in a GitHub issue or pull request.
3. Both members agree on the change.
4. Update this document.
5. Update mock data or backend code as needed.

## 7. Integration rule

Neither member needs to wait for the other's implementation.
Sneha uses mock data; Salman tests the backend independently.
Integration happens after both sides are ready.
