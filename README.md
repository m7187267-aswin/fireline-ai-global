# FIRELINE AI — Global Multi-Agentic Forest Fire & Multi-Hazard Platform

> *"Predict the unpredictable. Contain the uncontrollable."* — **OOTY HACKS 2026 · Mission 01: The Fireline**

A real-world, multi-agentic AI wildfire & hill-hazard command center supporting **any forest worldwide** with live Open-Meteo weather, real DEM terrain elevations, 24-hour sunrise/sunset/peak-fire forecasts, Tamil/English toggle, voice audio guide, and instant fire/landslide alerts.

## Key Features
- **Global Forest Search (`/api/search`)**: Search and monitor any forest worldwide (*Ooty & Nilgiris, Mudumalai, Bandipur, Jim Corbett, Sundarbans, Amazon, California Sierra, Australia Blue Mountains, Black Forest, Congo, Borneo*, or any location on Earth).
- **Real-World Live Weather & DEM (`/api/weather` & `/api/elevation`)**: Live temperature, humidity, wind, rain, local sunrise/sunset, 24-hour peak fire danger window, and real elevation slopes with automatic offline fallback.
- **5 Autonomous AI Agents (`src/lib/agents/`)**:
  1. **Sentinel Agent** — FWI, dryness index, wind push vector, anomalies & fog alerts.
  2. **Oracle Agent** — Spatial Ignition Risk heatmap (0–100) & Top-5 danger hotspots.
  3. **PyroSim Agent** — Rothermel-inspired 2D Cellular Automata comparing **No AI** vs. **Fireline AI**.
  4. **Strategist Agent** — Optimal curved AI Fireline break & terrain-aware **A\*** dispatch routing.
  5. **Commander Agent** — Closed-loop orchestration, adaptive re-planning, and offline **Ask AI** Q&A.
- **Multi-Hazard Safety Guide**: Live assessments for **Forest Fire, Landslide, Dense Fog, High Wind/Tree Fall, and Flash Flood** — when they may happen, signs, and actions in **English & Tamil**.
- **Accessible for Everyone**: Traffic-light safety banner, `தமிழ் / EN` toggle, **Web Audio alerts**, **Browser Notifications**, and **Voice Read-Aloud**.

## Deploy to GitHub → Render (Free Public HTTPS Link)
1. Push this project to a new GitHub repository (**do NOT upload `node_modules/` or `.next/`**).
2. Go to [https://render.com](https://render.com) → Sign in with GitHub → **New +** → **Web Service** (or **Blueprint** using `render.yaml`).
3. Select your GitHub repository and verify these settings:
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npx next start -H 0.0.0.0 -p $PORT`
   - **Environment Variables:** `NODE_VERSION = 20`, `NODE_ENV = production`
4. Click **Deploy Web Service**. Render gives you a free public `https://fireline-ai-global.onrender.com` link that anyone can open from Google/mobile/laptop!

## Local Run
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.
