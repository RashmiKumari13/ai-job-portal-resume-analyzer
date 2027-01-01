# CareerPilot AI — Architecture & API Documentation

## Overview

CareerPilot AI is a full-stack **MERN + TypeScript** monorepo implementing an AI-powered job portal and resume intelligence platform with three server-enforced roles:

- **Job Seeker (`job_seeker`)**: Upload PDF/DOCX resumes, run deterministic ATS scoring (+ optional Gemini AI summary), browse and filter jobs, view smart job matches, bookmark jobs, and track applications & interview invitations.
- **Recruiter (`recruiter`)**: Create/edit/manage job listings, view applicants ranked by match score, download resumes, shortlist/reject candidates, and send interview invitations.
- **Admin (`admin`)**: Monitor platform KPIs and 7-day activity trends, manage user accounts (suspend/activate), and moderate job postings.

```mermaid
flowchart LR
    Client["React + Vite + TypeScript Client"] -->|"REST JSON / JWT"| API["Express.js + TypeScript Server"]
    API --> Auth["RBAC & Zod Validation"]
    API --> Parser["Resume Parser (pdf-parse + mammoth)"]
    API --> ATS["Deterministic ATS Engine"]
    ATS -. "Optional GEMINI_API_KEY" .-> Gemini["Gemini REST API"]
    API --> DB["MongoDB (Atlas / Local / In-Memory Fallback)"]
```

## Monorepo Structure

- `shared/` (`@careerpilot/shared`): Shared TypeScript DTOs, enums, role/status constants, and curated skill taxonomy.
- `server/` (`@careerpilot/server`): Express API, Mongoose models, auth/RBAC middleware, Multer file upload validation, resume parser, deterministic ATS scoring engine, job matching algorithm, optional Gemini enhancer, demo seeder, and Vitest + Supertest suite.
- `client/` (`@careerpilot/client`): React 18 SPA with Tailwind CSS, dark mode toggle, Lucide icons, Recharts analytics dashboards, and reusable SaaS UI primitives.

## Database Collections

| Collection | Purpose | Key Indexes |
| --- | --- | --- |
| `users` | Accounts, hashed passwords, roles, profiles | `email` (unique), `role`, `isActive` |
| `resumes` | Uploaded resume metadata, extracted text, parsed data | `userId`, `isPrimary` |
| `jobs` | Job postings, skills, salary, moderation status | text index on title/company/description/skills/location |
| `applications` | Job applications, match score, status history, interview details | `(jobId, applicantId)` (unique) |
| `savedjobs` | Bookmarked jobs | `(userId, jobId)` (unique) |
| `resumeanalyses` | ATS overall score, 5-axis breakdown, matched/missing skills, suggestions | `userId`, `resumeId` |
| `notifications` | In-app notifications for status updates, interviews, analyses | `userId`, `read` |

## Deterministic ATS Scoring Engine

Core analysis requires **no paid AI API key**:

| Dimension | Targeted Weight | General Weight | What It Measures |
| --- | --- | --- | --- |
| Skills Match | 34% | 25% | Canonical skill overlap against target job or general breadth |
| Keyword Alignment | 24% | 17% | High-signal keyword coverage |
| Section Completeness | 16% | 23% | Detection of Summary, Experience, Education, Skills, Projects, Certifications |
| Formatting & Contact | 13% | 18% | Email/phone/links presence, ideal word count (280–950), bullet structure |
| Impact & Action Verbs | 13% | 17% | Strong action verbs and quantified metrics (`%`, `$`, counts) |

When `GEMINI_API_KEY` is configured in `.env`, the server calls Gemini to produce an executive coaching summary while keeping the numeric score deterministic.

## Server-Enforced RBAC Matrix

| Endpoint Group | Public | Job Seeker | Recruiter | Admin |
| --- | --- | --- | --- | --- |
| `GET /api/jobs`, `GET /api/jobs/:id` | Yes | Yes (+ match score) | Yes | Yes |
| `POST /api/resumes/*`, `GET /api/matches` | No | Yes | No (403) | No (403) |
| `POST /api/applications`, `GET /api/applications/my` | No | Yes | No (403) | No (403) |
| `POST/PATCH/DELETE /api/jobs` | No | No (403) | Yes (own jobs) | Yes |
| `/api/recruiter/*` | No | No (403) | Yes (own jobs) | Yes |
| `/api/admin/*` | No | No (403) | No (403) | Yes |

## Security Practices

- Password hashing via `bcryptjs` (salt rounds: 12 on register/update).
- Signed JWT bearer authentication (`JWT_SECRET`).
- Strict role validation on every protected route; self-registration as `admin` is blocked at schema and controller level.
- Request payload validation with `zod`.
- File upload allowlist (`.pdf`, `.docx`), randomized filenames, and 5 MB max file size via `multer`.
- HTTP hardening headers via `helmet` and auth rate limiting via `express-rate-limit`.
