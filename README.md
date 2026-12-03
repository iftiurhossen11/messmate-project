# MessMate

MessMate is a multi-tenant mess, hostel and meal management application.

## Project structure

- `frontend/` - Next.js web application
- `backend/` - NestJS REST API
- `database/` - Database migrations, schema and seed files
- `docs/` - Project documentation
- `MessMate_Project_Proposal.docx` - Original project proposal
- `render.yaml` - Render Blueprint for the API and web app
- `.github/workflows/ci.yml` - GitHub Actions validation workflow

## Local development

Install dependencies and configure the local SQLite database:

```bash
npm install
```

On Windows, copy `.env.example` to `backend/.env`, then generate the Prisma client and apply migrations:

```powershell
Copy-Item .env.example backend\.env
npm run prisma:generate --workspace=backend
npm run prisma:deploy --workspace=backend
npm run dev
```

- Web: http://localhost:3000
- API: http://localhost:4000/api
- Health: http://localhost:4000/api/health

The development database is stored at `database/messmate.db`. It contains authentication, mess membership, daily meal counts, monthly meal charges, deposits, expenses, and audit history. Sessions use an HttpOnly cookie; keep `backend/.env` and the database file private.

Local development uses SQLite. Production uses a separate PostgreSQL Prisma schema and migration set under `backend/prisma/postgres/`; the Render build applies those migrations to the configured database. The frontend proxies `/api` requests through Next.js so the HttpOnly session cookie remains first-party.

## Available workflows

- Register an account, create a mess, log in, and end a session.
- Record daily lunch and dinner counts and save monthly member charges.
- Record deposits and shared expenses, then review the monthly balances.
- Download the monthly report as CSV or use **Save as PDF** to print it to a PDF file.
- Browse previous monthly reports and return to the current month.

## Free GitHub-connected deployment

GitHub Pages is static-only and cannot run the NestJS API or keep the database. This project is configured for automatic deploys from GitHub using a Render Blueprint, with Neon PostgreSQL for persistent data:

1. Push this repository to GitHub. Do not commit `.env` files, database files, API keys, or passwords.
2. Create a PostgreSQL project on [Neon](https://neon.com/). Copy its connection string; keep it private.
3. In [Render](https://render.com/), create a Blueprint from the GitHub repository and select the root `render.yaml`.
4. When prompted for environment values, enter:
   - API `DATABASE_URL`: the Neon connection string.
   - API `FRONTEND_URL`: the deployed web service origin, such as `https://messmate-web.onrender.com`.
   - Web `MESSMATE_API_URL`: the deployed API origin, such as `https://messmate-api.onrender.com` (origin only, without `/api`).
   Use the actual service URLs shown by Render if they differ from these examples.
5. Wait for both services to finish deploying, then open the web service URL and register the first account.

The Render Blueprint runs Prisma's PostgreSQL migrations during the API build and automatically deploys later GitHub pushes. The frontend uses a same-origin `/api` rewrite to the API service.

These are free-tier prototype settings, not production guarantees: free Render web services spin down after inactivity and can take about a minute to wake; Render's free service hours and bandwidth are limited. Neon Free also has usage limits and can scale to zero. Keep backups of important data and check current provider limits before relying on the app. Do not use the free setup for sensitive or business-critical data.

Member invitations, email verification, password recovery, and production-grade backups are not implemented.
