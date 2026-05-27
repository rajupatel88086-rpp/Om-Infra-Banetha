# RTR - Business Operations Platform

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database

### Setup

1. Configure database in `.env`:
   ```
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/rtr_app?schema=public"
   JWT_SECRET="your-secret-key"
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Push schema to database:
   ```
   npm run db:push
   ```

4. Seed initial data:
   ```
   npm run db:seed
   ```

5. Run development server:
   ```
   npm run dev
   ```

### Default Users (after seeding)
| Email | Password | Role |
|-------|----------|------|
| admin@rtr.com | admin123 | ADMIN |
| manager@rtr.com | admin123 | MANAGER |
| operator@rtr.com | admin123 | OPERATOR |
| viewer@rtr.com | admin123 | VIEWER |

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Production build
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run db:push` - Push Prisma schema to database
- `npm run db:migrate` - Run Prisma migrations
- `npm run db:seed` - Seed database
- `npm run db:studio` - Open Prisma Studio

## Architecture

### Frontend (Next.js 16 App Router)
- Pages: Login, Dashboard, Work Orders, Purchase Orders, Letters, Reports, Profile, Admin, Audit Logs
- UI: Tailwind CSS v4, lucide-react icons
- State: React Context (AuthContext)

### Backend (Next.js API Routes)
- Auth: JWT with httpOnly cookies
- Database: Prisma ORM with PostgreSQL
- Audit: Automatic logging for all CRUD operations

### Key Modules
- **Work Orders**: Create, edit, submit, approve, complete with line items and auto-calculations
- **Purchase Orders**: Vendor management, line items, approval workflow
- **Letters**: Document creation with WYSIWYG-like editing
- **Dashboard**: KPI cards, charts, recent activity, quick actions
- **Reports**: CSV export for all document types
- **Admin**: User management with role-based access
- **Audit Logs**: Comprehensive activity tracking
