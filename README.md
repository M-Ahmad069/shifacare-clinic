# ShifaCare — AI Clinic Booking Assistant

A small clinic appointment system for **ShifaCare Family Clinic, Islamabad** with an AI chat assistant.
Patients type requests in plain English or Roman Urdu ("parson busy hoon, Friday kar do"); the assistant
understands the request, checks the real schedule in the database, shows a confirmation card, and only
changes anything after the patient presses **Confirm**. Reception sees every appointment and every change.

- **Live demo:** https://shifacare-clinic-flax.vercel.app
- **Demo video:** Google Drive link in the submission · backup copy: [docs/ShifaCare-Demo-Elaviqo-4K.mp4](docs/ShifaCare-Demo-Elaviqo-4K.mp4) (4K, 2:12, recorded on the live site)
- **Team:** Elaviqo — Muhammad Ahmad (team lead), Nibras · COMSATS University Islamabad, Vehari Campus · Infinity Hack '26
- **Demo guide / how it works (for judges):** [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) · **Slides:** [docs/ShifaCare-Elaviqo.pptx](docs/ShifaCare-Elaviqo.pptx)

## Demo logins (password for all: `Demo123!`)

| Email | Role |
|---|---|
| reception@shifacare.example | Reception (admin) |
| bilal@shifacare.example | Patient — Bilal Hassan |
| usama@shifacare.example | Patient — Usama Tariq |
| rabia@shifacare.example | Patient — Rabia Anwar |
| hira@shifacare.example | Patient — Hira Siddiqui |
| nadia@ / kashif@ / amna@shifacare.example | Doctors (own schedule) |

The clinic date is fixed to **Tuesday 15 December 2026, 09:00 (Asia/Karachi)** via `CLINIC_TODAY` / `CLINIC_TIME`.

## Features

- Login/logout with the demo accounts (no signup); role-based screens.
- **Patient:** chat assistant + "My appointments" panel that refreshes right after a change; clinic date always visible.
- Live progress messages while the assistant works ("Checking Dr. Nadia's availability on Friday 18 December…").
- **Confirmation before any change:** the AI can only *propose*; the Confirm button calls the backend directly. Cancel / "no" changes nothing. Typed "yes / haan / ji" also confirms.
- **No double booking:** a partial unique index `UNIQUE(doctor_id, start_at) WHERE status='BOOKED'` plus re-validation inside a transaction; the nearest free slots are offered as clickable chips.
- Rules enforced in code: working days and hours, 30-minute slots, last slot 30 minutes before closing, closed on weekends, not in the past.
- Edge cases: clinic closed, doctor not working that day, emergencies (tells the patient to call 1122, no booking), privacy / prompt-injection refusal (only the patient's own data is ever loaded).
- Roman Urdu requests; relative dates (kal, parson, Friday, next Monday) resolved from the clinic date.
- **Reception:** all appointments with filters by doctor and date, change history ("Rescheduled from Thu 17 Dec 11:00 to Fri 18 Dec 11:00 by patient"), auto-refresh, and **Reset demo data**.
- **Doctor screen** (bonus): the doctor's own schedule.
- Conversation memory stored in the database (follow-ups like "11:30 is fine" work); data survives refresh.

## Stack

Next.js 16 (App Router, TypeScript, Tailwind) on Vercel · PostgreSQL (Neon) via `postgres` · Vercel AI SDK with tool calling
(Vercel AI Gateway or any OpenAI-compatible API such as OpenRouter, Groq or Gemini) · JWT session cookie (`jose`) + bcrypt.

## How it works

```
Patient message ─► deterministic checks (emergency, privacy, yes/no to an open proposal)
                └► AI with tools: list_doctors · get_my_appointments · get_available_slots · propose_change
                        (every tool uses the logged-in patient from the session, never a name from the AI)
propose_change ─► backend validates ─► stores a PENDING action ─► confirmation card
Confirm button ─► POST /api/pending/:id/confirm ─► re-validate + write in one transaction + change log
```

The AI only understands the request and decides what to do; availability checks, double-booking prevention
and saving are done by `src/lib/clinic.ts` and the database.

## Setup

```bash
npm install
cp .env.example .env.local          # fill in the values
node --env-file=.env.local scripts/db-setup.mjs   # creates the schema and loads the seed data
npm run dev
```

Tests (use the real database and reset the demo data):

```bash
npx tsx --env-file=.env.local scripts/smoke.mts      # backend rules: reschedule, double booking, race, edge cases
npx tsx --env-file=.env.local scripts/chat-eval.mts  # judge scenarios through the AI agent (uses AI quota)
npx tsx --env-file=.env.local scripts/urdu-eval.mts  # Roman Urdu scenarios
```

## Environment variables

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string (pooled) |
| `DATABASE_URL_DIRECT` | Optional direct connection, used by `scripts/db-setup.mjs` |
| `SESSION_SECRET` | Secret for signing login cookies |
| `CLINIC_TODAY`, `CLINIC_TIME` | Fixed clinic date/time (`2026-12-15`, `09:00`) |
| `AI_GATEWAY_API_KEY` | Vercel AI Gateway key (only used when no `AI_API_KEY` is set) |
| `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` | Primary provider (live: Groq `openai/gpt-oss-120b`) |
| `AI_FALLBACK_*` … `AI_FALLBACK6_*` | Fallback chain (`_BASE_URL`, `_API_KEY`, `_MODEL`), tried instantly on an error or rate limit (live: Gemini `gemini-3.5-flash` → `gemini-3-flash-preview` → `gemini-3.5-flash-lite`) |
| `AI_REASONING_EFFORT` | Reasoning effort sent to OpenAI-compatible providers (default `low`) |

## Known limitations

- The clinic date is fixed for the demo; there is no real clock.
- One open proposal per patient: a new proposal replaces the previous unconfirmed one.
- No public holidays calendar (only weekends are closed).
- Free AI tiers have small daily quotas (Groq ~100 requests/day per key); the app fails over instantly through the provider chain, and if every provider fails the chat shows a clear error and nothing is changed.
- Sessions are stateless signed cookies (7 days); logout clears the cookie but does not revoke a copied token.
- QA report: [qa/REPORT.md](qa/REPORT.md).
