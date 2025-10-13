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

## Importing Questions (CSV/XLSX/TXT)

You can import questions in two ways:

1) Spreadsheet (CSV/XLSX)
- Columns supported: Question, Points, Round (optional), QuestionId (optional)
- Optional wide-format answers: A1,P1,A2,P2,... (e.g., A1=Answer text, P1=50)

2) Family-Feud style TXT (your format)
- Create a plain .txt file with blocks separated by a blank line
- The first line of a block is the question
- Subsequent lines are answers in the form "Answer Text - 50" (hyphen/colon supported)

Example block:

Name something that makes people angry while driving
Traffic - 50
Bad drivers - 40
Honking - 30
Road rage - 20
Red lights - 10

In the Admin Dashboard:
- Use Import New Questions and select your .txt/.csv/.xlsx file
- Start a session and ask a question (Random or Select)
- If answers exist, you'll see them listed. Use Award to give those points to a buzzed player.
- Use Correct/Incorrect on the buzz queue to quickly manage turns; Incorrect pops the player from the queue.
