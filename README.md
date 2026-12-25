# Mess Hisab Daily 2026-27

Daily mess (thali) accounting app for Om Infra Banetha. It tracks daily haazri, monthly bills, company dues, cash in hand and cook balance for December 2026 to December 2027.

## What You Need

- Node.js 20.9 or newer
- npm 10 or newer

No database and no `.env` file are needed. Data is saved in a JSON file on the server.

## Fresh Install

```bash
npm ci
npm run build
npm run start
```

Open [http://localhost:3000](http://localhost:3000).

For development with hot reload:

```bash
npm ci
npm run dev
```

## Data

- The app saves all data to `data/mess-hisab.json`. The folder is created on first run.
- On first run the app loads sample (demo) data.
- To start with real data, open **Setting** and use the reset button, or edit the data in the app. Sample data can be loaded again from **Setting → Demo load karein**.
- Back up your data from **Setting → JSON download**, and restore it with **JSON import**.
- `data/` is in `.gitignore`. Do not commit live mess data to Git.

## Main Screens

- **Dashboard**: month overview, thali trend, cash and dues.
- **Daily Haazri**: day-wise thali entry for each person.
- **Monthly Hisab**: rates, company payment, cook and ration figures, bill ledger.
- **Khane Wale**: add, edit and remove people (Company, Bahar, Sir Extra).
- **Setting**: company rate, opening cash, formulas, Excel/JSON export, import, reset and demo load.

## Excel Export

Open `/api/export` or click **Excel** in the top bar. The workbook has a Summary sheet, a Setting sheet, a Log sheet and one sheet per month.

## Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```
