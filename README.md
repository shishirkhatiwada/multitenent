# eCommerce SaaS Platform

A multi-tenant eCommerce SaaS platform similar to Shopify/Blanxer, enabling users to create and manage their own online stores with subdomain-based multi-tenancy.

## Project Structure

```
ecommerce-saas-platform/
├── backend/          # Express.js API server
├── frontend/         # Next.js 15 application
└── .kiro/           # Kiro specs and documentation
```

## Tech Stack

### Backend
- Express.js (Node.js)
- TypeScript
- Prisma (PostgreSQL ORM)
- Mongoose (MongoDB ODM)
- JWT Authentication
- Jest + fast-check (Testing)

### Frontend
- Next.js 15 (App Router)
- React 18
- TypeScript
- Tailwind CSS + ShadCN UI
- Zustand (State Management)
- React Hook Form + Zod

### Databases
- PostgreSQL: Core SaaS data
- MongoDB: Logs, analytics, sessions

### External Services
- Cloudinary: File storage
- Stripe: Payments & subscriptions
- Khalti/eSewa: Regional payments
- Groq API: AI features

## Getting Started

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- MongoDB 6+
- npm or yarn

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd ecommerce-saas-platform
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables

Backend:
```bash
cd backend
cp .env.example .env
# Edit .env with your configuration
```

Frontend:
```bash
cd frontend
cp .env.example .env.local
# Edit .env.local with your configuration
```

4. Set up databases

```bash
cd backend
npm run prisma:generate
npm run prisma:migrate
```

5. Run development servers

From root directory:
```bash
npm run dev
```

Or individually:
```bash
# Backend (runs on port 5000)
npm run dev:backend

# Frontend (runs on port 3000)
npm run dev:frontend
```

## Development

### Available Scripts

Root level:
- `npm run dev` - Run both backend and frontend
- `npm run build` - Build both projects
- `npm run test` - Run tests in all workspaces
- `npm run lint` - Lint all workspaces
- `npm run format` - Format code with Prettier

Backend:
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run test` - Run tests
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio

Frontend:
- `npm run dev` - Start Next.js dev server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Architecture

The platform uses subdomain-based multi-tenancy where each store gets a unique subdomain (e.g., `store-name.myapp.com`). All data is isolated by `storeId` with automatic tenant filtering at the middleware level.

See `.kiro/specs/ecommerce-saas-platform/design.md` for detailed architecture documentation.

## License

Private - All rights reserved
