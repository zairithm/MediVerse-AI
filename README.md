# MediVerse

Check symptoms and keep a personal health record in one place: vitals, medicines, appointments, past symptom checks and an assistant that answers health questions with cited sources.

## Features

- **Symptom check**: urgency level (home care → emergency), likely causes, next steps and red flags. Emergency signs are screened with fixed rules first, so the AI can never downgrade them.
- **Ask a question**: chat with saved history, answers grounded with web search (Tavily).
- **Vitals**: blood pressure, heart rate, glucose, SpO₂ and weight, charted against the usual adult range.
- **Medicines**: schedule plus a daily "taken" checklist.
- **Appointments**: upcoming and past visits with notes.
- **Accounts**: real sign-up/sign-in, scrypt-hashed passwords, HTTP-only session cookies.
- Light and dark theme.

## Tech stack

- [TanStack Start](https://tanstack.com/start) (React 19, server functions) on Vite 8
- SQLite via Node's built-in `node:sqlite` (no native build step)
- Tailwind CSS v4, Radix UI, Recharts
- [AI SDK](https://ai-sdk.dev) + Groq (GPT-OSS 120B by default, override with `GROQ_MODEL`), Tavily search

## Getting started

Needs **Node.js 22.13+** (Node 24 recommended).

```sh
npm install
cp .env.example .env   # add your GROQ_API_KEY
npm run dev
```

Open http://localhost:3000. The database is created at `data/mediverse.db` on first run, with a demo account:

- Email `demo@mediverse.ai`, password `demo1234` (or click "Open the demo account" on the sign-in page)

Without `GROQ_API_KEY`, everything works except AI answers; symptom checks still run the rule-based emergency screening.

## Project layout

```
src/
  server/            server-only code (never shipped to the browser)
    db.server.ts       schema, connection, demo seed
    auth.server.ts     sessions, cookies, rate limiting
    ai.server.ts       assistant + symptom check, red-flag rules
  lib/*.functions.ts API (TanStack server functions) called from the UI
  routes/            pages; /app/* is the signed-in area
  components/        site, app and health UI
```

## Environment variables

| Name | Required | Purpose |
|---|---|---|
| `GROQ_API_KEY` | for AI | Model for answers and symptom analysis |
| `TAVILY_API_KEY` | no | Web search and cited sources |
| `DATABASE_PATH` | no | SQLite file location (default `data/mediverse.db`) |

## Deploy (Render, free plan)

1. Push the repo to GitHub (include `package-lock.json` and `.npmrc`).
2. On Render: **New → Blueprint**, pick the repo. `render.yaml` sets everything up.
3. In the service's **Environment** tab, add `GROQ_API_KEY` (and optionally `TAVILY_API_KEY`). The `.env` file is not uploaded.

Things to know on the free plan:

- The service sleeps after ~15 minutes without visits. The first visit after that takes about a minute.
- There's no persistent disk, so the database resets when the service restarts or redeploys. The demo account is re-created automatically. For permanent data, use a paid instance with a disk and set `DATABASE_PATH` to a file on it.

## Run on a laptop (college LAN)

```sh
npm install
npm run build
node start.mjs        # http://localhost:3000, or http://<laptop-ip>:3000 on the same Wi-Fi
```

Put your keys in `.env` first. Login works over plain http.

## Disclaimer

MediVerse provides general health information. It does not diagnose or prescribe. In an emergency in India, call 112.

## License

MIT
