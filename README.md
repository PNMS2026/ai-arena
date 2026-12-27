<div align="center">

# ⚔️ AI Arena

### Multi-Model AI Comparison & Orchestration Studio

[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Express 5](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Framer Motion](https://img.shields.io/badge/Framer%20Motion-Animations-0055FF?style=for-the-badge&logo=framer&logoColor=white)](https://motion.dev/)
[![NVIDIA NIM](https://img.shields.io/badge/NVIDIA%20NIM-Streaming%20API-76B900?style=for-the-badge&logo=nvidia&logoColor=white)](https://build.nvidia.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](./LICENSE)

[![GitHub Stars](https://img.shields.io/github/stars/PNMS2026/ai-arena?style=flat-square)](https://github.com/PNMS2026/ai-arena/stargazers)
[![GitHub Issues](https://img.shields.io/github/issues/PNMS2026/ai-arena?style=flat-square)](https://github.com/PNMS2026/ai-arena/issues)
[![Last Commit](https://img.shields.io/github/last-commit/PNMS2026/ai-arena?style=flat-square)](https://github.com/PNMS2026/ai-arena/commits/main)

**1 Boss + 9 Worker Models • Parallel SSE Streaming • Smart Vision Routing • Round-Robin Key Rotation • Quick Mode**

[Features](#-features) • [Architecture](#-architecture) • [Model Roster](#-configured-model-roster) • [Quick Start](#-quick-start) • [API Reference](#-api-reference) • [Security](#-security-notice)

</div>

---

## ✨ Features

- **Boss + Worker Ensemble Architecture:** Orchestrates a Boss synthesizer model alongside **9 specialized Worker models** from NVIDIA, DeepSeek, Meta, Google, and Moonshot AI.
- **Real-Time Parallel SSE Streaming:** Streams token-by-token responses simultaneously into animated `WorkerCard` panels via an Express 5 proxy (`server.js`).
- **Smart Vision Routing:** Automatically detects image attachments and filters out non-vision workers via `getActiveWorkers(mode, hasImage)`.
- **Quick Mode:** One-click switch to the **3 fastest lightweight models** (`Gemma 4 31B`, `Muse-Glimmer 30B`, `Nemotron Nano Omni`) for rapid comparisons.
- **Round-Robin API Key Rotation:** Spreads concurrent requests across multiple configured NVIDIA NIM API keys.
- **Persistent Local History & Setup UX:** First-run `SetupScreen`, `SettingsModal`, `StatusBar`, `Toast` notifications, and Markdown response rendering (`marked`).

---

## 🏗 Architecture

```mermaid
sequenceDiagram
    participant U as User Browser (Vite :3000)
    participant A as Arena Orchestrator (src/services/arena.js)
    participant P as Express 5 Proxy (server.js :3001)
    participant K as Round-Robin Key Pool
    participant N as NVIDIA NIM API

    U->>A: Submit prompt (+ optional image)
    A->>A: getActiveWorkers(mode, hasImage)
    par Parallel Worker Calls
        A->>P: POST /api/chat (stream: true)
        P->>K: getNextKey()
        P->>N: POST /v1/chat/completions (Bearer key)
        N-->>P: Server-Sent Events (SSE)
        P-->>A: Streamed tokens + X-Model-Id header
        A-->>U: Live WorkerCard & Markdown updates
    end
```

---

## 🤖 Configured Model Roster

Defined in [`src/config/models.js`](./src/config/models.js) — easy to customize as new NVIDIA NIM endpoints launch.

| Role | Name | Model ID | Provider | Architecture / Strength | Vision | Quick Mode |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: |
| 👑 **Boss** | Kimi K3 | `moonshotai/kimi-k3` | Moonshot AI | ~2.8T hybrid KDA+MLA MoE — long-horizon coding & tool use | ✅ | — |
| Worker | Nemotron Ultra 550B | `nvidia/nemotron-3-ultra-550b-a55b` | NVIDIA | 550B hybrid Mamba-Transformer MoE (1M ctx) | — | — |
| Worker | DeepSeek V4 Pro | `deepseek-ai/deepseek-v4-pro-0813` | DeepSeek | MoE (262K ctx) — complex coding tasks | — | — |
| Worker | Nemotron Super 120B | `nvidia/nemotron-3-super-120b-a12b` | NVIDIA | 120B hybrid Mamba-Transformer MoE (1M ctx) | — | — |
| Worker | Llama 3.2 90B Vision | `meta/llama-3.2-90b-vision-instruct` | Meta | 90B vision-language reasoning from images | ✅ | — |
| Worker | Muse-Glimmer 30B | `meta/muse-glimmer-30b` | Meta | 30B multimodal + native tool-calling | ✅ | ⚡ |
| Worker | Nemotron Nano Omni | `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning` | NVIDIA | 30B omni-modal (image, video, speech, text) | ✅ | ⚡ |
| Worker | Gemma 4 31B | `google/gemma-4-31b-it` | Google | Dense 31B — reasoning, coding & agentic flows | — | ⚡ |
| Worker | Ising Calibration 1.5 | `nvidia/ising-calibration-1.5-31b` | NVIDIA | Multimodal visual data reasoning | ✅ | — |
| Worker | Cosmos3 Reasoner | `nvidia/cosmos3-nano-reasoner` | NVIDIA | Structured physical-world VLM reasoning | ✅ | — |

> [!TIP]
> Availability and exact model slugs depend on your NVIDIA NIM account access. Edit `src/config/models.js` to swap, add, or disable models without touching any UI code.

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/PNMS2026/ai-arena.git
cd ai-arena
npm install
```

### 2. Start the Backend Proxy (Terminal 1)

```bash
npm run server
# Starts Express 5 SSE proxy at http://localhost:3001
```

### 3. Start the Frontend UI (Terminal 2)

```bash
npm run dev
# Starts Vite dev server at http://localhost:3000 (proxies /api -> :3001)
```

### 4. Enter Your Key(s) & Launch

Open **`http://localhost:3000`**, paste one or more free/paid [NVIDIA NIM API keys](https://build.nvidia.com/) into the Setup screen, pick **Full** or **Quick** mode, and compare responses live.

### Production Build & Lint

```bash
npm run build     # Build optimized frontend bundle to dist/
npm run preview   # Preview production build locally
npm run lint      # Run Oxlint static checks
```

---

## 🔌 API Reference

Served by `server.js` on port `3001` (proxied at `/api` by Vite during development):

| Method | Endpoint | Description |
| :---: | :--- | :--- |
| `GET` | `/api/config` | Returns `{ hasKeys, keyCount, settings }` (never returns raw key values) |
| `POST` | `/api/config` | Saves `apiKeys` and `settings` to local gitignored `data/config.json` |
| `POST` | `/api/chat` | Streams or returns completions from NVIDIA NIM using round-robin keys |
| `GET` | `/api/history` | Reads saved arena conversation history |
| `POST` | `/api/history` | Persists arena conversation history locally |

---

## 🔒 Security Notice

> [!CAUTION]
> **Never commit `data/config.json` or expose this proxy unauthenticated on the public internet.**
>
> - Keys entered in the UI are persisted in `data/config.json`, which is listed in `.gitignore`.
> - An empty template is provided at [`data/config.example.json`](./data/config.example.json).
> - Before deploying publicly (Render / Railway / Fly.io), add user authentication, HTTPS, rate limiting, and migrate key storage to server-side environment variables or a secret manager.

---

## 📁 Project Structure

<details>
<summary><b>Click to expand full repository tree</b></summary>

```text
ai-arena/
├── data/
│   └── config.example.json       # Empty config template (data/config.json is gitignored)
├── public/                       # Static SVG icons & assets
├── src/
│   ├── components/
│   │   ├── ChatPanel.jsx         # Prompt composer, attachments & synthesis output
│   │   ├── Dashboard.jsx         # Main arena grid layout
│   │   ├── Header.jsx            # Mode toggles & branding bar
│   │   ├── SettingsModal.jsx     # API key & parameter management
│   │   ├── SetupScreen.jsx       # First-run onboarding view
│   │   ├── StatusBar.jsx         # Live active-worker & key status indicators
│   │   ├── Toast.jsx             # Action feedback notifications
│   │   └── WorkerCard.jsx        # Animated streaming response card
│   ├── config/
│   │   └── models.js             # Boss + 9 Worker roster & smart routing helpers
│   ├── services/
│   │   ├── arena.js              # Parallel arena orchestration logic
│   │   └── nimClient.js          # Streaming SSE fetch client
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── server.js                     # Express 5 SSE proxy & round-robin key rotator
├── vite.config.js                # Port 3000 + /api proxy to port 3001
├── .env.example
├── .gitignore
├── LICENSE
└── package.json
```

</details>

---

## 🗺 Roadmap

- [ ] Add a 30s side-by-side streaming demo GIF & screenshots
- [ ] Optional `.env`-based key loading alongside UI config
- [ ] Per-worker latency, TTFT, and token-throughput badges
- [ ] Export comparison sessions as Markdown / JSON

---

## 🤝 Contributing

Pull requests and issues are welcome at [PNMS2026/ai-arena/issues](https://github.com/PNMS2026/ai-arena/issues).

## 📄 License

Released under the [MIT License](./LICENSE).

---

<div align="center">

Built by **[PNMS2026](https://github.com/PNMS2026)** • Explore more: [Seed Brain Lab](https://github.com/PNMS2026/seed-brain-lab) • [PatternX](https://github.com/PNMS2026/patternx) • [CosmoGen AI](https://github.com/PNMS2026/cosmogen-ai) • [Sentinel AI Auditor](https://github.com/PNMS2026/sentinel-ai-auditor)

</div>
