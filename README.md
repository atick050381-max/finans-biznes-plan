# Финанслық Анализ ҳәм Бизнес-План (Financial Analysis & Business Plan SPA)

Киши ҳәм орта бизнес ушын комплексли Full-Stack финанслық веб-қосымша.

**Live Demo:** https://finans-biznes-plan.vercel.app

## Имканиятлар / Features

- **4 интерактив модуль:**
  1. **Улыўма Финанслық Дашборд ҳәм Экспорт** — барлық KPI карточкалар, дәрамат/баланс диаграммалары, DSCR кредит төлем қәбилети ҳәм Excel (`.xlsx`), CSV, PDF экспорт орайы.
  2. **Бизнес-план ҳәм ROI генераторы** — Сап пайда (Net Profit), ROI %, Өзин-өзи ақлаў мүддети (Payback), Зыянсызлық ноқаты (Break-even) ҳәм 12 айлық сызықлы график.
  3. **Бухгалтериялық баланс (Balance Sheet)** — Активлер = Пассивлер реал ўақытта тексериў, Ағымдағы ликвидлик (Current Ratio) ҳәм Қаржылық ғәрезсизлик коэффициенти.
  4. **Кредит калькуляторы ҳәм төлем графиги** — Аннуитет / Дифференциал, жеңилликли дәўир (льготный период) ҳәм айлар бойынша толық төлем кестеси.
- **5 тил ҳәм әлипбе режими:** Қарақалпақша (Кирилл / Latın), O‘zbekcha (Lotin / Кирилл), Русский.
- **Валюта:** `UZS (Сўм)` ↔ `USD ($)` (Өзбекстан Орайлық банки `cbu.uz` курсы менен).
- **Full-Stack Бэкенд:** Express REST API + JWT авторизация + көп жойбарлар + есабат нусқалары тарийхы + **PostgreSQL / Turso / SQLite** қоллап-қуўатлаўы.

## Технологиялар / Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, Recharts, Lucide Icons, SheetJS (`xlsx`), jsPDF + html2canvas-pro
- **Backend:** Node.js, Express 5, `bcryptjs`, `jsonwebtoken`, `pg` (PostgreSQL), `@libsql/client` (Turso / SQLite)
- **Deployment:** Vercel (Static SPA + Serverless API `/api/index.js`)

## Локал иске түсириў / Local Setup

```bash
npm install
npm run dev
```

Production режими:

```bash
npm run build
npm start
```

## Орталық өзгериўшеңлери / Environment Variables

`.env.example` файлын `.env` ретинде көшириң ямаса Vercel Environment Variables бөлимине қосың:

- `JWT_SECRET` — JWT токенлери ушын қупыя гилт
- `POSTGRES_URL` (ямаса `DATABASE_URL`) — PostgreSQL (Neon / Supabase / Vercel Postgres) ушын
- `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` — Turso (libSQL) ушын
