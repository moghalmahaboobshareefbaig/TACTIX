# TACTIX — AI-Powered Football Intelligence & Tactical Learning Platform

**Learn · Strategize · Simulate · Improve**

TACTIX is an interactive 3D football tactical learning platform built for students and young athletes to design formations, move players in a 3D pitch environment, run spatial tactical simulations, compare strategies, and receive context-grounded explanations from an AI Football Coach.

## Architecture Overview

- **Frontend (`frontend/`)**: React + Vite, Tailwind CSS, Three.js, React Three Fiber (`@react-three/fiber`, `@react-three/drei`), Zustand, Recharts, Lucide Icons.
- **Backend (`backend/`)**: Python + FastAPI, Pydantic, Modular Tactical Simulation Engine (Spatial, Defensive, Passing, Attacking, Pressing, Transition), Gemini API AI Coach (with deterministic metric-grounded fallback), Turso DB / libSQL (with automatic local SQLite fallback for zero-config local runs).

## Coordinate System

TACTIX uses a standard **105 m × 68 m** metric pitch representation for all tactical state and backend calculations, converting to Three.js world coordinates only at render time:

```text
x_3D = x_m - 52.5
z_3D = z_m - 34.0
y_3D = 0
```

- Origin `(0, 0, 0)` in 3D corresponds to the pitch centre `(52.5 m, 34.0 m)`.
- Home goal sits at negative X (`x_m = 0`), Away goal sits at positive X (`x_m = 105`).

## Quick Start

### 1. Backend

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Presentation Deployment

This repository includes a Render Blueprint in `render.yaml` for the FastAPI backend and React frontend. After pushing to GitHub, sign in to Render, create a new Blueprint from this repository, and deploy both services. The frontend is configured for `https://tactix-presentation.onrender.com` and the API for `https://tactix-api-71c4.onrender.com`; if Render assigns different URLs, update `CORS_ORIGINS` on the API and `VITE_API_URL` on the frontend.

The free backend uses local SQLite unless Turso environment variables are configured. Free instances use ephemeral storage, so configure a persistent database before relying on presentation accounts or saved data. `GEMINI_API_KEY` is optional; the AI coach has a local fallback.


## Core Modules

1. **Football Learning Academy** — Rules, player roles, formations, and tactical concepts.
2. **3D Football Playground** — Interactive 3D pitch, 22 players, ball, camera presets, raycast selection & drag-and-drop.
3. **Formation Builder** — 5 built-in formations (`4-3-3`, `4-4-2`, `4-2-3-1`, `3-5-2`, `4-1-4-1`) + custom save/load & role editing.
4. **Tactical Simulation Engine** — Spatial, attacking, defensive, passing, pressing, and transition evaluation across 4 match scenarios.
5. **AI Football Coach** — Context-grounded Gemini tactical feedback + structured 6-part coaching breakdown.
6. **Performance Analytics** — Tactical scores, scenario mastery, and attempt history.
7. **Tactical Challenges** — Scenario-weighted objectives with instant evaluation and strategy comparison.
