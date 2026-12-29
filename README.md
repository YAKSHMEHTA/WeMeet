# WeMeet

**Real-time video meetings, built with WebRTC and Socket.IO.**

WeMeet is a full-stack video conferencing application that brings peer-to-peer audio and video, screen sharing, and real-time messaging into a browser-based meeting room. It explores the engineering behind real-time communication, from exchanging WebRTC signaling messages to storing meeting activity and testing backend APIs.

[![Backend Tests](https://github.com/YAKSHMEHTA/WeMeet/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/YAKSHMEHTA/WeMeet/actions/workflows/test.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-P2P-333333?logo=webrtc&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)

**[Web app](https://we-meet-tau.vercel.app/)** · [Architecture](#architecture) · [Local setup](#getting-started) · [Tests](#testing-and-ci)

## Features

| Feature | Description |
| --- | --- |
| Real-time conferencing | WebRTC peer connections for multi-participant audio and video. |
| Meeting rooms | Create a meeting with a code or join an existing room at `/room/:code`. |
| Media controls | Camera and microphone toggles, local preview, screen sharing and call termination. |
| In-call chat | Socket.IO broadcasts messages to participants and replays cached room messages to new participants. |
| Accounts | Registration, bcrypt password hashing, JWT-based login and an HTTP-only authentication cookie. |
| Username availability | Debounced availability requests and a unique username index declared in the Mongoose schema. |
| Meeting activity | MongoDB models and write endpoints for meeting creation, joined meetings and sent messages. |
| Automated testing | Vitest, Supertest and a GitHub Actions workflow for backend API checks. |

Meeting-history display and production reliability are still in development. See the [roadmap](#roadmap).

## Architecture

WeMeet separates the browser's media connection from the backend's signaling and application data.

```mermaid
flowchart LR
    A["Browser A<br/>React + WebRTC"] <-->|"Audio / video / screen tracks"| B["Browser B<br/>React + WebRTC"]
    A <-->|"SDP, ICE, chat"| S["Node.js + Socket.IO"]
    B <-->|"SDP, ICE, chat"| S
    A -->|"HTTP API"| E["Express"]
    B -->|"HTTP API"| E
    S -->|"Meeting records"| D[("MongoDB")]
    E -->|"Users and activity"| D
```

The Express app and Socket.IO server share one Node.js HTTP server.

### How a call is established

1. A participant joins a room identified by its frontend URL. The signaling server notifies participants of current room membership.
2. Browsers establish an `RTCPeerConnection` for each remote peer and exchange SDP offers, answers and ICE candidates through Socket.IO.
3. WebRTC carries the media tracks between peers; Socket.IO handles signaling and chat rather than transporting the video.
4. Joining and sending messages also have backend endpoints for storing signed-in user activity.

The current design uses a peer-to-peer mesh with a STUN server and in-memory signaling/chat state. It is intended for small meetings; a TURN relay and a different media architecture would be useful for more demanding networks and larger rooms.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite, React Router, Tailwind CSS, Axios |
| Backend | Node.js, Express 5, Socket.IO |
| Real-time media | WebRTC, MediaDevices API, STUN |
| Data | MongoDB, Mongoose |
| Authentication | JWT, bcrypt, cookie-parser |
| Testing & CI | Vitest, Supertest, GitHub Actions |
| Deployment configuration | Vercel (frontend), Render (backend) |

## Project structure

```text
WeMeet/
├── .github/workflows/test.yml    # Backend CI
├── Backend/
│   ├── Src/
│   │   ├── app.js               # Express app (testable without DB startup)
│   │   ├── server.js            # HTTP, Socket.IO and MongoDB startup
│   │   ├── Controllers/         # Auth, meeting activity and signaling
│   │   ├── Models/              # User, meeting and history schemas
│   │   ├── Routes/              # HTTP API routes
│   │   ├── Service/             # Authentication helpers
│   │   └── tests/               # Backend API tests
│   └── package.json
├── Frontend/
│   ├── src/
│   │   ├── Pages/               # Landing, auth, home, call and history
│   │   ├── Contexts/            # Auth context
│   │   ├── App.jsx              # Client-side routing
│   │   └── prod.js              # Backend URL selection
│   ├── vercel.json
│   └── package.json
└── README.md
```

## Getting started

### Prerequisites

- Node.js **22.12+** (Node 22 is used in CI), with npm
- A running MongoDB instance or MongoDB Atlas connection string
- A modern browser with WebRTC and camera/microphone permissions

### 1. Clone and install

```bash
git clone https://github.com/YAKSHMEHTA/WeMeet.git
cd WeMeet

cd Backend
npm ci
cd ../Frontend
npm ci
cd ..
```

### 2. Configure environment variables

Create `Backend/.env`:

```dotenv
PORT=8000
MONGODB_URI=mongodb://127.0.0.1:27017/wemeet
ACCESS_TOKEN_SECRET=replace_with_a_long_random_secret
```

Generate a random JWT secret with `openssl rand -hex 32` if OpenSSL is available. Substitute your own MongoDB URI if using Atlas. Never commit credentials or the `.env` file.

Create `Frontend/.env`:

```dotenv
VITE_IS_PROD=false
```

The client selects its backend URL in [`Frontend/src/prod.js`](Frontend/src/prod.js). Local development uses `http://localhost:8000`. Restart Vite after changing its environment configuration.

### 3. Start both services

In terminal 1, from the repository root:

```bash
cd Backend
npm start
```

In terminal 2:

```bash
cd Frontend
npm run dev
```

Open **http://localhost:5173**. The backend listens at **http://localhost:8000**.

> `npm start` is the backend's standard entry point. Its optional `npm run dev` script requires nodemon to be installed separately.

### 4. Try a meeting

- Open `http://localhost:5173/room/demo-room` in two browser sessions on the same machine.
- Enter display names and allow media permissions when prompted.
- Try audio, video, screen sharing, chat and leaving the call.
- For authenticated meeting creation and history writes, register and sign in first.

For testing across devices, use a shared reachable frontend URL and signaling backend, configure the allowed origin, and serve the frontend over HTTPS. Browser media APIs require a secure context (localhost is an exception). The current STUN-only configuration may not connect peers behind restrictive NATs or firewalls.

## HTTP API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/home` | Basic server health response |
| POST | `/check/isAv` | Check username availability |
| POST | `/api/v1/register` | Register an account |
| POST | `/api/v1/login` | Authenticate and set an access-token cookie |
| POST | `/api/v1/me` | Retrieve the authenticated user |
| POST | `/meeting/join` | Record a joined meeting for a signed-in user |
| POST | `/meeting/sentmsg` | Record a sent message for a signed-in user |

The activity endpoints currently write records. A complete history retrieval API and history screen are not yet implemented.

### Socket.IO events

| Event | Direction | Purpose |
| --- | --- | --- |
| `create-meet` | Client → server | Save a created meeting |
| `join-call` | Client → server | Join a signaling group |
| `user-joined` | Server → client | Notify participants and provide peer IDs |
| `signal` | Both | Relay WebRTC offer, answer and ICE data |
| `chat-message` | Both | Broadcast and replay room messages |
| `user-left` | Server → client | Notify remaining participants of departure |

## Testing and CI

```bash
cd Backend
npm ci
npm test
```

For watch mode, run `npm run test:watch`.

The current suite covers the `GET /home` response and the available-username path of `POST /check/isAv`, using a mocked Mongoose query. Tests import the Express app separately from the database-connected server, so they can run without a live MongoDB instance.

[Backend Tests](.github/workflows/test.yml) runs on pushes and pull requests with Node.js 22 and `npm ci`. These API tests do not yet cover concurrent registrations, authentication flows or browser-to-browser calls.

## Deployment

The repository is configured for a Vercel frontend and a Render backend.

- **Frontend:** build from `Frontend/` with `npm run build`, publish `dist/`, and set `VITE_IS_PROD=true`. The Vercel rewrite supports direct navigation to React Router routes.
- **Backend:** run from `Backend/` with `npm start`; configure `MONGODB_URI` and `ACCESS_TOKEN_SECRET` in the hosting environment.
- For your own deployment, update the production backend URL in `Frontend/src/prod.js` and the allowed frontend origin in `Backend/Src/app.js`. Review cookie and signaling-origin configuration for the deployment domains.

## Roadmap

- [x] WebRTC signaling, in-call chat and screen-sharing implementation
- [x] Username availability debouncing and schema-level unique index
- [x] Backend API tests and CI workflow
- [ ] Complete history retrieval and UI
- [ ] Harden sign-in, cookie settings, input validation and room-scoped signaling
- [ ] Improve peer cleanup, reconnect behavior and invite-link handling
- [ ] Add TURN support and verify calls across different networks
- [ ] Expand integration tests and add browser-level call tests

## Author

Built by [Yaksh Mehta](https://github.com/YAKSHMEHTA).

This repository is a learning and portfolio project under active development.
