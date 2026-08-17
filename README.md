# 📊 StockPing

**Self-hosted price alerts for Indian stocks, delivered to WhatsApp.**

Set a target on any NSE/BSE stock from your browser, close the tab, and StockPing keeps
watching. When your condition is met, a formatted WhatsApp message lands on your phone —
the app you already have notifications turned on for.

> **📖 [Interactive walkthrough &amp; live UI demo →](https://iamdakshak.github.io/stockping/)**
> Try the real interface against a simulated market, and read how every piece works.
> (Or open `docs/index.html` locally — it's a single self-contained file.)

---

## Features

| | |
|---|---|
| 🔔 **Five condition types** | Crosses above/below (edge-triggered), above/below (level), equals (±₹0.05) |
| 🔎 **Live stock search** | Debounced autocomplete over Yahoo Finance, filtered to NSE and BSE |
| 📡 **Real-time UI** | Server-Sent Events stream every price tick to the browser |
| 📱 **WhatsApp delivery** | CallMeBot (free) or Twilio |
| 💾 **Survives restarts** | Alerts persist to a JSON file on disk |
| ⏰ **Optional expiry** | Alerts auto-deactivate after a datetime you choose |
| 🇮🇳 **NSE + BSE** | Prices in ₹, timestamps in IST |

No market-data API key required — quotes come from Yahoo Finance's public endpoints.

---

## Quick start

Node 18+ is the only prerequisite.

### 1. Install

```bash
npm install
```

`postinstall` installs the client deps and builds the React app into `public/`, which is
exactly what Express serves — so a fresh clone needs nothing more than
`npm install && npm start`.

### 2. Get a WhatsApp key (CallMeBot — free)

1. Save **+34 644 51 95 23** to your phone contacts
2. WhatsApp it the exact text: `I allow callmebot to send me messages`
3. It replies with your API key

### 3. Configure

```bash
cp .env.example .env
```

```env
CALLMEBOT_PHONE=919876543210   # country code, no + and no spaces
CALLMEBOT_API_KEY=123456       # the key CallMeBot sent you
```

### 4. Run

```bash
npm start                # production — one process, serves the built UI
```

```bash
npm run dev:server       # dev: Express with --watch on :3000
npm run dev:client       # dev: Vite HMR on :5173, proxies /api to :3000
```

### 5. Verify

Open <http://localhost:3000>, check the badge reads **Live**, and click **📱 Test WhatsApp**.
If the message arrives, both halves of the system are wired up.

---

## Condition types

Two are **edge-triggered** (they need price history); three are **level-triggered** (they fire
on the first check that matches). Picking the wrong kind is the most common surprise.

| Condition | Kind | Fires when | Use for |
|---|---|---|---|
| `crosses_above` 📈 | Edge | `previous < target` and `current ≥ target` | Breakouts — won't fire if already above |
| `crosses_below` 📉 | Edge | `previous > target` and `current ≤ target` | Breakdowns, stop-loss levels |
| `above` ⬆️ | Level | `current ≥ target` | "Is it above this" — fires next tick if already true |
| `below` ⬇️ | Level | `current ≤ target` | Dip-buy watch |
| `equals` 🎯 | Level | `|current − target| < 0.05` | An exact print — easy to miss between samples |

> **Sampling caveat:** the monitor sees 30-second snapshots, not the full tape. A wick that
> pokes through your level and retraces inside one interval is invisible to *every* condition.
> For tight levels, lower `PRICE_CHECK_INTERVAL` and prefer `above`/`below` over `equals`.

---

## Configuration

All settings are environment variables, read once in `src/config.js`.

| Variable | Default | Notes |
|---|---|---|
| `PORT` | `3000` | HTTP port for the whole app |
| `PRICE_CHECK_INTERVAL` | `30` | Seconds between price checks |
| `WHATSAPP_PROVIDER` | `callmebot` | `callmebot` or `twilio` |
| `CALLMEBOT_PHONE` | — | Country code, digits only, no `+` |
| `CALLMEBOT_API_KEY` | — | From the CallMeBot activation reply |
| `TWILIO_ACCOUNT_SID` | — | Required when provider is `twilio` |
| `TWILIO_AUTH_TOKEN` | — | Required when provider is `twilio` |
| `TWILIO_WHATSAPP_FROM` | — | Must include the `whatsapp:` prefix |
| `TWILIO_WHATSAPP_TO` | — | Must include the `whatsapp:` prefix |

Credentials are read at boot, so editing `.env` needs a restart.

### Switching to Twilio

```env
WHATSAPP_PROVIDER=twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
TWILIO_WHATSAPP_TO=whatsapp:+919876543210
```

---

## How it works

One Express process does everything — no queue, no database, no separate worker.

```
React UI  →  REST + SSE  →  JSON store  →  Price monitor  →  WhatsApp
client/      routes/         data/          services/        services/
             alerts.js       alerts.json    priceMonitor.js  whatsapp.js
```

- **`server.js`** boots Express, serves `public/` with an SPA fallback, mounts the API, then
  starts the price monitor.
- **`priceMonitor.js`** is the heartbeat. Each tick it takes active, unexpired alerts, buckets
  them by `symbol:exchange` (ten alerts on RELIANCE cost one HTTP request, not ten), evaluates
  conditions, sends notifications, and broadcasts over SSE. A `checking` guard prevents
  overlapping ticks.
- **`stockApi.js`** turns `RELIANCE` + NSE into `RELIANCE.NS` and reads
  `meta.regularMarketPrice` off Yahoo's chart endpoint. Failures return `null` rather than
  throwing, so one bad symbol can't take down a tick.
- **`alertStore.js`** is read-modify-write over a JSON file — the file is the source of truth.
- **`whatsapp.js`** dispatches to CallMeBot or Twilio behind a single `sendWhatsApp()`.

An alert is marked triggered *after* the notification is sent, and set inactive at the same
time — so it fires exactly once rather than every 30 seconds thereafter. The 🔄 button re-arms
it. Full detail in the [walkthrough](https://iamdakshak.github.io/stockping/).

---

## API

Everything is under `/api/alerts` and speaks JSON.

| Endpoint | Description |
|---|---|
| `GET /api/alerts` | Every alert |
| `GET /api/alerts/active` | Only alerts the monitor will check |
| `POST /api/alerts` | Create — needs `stockSymbol` + positive `triggerPrice` → `201` |
| `PUT /api/alerts/:id` | Shallow-merge patch |
| `DELETE /api/alerts/:id` | Remove permanently |
| `POST /api/alerts/:id/toggle` | Flip `active`, clear `triggered` |
| `GET /api/alerts/search?q=` | Yahoo symbol search, NSE/BSE only |
| `GET /api/alerts/quote/:symbol?exchange=NSE` | Live quote |
| `POST /api/alerts/test-whatsapp` | Send a test message |
| `GET /api/alerts/events` | SSE: `connected`, `price-update`, `alert-triggered` |

```bash
curl -X POST http://localhost:3000/api/alerts \
  -H 'Content-Type: application/json' \
  -d '{
    "stockSymbol": "RELIANCE",
    "stockName": "RELIANCE INDUSTRIES LTD",
    "exchange": "NSE",
    "condition": "crosses_above",
    "triggerPrice": 1450,
    "message": "Breakout — check volume"
  }'
```

---

## Project structure

```
├── server.js               # Express app + static hosting + monitor boot
├── src/
│   ├── config.js           # env → config object
│   ├── routes/alerts.js    # REST + SSE endpoints
│   ├── services/
│   │   ├── stockApi.js     # Yahoo Finance quote + search
│   │   ├── priceMonitor.js # polling loop, conditions, broadcast
│   │   └── whatsapp.js     # CallMeBot / Twilio senders
│   └── store/alertStore.js # JSON-file persistence
├── client/                 # React + Vite source
│   └── src/
│       ├── App.jsx         # state, SSE wiring, active/history split
│       ├── api.js          # fetch wrappers
│       ├── hooks/useSSE.js # EventSource lifecycle
│       └── components/     # Header, StockSearch, CreateAlertForm, AlertList, AlertCard, Toast
├── docs/index.html         # interactive walkthrough + live UI demo
├── public/                 # Vite build output (generated)
└── data/                   # alerts.json (generated)
```

---

## Deployment

One requirement dominates: **the process must stay awake.** A host that sleeps on idle isn't
slow, it's silently wrong — nothing polls while it's asleep, so the alert never fires.

| Host | Free tier | Always on? | Verdict |
|---|---|---|---|
| **Koyeb** | 1 nano instance | ✅ Yes | Best free fit |
| **Fly.io** | 3 shared VMs | ✅ With autostop off | Good, needs a little config |
| **Railway** | 500 hrs + $5 credit | ⚠️ ~20 days/mo | Fine, runs out late in the month |
| **Render** | Web service | ❌ Sleeps after 15 min | Easiest setup, misses alerts; $7/mo fixes it |

`render.yaml` is included as a blueprint — set `CALLMEBOT_PHONE` and `CALLMEBOT_API_KEY` in the
dashboard (they're marked `sync: false` so they never live in git).

```bash
# Docker, anywhere
docker build -t stockping .
docker run -p 3000:3000 --env-file .env stockping

# Fly
fly launch
fly secrets set CALLMEBOT_PHONE=919876543210 CALLMEBOT_API_KEY=your_key
fly deploy
```

> **Ephemeral disks lose your alerts.** Render and Railway reset the filesystem on every deploy,
> taking `data/alerts.json` with it. Attach a volume, or swap `alertStore.js` for SQLite — it's
> the one module you'd need to touch, since everything else talks to alerts through its
> interface.

---

## Gotchas

**My alert never fired even though the price passed my target.** Usually edge-vs-level:
`crosses_above` needs a prior tick *below* the target, so it won't fire on a price that was
already above when you created the alert. Use `above` for "is it above". Also see the sampling
caveat above.

**The Live badge says Disconnected.** The `EventSource` dropped. In dev, check the Express
server on `:3000` is up. Behind nginx, set `proxy_buffering off` for `/api/alerts/events` — it
will otherwise hold an SSE stream hostage.

**Test WhatsApp errors.** The provider's own message is surfaced verbatim. For CallMeBot,
confirm the activation message came from the same number in `CALLMEBOT_PHONE`, with country
code and no `+`.

**Prices don't move.** Expected outside 09:15–15:30 IST. The quote's `marketState` field tells
you which side of the bell you're on.

---

## Notes

StockPing watches prices and messages you. There is no broker integration and no order
placement anywhere in the codebase — it is not a trading bot. Market data comes from Yahoo
Finance's public endpoints; for personal, informational use only, and not investment advice.

Every endpoint is currently open to whoever can reach the port, so don't expose it to the
public internet without adding auth.
