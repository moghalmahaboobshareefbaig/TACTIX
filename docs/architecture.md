# TACTIX Architecture

## Separation of Responsibilities

1. **Browser 3D Engine (`frontend/src/three/`)**: Renders the 105m × 68m pitch, 22 low-poly footballer models, ball, passing lanes, tactical routes, and heatmaps; handles raycast selection, pitch-plane dragging, and simulation playback.
2. **Backend Tactical Engine (`backend/app/engines/`)**: Pure Python spatial and tactical evaluation computing normalized (0–100) educational tactical indicators and scenario-weighted scores.
3. **AI Coach Service (`backend/app/services/coach_service.py`)**: Grounds Gemini LLM explanations strictly in the current formation, player positions, scenario objective, and computed engine metrics.
4. **Persistence Layer (`backend/app/database/turso.py`)**: Uses Turso DB (`libsql` with `TURSO_DATABASE_URL` & `TURSO_AUTH_TOKEN`) and falls back transparently to a local libSQL SQLite file (`backend/tactix.db`) for local development and testing.
