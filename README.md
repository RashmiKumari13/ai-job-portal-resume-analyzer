# CareerPilot AI — Job Portal & Resume Intelligence Platform

A portfolio-ready full-stack **MERN + TypeScript** application featuring AI-powered resume parsing, a deterministic **ATS scoring engine** (works with zero paid AI API keys!), smart job matching, application tracking, a Recruiter Hub, and an Admin Analytics Dashboard.

## Tech Stack

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Lucide React, Recharts (Inter font + dark mode)
- **Backend**: Node.js, Express.js, TypeScript, Mongoose, JWT, bcryptjs, Multer, Zod
- **Resume Intelligence**: `pdf-parse` + `mammoth` + deterministic ATS engine + optional Gemini API enhancer
- **Database**: MongoDB Atlas or local MongoDB (with automatic embedded in-memory MongoDB fallback for zero-setup dev & testing)
- **Testing**: Vitest + Supertest

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js LTS (v18+)
- npm
- Git
- MongoDB Atlas URI *(optional — if left blank, the app runs seamlessly with an embedded in-memory MongoDB instance pre-loaded with demo data!)*

### 2. Configure Environment
Copy `.env.example` to `.env`:
```powershell
Copy-Item .env.example .env
```
To connect MongoDB Atlas, update `MONGODB_URI` and `JWT_SECRET` in `.env`. Never commit `.env` or real credentials to Git.

### 3. Install Dependencies
```powershell
npm install
```

### 4. Start Development Servers
```powershell
npm run dev
```
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000 (health check: http://localhost:5000/api/health)

### 5. Build & Test
```powershell
npm run build
npm run test
npm run typecheck
```

## Demo Accounts

When the database starts empty with `SEED_DEMO_DATA=true` (or in-memory mode), realistic sample data is seeded automatically. All demo accounts use password `Password123!`:

| Role | Email | Capabilities |
| --- | --- | --- |
| **Job Seeker** | `demo@careerpilot.ai` | Upload resumes, run ATS scans, smart job matches, apply & track |
| **Recruiter** | `recruiter@careerpilot.ai` | Post/edit jobs, review applicants, shortlist & send interview invites |
| **Admin** | `admin@careerpilot.ai` | Platform analytics, user management, job moderation |

To re-run seeding manually against a configured `MONGODB_URI`:
```powershell
npm run seed
```

## Optional Gemini AI Enhancement

The core ATS analyzer runs **100% locally and deterministically** with zero API costs. To enable optional AI-written coaching summaries, add your key to `.env`:
```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.0-flash
```

## Documentation

See [`docs/architecture.md`](./docs/architecture.md) for the system diagram, database schema, ATS scoring weights, and RBAC matrix.
