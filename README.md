# AiJyotish — Backend

Node.js + Express + MongoDB backend for the **AiJyotish** Vedic astrology mobile app. Handles auth, astro-profile management, AI chat, divisional charts, dasha periods, Kundali matching, and personalized AI reports.

---

## Tech Stack

| Layer | Tech |
|---|---|
| Runtime | Node.js (Express 5) |
| Database | MongoDB (Mongoose ODM) |
| Auth | JWT + Google OAuth |
| AI (primary) | Google Gemini 2.5 Flash |
| AI (fallback) | Groq Llama 3.3 70B |
| Astrology data | astrology-api.io (external) |
| Chart images | Python FastAPI microservice → Cloudinary |
| Email | Nodemailer |

---

## Prerequisites

- **Node.js** ≥ 18
- **Python** ≥ 3.10 (for `python-service/` chart rendering)
- **MongoDB** (local or Atlas)
- **API keys** for:
  - Google Gemini ([aistudio.google.com](https://aistudio.google.com/apikey))
  - Groq ([console.groq.com](https://console.groq.com/keys))
  - astrology-api.io
  - Cloudinary

---

## Setup

### Node.js backend
```bash
# 1. Clone & install
git clone <repo-url>
cd backend
npm install

# 2. Create .env (see .env.example for required vars)
cp .env.example .env
# then edit .env with your real keys

# 3. Start MongoDB (if running locally)
mongod

# 4. Run the backend
npx nodemon server.js
# or
npm start
```

Backend runs on `http://localhost:5050` (configurable via `PORT` env var).

### Python chart-rendering service
The `python-service/` subdirectory contains a FastAPI app that renders D-chart images and uploads them to Cloudinary. The Node backend calls it internally (`POST /generate-charts` on localhost:8000).

```bash
# 1. Install Python deps
cd python-service
pip install fastapi uvicorn pillow cloudinary python-dotenv pyyaml

# 2. Create python-service/.env with Cloudinary keys:
#    CLOUDINARY_CLOUD_NAME=...
#    CLOUDINARY_API_KEY=...
#    CLOUDINARY_API_SECRET=...

# 3. Run it (binds to 0.0.0.0:8000)
python3 main.py
```

Both services must be running simultaneously in production — Node on 5050, Python on 8000.

---

## Environment Variables

See `.env.example` for the full list. Critical ones:

| Variable | Purpose |
|---|---|
| `PORT` | Server port (default 5050; we use 5050 to avoid macOS AirPlay conflict on 5000) |
| `MONGODB_URI` | Mongo connection string |
| `JWT_SECRET` | Token signing secret |
| `GOOGLE_API_KEY` | Gemini API key |
| `GROQ_API_KEY` | Groq API key (fallback AI) |
| `ASTROLOGY_API_TOKEN` | astrology-api.io bearer token |
| `CLOUDINARY_*` | Cloud name, API key, API secret |
| `SMTP_*` | Email server config (for OTP, password reset) |
| `PYTHON_SERVICE_URL` | URL of chart-rendering service (default `http://127.0.0.1:8000`) |

---

## API Endpoints

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register with email/password |
| POST | `/api/auth/login` | Login → returns JWT |
| POST | `/api/auth/google` | Google OAuth login |
| POST | `/api/auth/forgot-password` | Request reset OTP |
| POST | `/api/auth/reset-password` | Reset password with OTP |
| GET  | `/api/astro-profile` | Fetch user's astro profile |
| POST | `/api/astro-profile` | Create/update profile (smart re-gen) |
| POST | `/api/astro-profile/regenerate-charts` | Force regen of D-charts + images |
| DELETE | `/api/astro-profile` | Delete profile |
| POST | `/api/ai-chat` | Send chat message → AI response |
| GET  | `/api/chat-history` | List user's chat sessions |
| POST | `/api/chat-history` | Save a chat session |
| DELETE | `/api/chat-history/:id` | Delete a chat |
| GET  | `/api/reports` | Get personalized AI reports (5 sections) |
| POST | `/api/reports/regenerate` | Force-regenerate reports |
| POST | `/api/kundali-match` | Kundali matching (guna milan) |
| GET  | `/api/kundali-match` | Fetch user's match history |
| GET  | `/api/subscription` | Subscription status |

All routes (except `/api/auth/*`) require `Authorization: Bearer <JWT>` header.

---

## Project Structure

```
backend/
├── config/
│   └── db.js                  # MongoDB connection
├── controllers/               # Route handlers
│   ├── AiChatController.js    # AI chat (Gemini + Groq fallback)
│   ├── AstroProfileController.js  # Profile CRUD + smart regen
│   ├── ChatHistoryController.js
│   ├── KundaliMatchController.js
│   ├── ReportsController.js   # AI reports
│   ├── SubscriptionController.js
│   ├── authController.js
│   └── googleAuthController.js
├── middleware/
│   └── authMiddleware.js      # JWT protect()
├── models/                    # Mongoose schemas
│   ├── AstroProfile.js        # Birth data, charts, dasha, reports cache
│   ├── ChatHistory.js
│   ├── KundaliMatch.js
│   ├── Subscription.js
│   └── User.js
├── routes/                    # Express route registration
├── services/
│   └── reports.service.js     # AI report generator (Gemini → Groq)
├── utils/
│   ├── buildAstroContext.js   # AI prompt builder (with chart analysis)
│   ├── chartAnalysis.js       # Pre-computes yogas, lords, dignity, aspects
│   ├── generateChartImages.js # Calls Python service
│   ├── generateToken.js       # JWT helper
│   ├── gunaMilan.js           # Kundali matching math
│   ├── keywordExtractor.js    # Detects category in user message
│   ├── nakshatraCalculator.js # Local fallback for nakshatra/rashi
│   └── sendMail.js            # SMTP helper
├── server.js                  # Express app entry
├── python-service/            # FastAPI chart-image renderer (sibling process)
│   ├── main.py                # PIL renders + Cloudinary upload (parallel via asyncio)
│   ├── chart_rules/           # Visual conventions + 16 D-chart formulas
│   │   ├── chart_rules.yaml   # Machine-readable config (code reads this)
│   │   ├── 01_visual_conventions.md
│   │   ├── 02_calculation_rules.md
│   │   └── 03_divisional_charts.md
│   └── .env                   # Cloudinary credentials (gitignored)
├── package.json
└── README.md
```

---

## AI Architecture (TL;DR)

```
User question → chart loaded → gochar (6h cache) → pre-computed chart facts
              → Gemini 2.5 Flash → (if fails) → Groq Llama 3.3 70B → response
```

See [`docs/AI_FLOW.md`](../docs/AI_FLOW.md) (in monorepo root) for the full architectural document.

---

## Key Architectural Decisions

- **Chart pre-analysis** (`utils/chartAnalysis.js`) computes yogas, house lords, dignity, aspects deterministically — AI gets *interpreted facts*, not raw data.
- **6-hour gochar cache** on profile prevents calling external transit API on every chat message.
- **Smart regeneration** in `createOrUpdateAstroProfile`: only re-runs astrology + Python rendering when birth fields (`dob`/`tob`/`pob`) actually change.
- **Gemini → Groq fallback** keeps chat working even if Gemini is rate-limited or mis-keyed.
- **Cached AI reports** on profile; invalidated when birth fields change.

---

## Common Issues

| Problem | Fix |
|---|---|
| Port 5000 returns 403 with `Server: AirTunes` | macOS AirPlay Receiver hijacks port 5000. We use 5050 instead. Or disable in System Settings → General → AirDrop & Handoff → AirPlay Receiver. |
| `Cannot find module '@google/genai'` | Old `services/ai.services.js` references an uninstalled package. Currently dead code — safe to ignore. |
| `403 Forbidden` on `/api/astro-profile` | JWT expired or invalid. User needs to re-login. |
| `503` from Gemini | Google overloaded. Groq fallback should auto-kick in. Watch logs for `→ trying Groq fallback... ✅`. |
| `divisionalCharts` empty in profile | Original generation failed silently. Call `POST /api/astro-profile/regenerate-charts` from the mobile "Generate Charts Now" button. |

---

## Development Tips

- Logs are verbose — every AI call prints `Gemini: finishReason=STOP, chars=1247` so you can monitor quality.
- `request_log.txt` records every AI chat request. Gitignored — don't commit.
- Backend uses **CommonJS** (`require`), not ESM.
- `nodemon` is configured for hot-reload during dev.

---

## License

ISC (see `package.json`).
