# CodeArena

A full-stack competitive programming platform built with **React + Vite + TypeScript + Tailwind CSS**, **Monaco Editor**, **Recharts**, **Node.js + Express**, **Firebase Authentication & Cloud Firestore**, and a **self-contained backend validation engine** (with optional isolated Judge0 runtime support).

---

## Features

- **Landing Page** — Branded dark developer interface with geometric CodeArena logo, code preview, and feature highlights.
- **Authentication** — Email/password registration & login, Google sign-in, session persistence, protected routes, and clearly labelled Demo Mode when Firebase keys are unset.
- **Dashboard** — Problems solved, Easy/Medium/Hard breakdown, daily streak, Recharts 14-day activity & topic coverage charts, recent submissions, and recommended problems.
- **Problems Library** — 23 curated problems across Arrays, Strings, Sorting, Searching, Mathematics, and Dynamic Programming with search, difficulty/topic/status filters, and bookmarking.
- **Coding Workspace** — Resizable split pane (desktop) and `Problem` / `Code Editor` tab switcher (tablet/mobile), Monaco Editor with custom dark theme, language availability indicators, custom stdin toggle, `Run` & `Submit`, passed/failed/total counts, syntax & error output, reset code, and per-problem submission history.
- **Global Leaderboard** — Top-3 podium cards, searchable rankings table, difficulty breakdown, acceptance rate, streaks, and points.
- **User Profile** — Editable display name, bio, country, GitHub, solved & bookmarked problems, and full submission history.

---

## Validation Architecture (Self-Contained, Zero Paid APIs)

All validation logic lives under `backend/src/validation/` in focused, testable modules:

```
backend/src/validation/
├── testCases.ts         # Sample vs hidden selection & strict hidden-data stripping
├── outputComparator.ts  # CRLF / trailing-whitespace normalized output comparison
├── verdictGenerator.ts  # Verdict severity priority + accurate passed/failed/total counts
├── pythonValidator.ts   # Isolated Python AST-only analyzer (ZERO user code executed) + deterministic checks
├── problemMatchers.ts   # Per-problem deterministic rules across all 23 curated problems
├── simulator.ts         # Deterministic Python validation + Validation Inconclusive + Validation Unavailable
├── engine.ts            # Real-time language availability matrix + optional Judge0 isolated runtime routing
└── submissionHandler.ts # Run (no DB save) vs Submit (saves history & updates dashboard stats)
```

### Supported Languages & Exact Validation Behavior

| Language | No External Runtime (Default) | With Isolated Judge0 Runtime (`JUDGE0_API_URL`) |
|----------|-------------------------------|-------------------------------------------------|
| **Python 3** | **AST Syntax Check + Simulated Validation** — Python `ast.parse` verifies syntax (`python -I -S`, zero user code executed), then deterministic static checks evaluate outcome. Clearly labelled `Simulated`. | **Genuine isolated execution** with server-side normalized output comparison. |
| **Java** | **`Validation Unavailable`** — Does not fake `Accepted` verdicts, award points, or pollute stats. | **Genuine isolated execution** with server-side output comparison. |
| **C++ 17** | **`Validation Unavailable`** — Does not fake `Accepted` verdicts, award points, or pollute stats. | **Genuine isolated execution** with server-side output comparison. |

### Supported Verdicts

- `Accepted`
- `Wrong Answer`
- `Compilation Error` (real Python AST `SyntaxError` with line numbers & snippet when Python 3 is installed, or structural fallback)
- `Runtime Error`
- `Time Limit Exceeded`
- `Validation Inconclusive`
- `Validation Unavailable`

### Run vs Submit Contract

- **`Run` (`POST /api/execute/run`)**: Validates against **public sample test cases only** (or custom stdin), returns per-case results and errors, and **never saves to submission history** or modifies dashboard stats.
- **`Submit` (`POST /api/execute/submit`)**: Validates against **all test cases** (sample + hidden). Hidden inputs, expected outputs, and actual outputs are **never sent to the frontend**. Saves history and updates dashboard stats accurately (skipping `Validation Unavailable` so ungraded languages never corrupt stats).

### Security Principles

- **Never executes arbitrary user code inside the Express server.** When Python 3 is present locally, only Python's C-level grammar parser (`ast.parse` via `python -I -S`, empty env, `shell: false`, 2s timeout) is used — zero statements of user code are ever run.
- **Never returns random or silent fake `Accepted` verdicts.** Simulated checks are deterministic, explicitly labelled `isSimulated: true`, and intentionally omit fake runtime/memory numbers (`null`).
- **Hidden test cases stay strictly server-side.**

