# SAARTHI — Production Deployment Guide (100% Free Tier)   

This guide walks you through deploying **SAARTHI** for free on **Render** (FastAPI Backend) and **Vercel** (React + Vite Frontend).

---

## Architecture Overview

```
┌─────────────────────────────────┐       HTTPS REST / WebSocket       ┌────────────────────────────────┐
│         Vercel (Frontend)       │ ─────────────────────────────────> │         Render (Backend)       │
│  • React 18 + TypeScript + Vite │                                    │  • FastAPI + Python 3.11       │
│  • Client-side YOLOv8 (ONNX)    │ <───────────────────────────────── │  • Scene Description & VQA     │
│  • Web Speech & Web Audio APIs  │        CORS Enabled ("*")          │  • SQLite / Free PostgreSQL    │
└─────────────────────────────────┘                                    └────────────────────────────────┘
```

---

## Part 1: Deploy Backend to Render (Free Tier)

Render provides free hosting for web services and background tasks.

### Method A: 1-Click Blueprint (Recommended)

1. Sign up or log in at [render.com](https://render.com).
2. Click **New +** > **Blueprint**.
3. Connect your GitHub repository: `https://github.com/ankitnapit24/SAARTHI`.
4. Render will automatically detect `render.yaml` and configure:
   - **Service Name**: `saarthi-backend`
   - **Runtime**: `Python 3.11.9`
   - **Root Directory**: `backend`
   - **Build Command**: `pip install --upgrade pip && pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`
   - **Plan**: `Free`
5. Click **Apply**.
6. When deployment finishes, copy your Render URL (e.g. `https://saarthi-backend.onrender.com`).

---

### Method B: Manual Web Service Setup

If you prefer setting it up manually:

1. Click **New +** > **Web Service**.
2. Select your repository.
3. Configure the settings:
   - **Name**: `saarthi-backend`
   - **Region**: `Oregon (US West)` or nearest to you
   - **Branch**: `main`
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install --upgrade pip && pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`
   - **Instance Type**: `Free`
4. Add **Environment Variables** (under *Advanced* or *Environment* tab):
   | Key | Value | Description |
   |---|---|---|
   | `PYTHON_VERSION` | `3.11.9` | Ensures compatible Python runtime |
   | `ENVIRONMENT` | `production` | Enables production optimizations |
   | `DEBUG` | `false` | Disables debug logs |
   | `CORS_ORIGINS` | `*` | Allows requests from your Vercel frontend |
   | `DATABASE_URL` | `sqlite+aiosqlite:///./saarthi.db` | Zero-setup persistent/ephemeral SQLite |
   | `SCENE_DESCRIPTION_ENGINE` | `auto` | Automatically uses Gemini Flash > HF > BLIP > Heuristic |
   | `GEMINI_API_KEY` | `AIzaSy...` | **Recommended:** Free Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey) for full neural vision & VQA with 0 MB RAM usage |
   | `HF_TOKEN` | *(optional)* | Free Hugging Face token for serverless BLIP fallback |
5. Click **Create Web Service** (or Save Changes).

---

### Enabling Full AI Vision (Humans, Clothes, Objects) on Free Tier:
Render free tier limits RAM to 512MB (loading local heavy PyTorch models causes OOM crashes).
To enable full neural vision (detecting humans, what they are wearing, classroom/room objects, and answering visual questions):
1. Go to [Google AI Studio (API Keys)](https://aistudio.google.com/app/apikey).
2. Click **Create API Key** (it is 100% free with 1,500 requests/day, no credit card required).
3. In your Render Dashboard:
   - Click on your backend service (`saarthi-backend`).
   - Go to the **Environment** tab.
   - Add Environment Variable:
     - **Key**: `GEMINI_API_KEY`
     - **Value**: *(paste your API key)*
   - Set `SCENE_DESCRIPTION_ENGINE` to `auto`.
   - Click **Save Changes**.
4. Render will restart in ~30 seconds. Your live app on Vercel will immediately start describing people, clothes, and scene details with full neural vision!

---

### Database Options (100% Free)

You have two database choices:

1. **Option 1: Zero-Setup SQLite (Default)**
   - Already configured: `DATABASE_URL=sqlite+aiosqlite:///./saarthi.db`.
   - Requires zero accounts, zero credit cards, and zero external services.
   - Ideal for demonstrations and hackathons.

2. **Option 2: Free Managed PostgreSQL (Supabase / Render / Neon)**
   - If you want a permanent cloud database that never resets when Render spins down:
     1. Create a free PostgreSQL database on [Supabase](https://supabase.com) or [Neon.tech](https://neon.tech).
     2. Copy the connection string (e.g. `postgresql://user:password@ep-xyz.neon.tech/saarthi?sslmode=require`).
     3. In Render, set the environment variable:
        ```
        DATABASE_URL=postgresql+asyncpg://user:password@ep-xyz.neon.tech/saarthi?sslmode=require
        ```
        *(Note: SAARTHI automatically translates `postgres://` or `postgresql://` to `postgresql+asyncpg://`)*.

---

### Verify Backend Health

Once deployed, open:
`https://<your-render-backend-name>.onrender.com/api/health`

You should see:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "version": "0.1.0",
    "environment": "production",
    "database": {
      "status": "healthy",
      "engine": "sqlite+aiosqlite"
    },
    "modules_registered": ["core", "see", "express", "speak"]
  },
  "error": null
}
```

---

## Part 2: Deploy Frontend to Vercel (Free Tier)

1. Sign up or log in at [vercel.com](https://vercel.com).
2. Click **Add New...** > **Project**.
3. Import your GitHub repository: `https://github.com/ankitnapit24/SAARTHI`.
4. In the **Configure Project** screen:
   - **Framework Preset**: `Vite`
   - **Root Directory**: Click *Edit* and select **`frontend`** *(or leave as root `/` — our configuration supports both!)*
   - **Build Command**: `npm run build` *(default)*
   - **Output Directory**: `dist` *(default)*
5. Expand **Environment Variables** and add:
   | Key | Value |
   |---|---|
   | `VITE_API_BASE_URL` | `https://<your-backend-app>.onrender.com/api` |
   *(Replace with your actual Render backend URL including the `/api` path)*.
6. Click **Deploy**.

Vercel will compile the React app, bundle the ONNX WebAssembly binaries, set the required SharedArrayBuffer security headers, and deploy to your custom `https://saarthi-xyz.vercel.app` URL!

---

## Part 3: Verification Checklist

| Feature | Verification Step |
|---|---|
| **Health Check** | Open `https://<render-url>/api/health` — Returns status 200 `healthy`. |
| **SEE (Object Detection)** | Open `https://<vercel-url>/see` -> Object detection runs on-device using WebAssembly. |
| **SEE (Scene Description & VQA)** | Capture an image -> Hits Render backend `/api/see/describe-scene` and returns description. |
| **EXPRESS (Voice Assistant)** | Open `https://<vercel-url>/express` -> Update profile & test Voice Q&A in English and Hindi. |
| **SPEAK (Live Captions & SED)** | Open `https://<vercel-url>/speak` -> Click *Start Hearing Assistance* -> Live transcription in English & Hindi. |

---

## Free-Tier Notes & Tips

- **Render Cold Starts**: On the free tier, Render automatically spins down services after 15 minutes of inactivity. The first request after inactivity may take 30–45 seconds to wake up. Subsequent requests respond instantly.
- **WASM Security Headers**: Both `vercel.json` files have `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless` configured, ensuring YOLOv8 and Tesseract OCR run at full multithreaded speed in production.
