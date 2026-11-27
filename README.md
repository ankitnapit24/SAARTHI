# SAARTHI — AI-Powered Accessibility Web Application

SAARTHI is a modular AI-powered accessibility platform engineered for blind, low-vision, non-verbal, and hearing-impaired users.

---

## Architecture & Modules

- **SEE (Primary & Flagship):** Real-time object detection, OCR & document reading, VLM scene description, Visual Q&A.
- **EXPRESS:** AAC communication board, custom phrases, multilingual speech synthesis.
- **SPEAK:** Real-time speech-to-text, live captions, environmental sound alerts.
- **Chotuu:** Lightweight contextual navigation assistant.

---

## Project Structure

```
SAARTHI/
├── backend/                  # FastAPI + SQLAlchemy 2.x async backend
│   ├── app/
│   │   ├── main.py           # FastAPI entry point & lifespan
│   │   ├── core/             # Config, database, security, exception handlers
│   │   ├── models/           # SQLAlchemy models
│   │   ├── schemas/          # Pydantic v2 schemas
│   │   └── api/v1/           # API routes (health, modules)
│   ├── tests/                # Pytest async test suite
│   └── alembic/              # Database migration versioning
├── frontend/                 # Vite + React 18 + TypeScript + Tailwind CSS
│   ├── src/
│   │   ├── core/             # Hardware services (camera, audio, speech, storage, API)
│   │   ├── store/            # Zustand stores (accessibility, device permissions)
│   │   ├── components/       # Accessible UI primitives & layout
│   │   └── modules/          # Module views (home, see, express, speak, settings)
│   └── tests/                # Hardware & service verification tests
└── package.json              # Root workspace management
```

---

## Getting Started

### Prerequisites
- **Node.js:** v18+ (tested on Node v24)
- **Python:** 3.11+ (tested on Python 3.14 on Windows)
- **Git**

---

### Backend Setup & Execution

```powershell
# Navigate to backend directory
cd backend

# Create Python virtual environment (if not already present)
python -m venv .venv

# Activate virtual environment
.\.venv\Scripts\Activate.ps1

# Run backend tests
$env:PYTHONPATH="backend"
pytest backend/tests -v

# Start backend server
uvicorn app.main:app --app-dir backend --reload --port 8000
```
- Health Check: `http://127.0.0.1:8000/api/health`
- Swagger Documentation: `http://127.0.0.1:8000/docs`

---

### Frontend Setup & Execution

```powershell
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Run TypeScript type check
npm run lint

# Run hardware & service unit tests
node tests/verify_services.cjs

# Build production bundle
npm run build

# Start development server
npm run dev
```
- Web Application: `http://127.0.0.1:5173`

---

## Accessibility Principles

1. **High Contrast:** Black & Yellow high-visibility color scheme meeting WCAG 2.1 AAA contrast guidelines.
2. **Keyboard Navigable:** Visible 4px focus outlines, SkipToContent link, and full tab-index navigation.
3. **Screen Reader Semantic:** Dedicated polite and assertive `aria-live` regions for announcements and urgent hazard warnings.
4. **Touch Friendly:** Minimum 48px touch targets for buttons and interactive controls.
5. **Zero Persistent Media Storage:** Video frames and audio streams are processed in transient memory; no private recordings are stored or uploaded without explicit user action.
