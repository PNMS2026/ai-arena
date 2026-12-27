# AI Arena

**Multi-Model AI Comparison & Orchestration Studio**

AI Arena is a sleek React 19 + Express web app for running and comparing multiple AI models side by side via NVIDIA NIM streaming completions, complete with round-robin API key rotation, live worker cards, chat history, and animated UI transitions.

---

## Features

- **Side-by-Side Model Arena:** Stream responses from multiple configured models in parallel.
- **Round-Robin API Key Proxy:** Express backend (`server.js`) proxies streaming SSE requests to `https://integrate.api.nvidia.com/v1/chat/completions` and rotates through your configured keys.
- **Interactive Setup & Settings UI:** First-run setup screen, model settings modal, worker status cards, status bar, and toast notifications.
- **Modern Frontend Stack:** React 19, Vite 8, Framer Motion, Lucide icons, and Markdown rendering (`marked`).

---

## Security Notice

- API keys entered in the UI are saved locally in `data/config.json`.
- `data/config.json` is listed in `.gitignore` — **never commit or share it publicly**.
- Before hosting AI Arena on the public internet, add authentication, HTTPS, and move API key storage into server-side environment variables or a secret manager (do not expose an unauthenticated key proxy publicly).

---

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Backend Proxy (Terminal 1)

```bash
npm run server
# Runs Express API proxy on http://localhost:3001
```

### 3. Start Frontend Dev Server (Terminal 2)

```bash
npm run dev
# Runs Vite UI on http://localhost:3000 (proxies /api -> localhost:3001)
```

### 4. Configure Your Keys

Open `http://localhost:3000`, enter one or more [NVIDIA NIM API keys](https://build.nvidia.com/) in the Setup screen, and start comparing models!

### Build for Production

```bash
npm run build
npm run preview
```

### Lint

```bash
npm run lint
```

---

## Project Structure

```text
ai-arena/
├── data/
│   └── config.example.json   # Empty template (config.json is gitignored)
├── public/
├── src/
│   ├── components/           # Dashboard, ChatPanel, WorkerCard, SetupScreen, SettingsModal...
│   ├── config/models.js      # Model definitions
│   └── services/             # Arena orchestrator & NIM streaming client
├── server.js                 # Express 5 SSE proxy + round-robin key rotation
├── vite.config.js            # Port 3000 + /api proxy to port 3001
└── package.json
```

---

## Publishing Ideas

- **Live Demo:** Deploy frontend to **Vercel / Netlify** and backend (with auth + env vars) to **Render / Railway / Fly.io**
- **Showcase:** Product Hunt, `r/webdev`, `r/SideProject`, short 30s side-by-side streaming screen recording

---

## License

MIT License — see [LICENSE](./LICENSE).
