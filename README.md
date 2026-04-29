# NexusSaaS - Multi-Tenant AI-Powered SaaS Platform

A production-ready multi-tenant SaaS platform built with Next.js 14, featuring authentication, organizations, role-based access control, and AI-powered workflows.

## Features

### Authentication & Multi-Tenancy
- [x] Email/password authentication with bcrypt
- [x] OAuth providers (Google, GitHub)
- [x] JWT session management
- [x] Organization creation and management
- [x] Member invitations and role assignment
- [x] Role-based access control (RBAC)

### Dashboard & Admin Tools
- [x] Organization overview dashboard
- [x] Member management interface
- [x] Settings management
- [x] Activity feed
- [x] Statistics cards

### API Design
- [x] RESTful API with versioning (/api/v1/*)
- [x] Request validation with Zod
- [x] Rate limiting
- [x] API key authentication
- [x] Webhook support

### AI-Powered Workflows
- [x] OpenAI GPT-4 integration
- [x] Streaming responses
- [x] Tool-calling system with registry
- [x] Automation pipelines
- [x] Pipeline execution history

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router), React 18, TypeScript |
| Backend | Node.js, Next.js API Routes |
| Database | PostgreSQL with Prisma ORM |
| Authentication | NextAuth.js v5 |
| AI | OpenAI API, Tool-calling pattern |
| Styling | Tailwind CSS, Radix UI |

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/9KMan/JOB-20260428075403-270deb
cd JOB-20260428075403-270deb
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Set up the database:
```bash
npm run db:generate
npm run db:push
npm run db:seed
```

5. Start the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## Project Structure

```
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── app/
│   │   ├── (auth)/           # Authentication pages
│   │   ├── (dashboard)/       # Dashboard pages
│   │   ├── api/              # API routes
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ui/               # UI components
│   │   ├── auth/             # Auth components
│   │   └── dashboard/        # Dashboard components
│   ├── lib/
│   │   ├── auth.ts           # NextAuth config
│   │   ├── db.ts             # Prisma client
│   │   ├── api/              # API utilities
│   │   └── ai/               # AI utilities
│   └── types/
│       └── index.ts          # TypeScript types
├── tests/
├── SPEC.md
└── package.json
```

## Environment Variables

```env
# Database
DATABASE_URL="postgresql://..."

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="..."

# OAuth (optional)
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
GITHUB_CLIENT_ID="..."
GITHUB_CLIENT_SECRET="..."

# OpenAI
OPENAI_API_KEY="..."
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/forgot-password` - Password reset
- `GET/POST /api/auth/[...nextauth]` - NextAuth handlers

### Organizations
- `GET /api/v1/organizations` - List user's organizations
- `POST /api/v1/organizations` - Create organization
- `GET/PATCH/DELETE /api/v1/organizations/[id]` - Manage organization

### Members
- `GET/POST /api/v1/organizations/[orgId]/members` - List/invite members
- `PATCH/DELETE /api/v1/organizations/[orgId]/members/[memberId]` - Manage member

### AI
- `POST /api/v1/ai/chat` - Chat with LLM
- `GET/POST /api/v1/organizations/[orgId]/pipelines` - List/create pipelines
- `POST /api/v1/ai/pipelines/[pipelineId]` - Execute pipeline

## License

MIT
