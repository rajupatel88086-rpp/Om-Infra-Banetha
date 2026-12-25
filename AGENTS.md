# Mess Hisab Daily 2026-27

## Getting Started

### Prerequisites
- Node.js 20.9+
- No database, no `.env` file

### Setup

1. Install dependencies: `npm ci`
2. Build: `npm run build`
3. Start production server: `npm run start`
4. Open http://localhost:3000

For development: `npm run dev`

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Production build
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Architecture

- Next.js 16 App Router, React 19, Tailwind CSS v4, lucide-react icons, recharts charts
- Excel export with exceljs
- State is a single JSON file at `data/mess-hisab.json` (gitignored)
- `src/app/api/state/route.ts`: GET/PUT app state
- `src/app/api/export/route.ts`: builds the Excel workbook
- `src/lib/calc.ts`: year/month calculation chain
- `src/lib/seed.ts`: demo data
- `src/components/`: AppShell, Dashboard, Haazri, Summary, People, Settings

## Key Modules
- **Dashboard**: month hero, thali trend, type split, year flow
- **Daily Haazri**: day-wise thali grid with keyboard navigation
- **Monthly Hisab**: rates, company payment, cook/ration, ledger, 13-month table
- **Khane Wale**: person list (Company, Bahar, Sir Extra)
- **Setting**: rates, opening cash, formula guide, Excel/JSON export, import, reset, demo load