---

## Project Structure

```
CodeArena/
├── backend/                  # Express + TypeScript REST API
│   └── src/
│       ├── config/env.ts     # Environment config & integration detection
│       ├── data/             # 23 curated problems (with hidden tests) + contests
│       ├── middleware/       # Firebase ID token auth, Zod/error handling
│       ├── routes/           # health, problems, execute, submissions, leaderboard, contests, users
│       ├── services/         # Optional Judge0 client, Firestore repo + fallback, scoring
│       ├── validation/       # Self-contained modular validation engine + unit tests
│       └── scripts/seed.ts   # Firestore seed script
├── frontend/                 # React + Vite + TypeScript + Tailwind v4
│   └── src/
│       ├── components/       # Logo, Layout, StatusBadge, DifficultyBadge, ModeBanner, EmptyState, ProtectedRoute
│       ├── contexts/         # AuthContext, ToastContext
│       ├── lib/              # Firebase client, typed API client
│       └── pages/            # Landing, Auth, Dashboard, Problems, Workspace, Leaderboard, Profile
├── firestore.rules           # Firestore security rules
├── firestore.indexes.json    # Firestore composite indexes
└── .env.example              # Documented environment variables
```

---

## Quick Start

```bash
# 1. Install dependencies
npm --prefix backend install
npm --prefix frontend install

# 2. Configure environment variables
#    Copy frontend/.env.example -> frontend/.env (Firebase Web SDK values)
#    Copy backend/.env.example  -> backend/.env  (keep service-account JSON outside Git)

# 3. Deploy Firestore rules & composite index (optional if already deployed)
firebase deploy --only firestore:rules,firestore:indexes --project <your-firebase-project-id>

# 4. Seed public problems, locked hiddenTests subcollections, and contests
npm run seed

# 5. Run backend (http://localhost:4000) and frontend (http://localhost:5173)
npm run dev:backend
npm run dev:frontend

# 6. Build & test
npm run typecheck
npm run test
npm run build
```

---

## Optional Live Isolated Execution (Judge0 CE)

No paid API, credit card, or RapidAPI key is required if you self-host **Judge0 CE** using Docker:

1. Deploy Judge0 CE with Docker (`docker compose up -d`).
2. Set `JUDGE0_API_URL=http://localhost:2358` in `backend/.env` (and optional `JUDGE0_AUTH_TOKEN`).
3. CodeArena automatically switches Python 3, Java, and C++ 17 from self-contained/unavailable mode to **genuine isolated execution** with server-side hidden test comparison.

> Note on public `https://ce.judge0.com`: Verified on 2026-12-30 that `GET /languages` returned `200 OK` (Python `100`/`71`, Java `91`/`62`, C++ `105`/`54`), while `POST /submissions` returned `502 Bad Gateway` (Cloudflare origin outage on `ce-zag.judge0.com`).

---

## Current Limitations

- Without an isolated container runtime (Docker/Judge0), **Python 3 output matching is simulated** (syntax checking *is* genuine via `ast.parse`), and runtime/memory metrics are `null`.
- Without an isolated container runtime, **Java and C++ 17 return `Validation Unavailable`**.
- Without Firebase credentials in `frontend/.env` and `backend/.env`, authentication and persistence use clearly labelled local Demo/in-memory mode (data resets when the backend restarts).

---

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server health, validation engine mode & per-language availability |
| `GET` | `/api/execute/languages` | Real-time availability and mode for Python 3, Java, and C++ 17 |
| `GET` | `/api/problems` | List problems (`search`, `difficulty`, `topic`) |
| `GET` | `/api/problems/:slug` | Problem detail (strips server-side hidden test cases) |
| `POST` | `/api/execute/run` | Validate sample cases or `customInput` (never saved to history) |
| `POST` | `/api/execute/submit` | Validate sample + hidden cases, save history & update stats |
| `GET` | `/api/execute/status/:token` | Poll a live Judge0 submission token (when configured) |
| `GET` | `/api/submissions` | User submission history |
| `GET` | `/api/submissions/stats` | Dashboard metrics, 14-day activity & topic breakdown |
| `GET` | `/api/leaderboard` | Global leaderboard rankings |
| `GET` | `/api/contests` | Contest metadata |
| `GET/PUT` | `/api/users/me` | Fetch or update user profile |
| `POST` | `/api/users/me/bookmarks` | Toggle problem bookmark |
