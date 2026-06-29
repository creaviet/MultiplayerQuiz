# Multiplayer Quiz (Next.js)
A simple real-time-ish multiplayer quiz MVP built with Next.js App Router.
Players join from their smartphones using a room code, answer each question, and view a final leaderboard with everyone who joined.
## Features
- Room creation with host + room code
- Join flow for multiple players
- Lobby with live participant list (polling)
- Timed rounds (15 seconds)
- Per-question feedback (correct answer + explanation)
- Final summary for all participants
- Host controls (start quiz, close question, next round)
## Tech
- Next.js (App Router, TypeScript)
- API Route Handlers for room/game actions
- In-memory room store (`src/lib/quizStore.ts`)
> Note: In-memory storage means rooms reset when the server restarts.
## Run locally
```powershell
Set-Location "C:\Develop\testing\multiplayer-quiz-nextjs"
npm install
npm run dev
```
Open: `http://localhost:3000`
## Validate
```powershell
Set-Location "C:\Develop\testing\multiplayer-quiz-nextjs"
npm run lint
npm run build
```
## API endpoints
- `POST /api/rooms/create` body: `{ "name": "Host" }`
- `POST /api/rooms/[roomCode]/join` body: `{ "name": "Player" }`
- `POST /api/rooms/[roomCode]/start` body: `{ "playerId": "..." }`
- `POST /api/rooms/[roomCode]/answer` body: `{ "playerId": "...", "answer": "..." }`
- `POST /api/rooms/[roomCode]/next` body: `{ "playerId": "..." }`
- `GET /api/rooms/[roomCode]/state?playerId=...`
## Next steps
- Move room data from memory to Postgres (e.g. Supabase)
- Replace polling with WebSockets for lower latency
- Add reconnect/resume support per player token
- Add host moderation and optional QR code join
