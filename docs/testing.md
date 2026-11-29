# TACTIX Testing & Validation Guide

## Backend Tests
Run unit and API integration tests:
```bash
cd backend
pytest -v
```

Covered edge cases:
- Standard 11-player formations (`4-3-3`, `4-4-2`, `4-2-3-1`, `3-5-2`, `4-1-4-1`)
- Overlapping players at near-identical coordinates
- Defenders pushed excessively high (counterattack exposure)
- Large midfield-to-defense compactness gaps
- Lack of forward passing routes
- Players placed outside 105 × 68 pitch boundaries
- Strategy comparison and AI coach fallback grounding

## Frontend Build & Manual Checks
```bash
cd frontend
npm run build
```
Verify in browser:
1. Click any player -> highlight ring appears and inspector updates.
2. Drag player across 3D pitch -> metric coordinates update cleanly within 105 × 68 bounds.
3. Switch formations -> 11 home players reposition smoothly.
4. Draw passing/running paths -> 3D arrows render on the pitch.
5. Run Simulation -> scores, passing lanes, heatmap zones, and recommendations update.
6. Ask AI Coach -> context-aware 6-section coaching response appears.
