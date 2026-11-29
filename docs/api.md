# TACTIX REST API Reference

Base URL: `http://localhost:8000`

## Authentication
- `POST /api/auth/register` — Register a new user and return JWT access token.
- `POST /api/auth/login` — Authenticate user and return JWT access token.
- `GET /api/users/me` — Fetch authenticated user profile.

## Football Formations & Scenarios
- `GET /api/football/formations` — List built-in and saved custom formations.
- `POST /api/football/formations` — Save a custom 11-player formation.
- `GET /api/football/scenarios` — List the 4 tactical scenarios.
- `GET /api/football/scenarios/{id}` — Retrieve full scenario initial state (22 players, ball, objective).
- `GET /api/football/lessons` — Retrieve Academy lessons, rules, and player roles.

## Simulations & Comparison
- `POST /api/simulations/run` — Run tactical evaluation for a player layout and scenario.
- `POST /api/simulations/compare` — Compare two tactical arrangements side-by-side.
- `GET /api/simulations/history` — List saved simulation runs.

## AI Football Coach
- `POST /api/coach/chat` — Ask the AI Football Coach with formation, scenario, and simulation metrics context.

## Analytics
- `GET /api/analytics/dashboard` — Retrieve student progress, average tactical score, and history.
- `POST /api/analytics/attempt` — Record a learning/challenge attempt.
