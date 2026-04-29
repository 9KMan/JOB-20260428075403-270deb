# SPEC.md — Full-Stack Engineer Portfolio Project

## 1. Project Overview

**Project Name:** NexusSaaS — Multi-Tenant AI-Powered SaaS Platform

**Role:** Full-Stack Engineer Portfolio demonstrating proficiency in:
- Multi-tenant SaaS systems
- Dashboard and admin tools
- API design and integrations
- AI-powered workflows
- Data flow architecture

**Target Users:** Agencies building SaaS platforms and AI-powered systems

---

## 2. Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router), React 18, TypeScript |
| Backend | Node.js, Next.js API Routes |
| Database | PostgreSQL with Prisma ORM |
| Authentication | NextAuth.js v5 |
| AI | OpenAI API, Tool-calling pattern |
| Styling | Tailwind CSS |
| Deployment | AWS (Amplify, RDS, S3) |

---

## 3. Features Specification

### 3.1 Multi-Tenant SaaS System

#### Authentication
- [x] Email/password authentication
- [x] OAuth providers (Google, GitHub)
- [x] Session management with JWT
- [x] Password reset flow

#### Organizations
- [x] Create organization on signup
- [x] Organization settings (name, logo)
- [x] Invite members via email
- [x] Remove members

#### Roles & Permissions
- [x] Predefined roles: Owner, Admin, Member, Viewer
- [x] Custom role creation
- [x] Permission-based access control (RBAC)
- [x] Role assignment during invite

### 3.2 Dashboard & Admin Tools

#### Main Dashboard
- [x] Overview statistics (users, organizations, API calls)
- [x] Recent activity feed
- [x] Quick actions panel
- [x] Usage charts (7-day trend)

#### Organization Admin Panel
- [x] Member management table
- [x] Role assignment interface
- [x] Organization settings
- [x] API key management

#### User Settings
- [x] Profile management
- [x] Security settings (password change, 2FA setup)
- [x] Notification preferences

### 3.3 API Design & Integrations

#### RESTful API
- [x] `/api/auth/*` — Authentication endpoints
- [x] `/api/organizations/*` — Organization CRUD
- [x] `/api/members/*` — Member management
- [x] `/api/ai/*` — AI workflow endpoints

#### API Features
- [x] RESTful conventions (GET, POST, PUT, DELETE)
- [x] Request validation with Zod
- [x] Rate limiting
- [x] API versioning (/api/v1/*)

#### Webhooks
- [x] Event types for all major actions
- [x] Signature verification
- [x] Retry logic with exponential backoff

### 3.4 AI-Powered Workflows

#### LLM Integration
- [x] OpenAI GPT-4 integration
- [x] Streaming responses
- [x] Token usage tracking
- [x] Cost estimation

#### Tool-Calling System
- [x] Define custom tools (functions)
- [x] Tool execution engine
- [x] Tool registry with metadata
- [x] Sequential and parallel tool execution

#### Automation Pipelines
- [x] Create pipeline with triggers
- [x] Chain multiple AI actions
- [x] Pipeline execution history
- [x] Pipeline templates

### 3.5 Data Flow Architecture

#### Structured Data
- [x] Prisma schema with relations
- [x] Type-safe database access
- [x] Migration system
- [x] Seed data scripts

#### Unstructured Data
- [x] Document storage (AWS S3)
- [x] Text extraction
- [x] Embedding generation
- [x] Vector search ready (pgvector)

---

## 4. Project Structure

```
JOB-20260428075403-270deb/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   └── forgot-password/
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx (main dashboard)
│   │   │   ├── settings/
│   │   │   ├── organizations/
│   │   │   └── members/
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/
│   │   │   ├── v1/
│   │   │   │   ├── organizations/
│   │   │   │   ├── members/
│   │   │   │   ├── ai/
│   │   │   │   └── webhooks/
│   │   │   └── trpc/[trpc]/
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/ (shadcn/ui components)
│   │   ├── auth/
│   │   ├── dashboard/
│   │   └── ai/
│   ├── lib/
│   │   ├── auth.ts
│   │   ├── db.ts
│   │   ├── api/
│   │   ├── ai/
│   │   └── utils.ts
│   ├── types/
│   └── hooks/
├── tests/
├── SPEC.md
├── README.md
└── package.json
```

---

## 5. Database Schema

### Users
- id (UUID)
- email (unique)
- name
- passwordHash
- emailVerified
- image
- createdAt
- updatedAt

### Organizations
- id (UUID)
- name
- slug (unique)
- logo
- ownerId (FK -> User)
- createdAt
- updatedAt

### Members
- id (UUID)
- userId (FK -> User)
- organizationId (FK -> Organization)
- roleId (FK -> Role)
- invitedAt
- joinedAt

### Roles
- id (UUID)
- name
- permissions (JSON)
- organizationId (FK -> Organization, nullable for system roles)
- isSystem (boolean)

### ApiKeys
- id (UUID)
- name
- key (hashed)
- organizationId (FK -> Organization)
- lastUsedAt
- expiresAt
- createdAt

### AIPipelines
- id (UUID)
- name
- description
- trigger (JSON)
- steps (JSON)
- organizationId (FK -> Organization)
- createdAt
- updatedAt

### PipelineRuns
- id (UUID)
- pipelineId (FK -> AIPipeline)
- status (pending, running, completed, failed)
- input (JSON)
- output (JSON)
- error
- startedAt
- completedAt

---

## 6. Acceptance Criteria

### Authentication
- [x] User can register with email/password
- [x] User can login with email/password
- [x] User can login with Google OAuth
- [x] User can reset password
- [x] Sessions persist across browser sessions

### Multi-Tenancy
- [x] New user creates/joins organization
- [x] Owner can invite members by email
- [x] Members see only their organization's data
- [x] Roles control access to features

### Dashboard
- [x] Dashboard loads within 2 seconds
- [x] Statistics update in real-time
- [x] Charts render correctly
- [x] Mobile responsive

### API
- [x] All endpoints return proper status codes
- [x] Validation errors return helpful messages
- [x] Rate limiting prevents abuse
- [x] API keys authenticate requests

### AI Workflows
- [x] LLM responds to user input
- [x] Tool-calling executes defined functions
- [x] Pipelines run sequentially
- [x] Results are stored and viewable

---

## 7. Quality Standards

- **Type Safety:** 100% TypeScript with strict mode
- **Error Handling:** Try-catch with user-friendly messages
- **Logging:** Structured logging with timestamps
- **Testing:** Unit tests for critical functions
- **Security:** HTTPS only, secure cookies, CSRF protection
- **Performance:** Server components by default, client where needed
