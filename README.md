# DigiHunt Racing Dashboard — Real-time Quiz Buzzer

Dark, neon racing-themed real-time quiz buzzer with no-lock queue. React + Vite frontend, Node + Socket.IO server, Firestore persistence.

## Monorepo Layout

- client (this folder): React + Vite app with Tailwind
- `server/`: Express + Socket.IO + Firebase Admin

## Setup

1) Install deps

```pwsh
npm i
```

2) Create `.env` from `.env.example` and set runtime URLs

```
VITE_WS_URL=wss://api.your-domain.com
VITE_API_BASE=https://api.your-domain.com
```

## Run locally

Frontend:

```pwsh
npm run dev
```

Server (in `server/`):

```pwsh
cd server
npm i
npm start
```

Server env:

```
PORT=3001
ADMIN_TOKEN=replace-with-strong-secret
CORS_ORIGIN=http://localhost:5173
FIREBASE_PROJECT_ID=...
FIREBASE_CLIENT_EMAIL=...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

## Deployment

- Frontend: Vercel
- Server: Railway/Render/Fly/Cloud Run (persistent Node). Do NOT deploy Socket.IO to Vercel serverless.

Optional `vercel.json` rewrites:

```json
{
	"rewrites": [
		{ "source": "/api/:path*", "destination": "https://api.your-domain.com/:path*" },
		{ "source": "/socket.io/:path*", "destination": "https://api.your-domain.com/socket.io/:path*" }
	]
}
```

## Notes

- Socket.IO is the authority for buzzer ordering; Firestore stores sessions, players, round summaries.
- No-lock queue: players can buzz once per round; ordering is preserved and broadcast.
