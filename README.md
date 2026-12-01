# NutriTrack AI

A full-stack **Child Nutrition & Growth Tracking Platform** built with **FastAPI** and **React Native (Expo)**. NutriTrack AI helps parents monitor their child's daily meals, hydration, WHO growth benchmarks, and personalized nutrition insights—including hands-free voice logging via **NutriVoice AI**.

---

## Features

- **Parent Authentication & Multi-Child Profiles**: JWT-based registration/login (`POST /auth/register`, `POST /auth/login`) with client-side validation and password visibility toggles, plus child profile management with dietary preferences, allergies, blood group, and activity levels (`/children/`).
- **Food Database, Search & Meal Tracking**: Debounced searchable food database (`/meals/foods`) with category filter chips, full macro badges (calories, protein, carbs, fat), barcode lookup (`/meals/foods/barcode/{barcode}`) with mobile scanner (`ScannerScreen`), daily meal plate tracking across Breakfast, Lunch, Snacks, and Dinner, actionable empty-plate prompts, and calorie/protein progress against age-appropriate WHO/FAO daily targets (`/meals/who-targets/{child_id}`).
- **WHO Growth Standards & Charts**: Height, weight, and BMI logging (`/growth/`) with date/range validation, WHO BMI-for-age Z-score and percentile evaluation (`/growth/{child_id}/who-assessment`), and responsive multi-line comparison charts.
- **Water & Hydration Tracker**: Daily water intake logging, customizable targets & reminder intervals (`/water/`), and validated quick/custom intake inputs.
- **NutriVoice AI Assistant**: Conversational text (`/voice/assistant`) and audio upload (`/voice/audio-query`) assistant supporting meal logging, water logging, growth queries, navigation, and recipe suggestions, with spoken TTS replies.
- **AI Recommendations & Dashboard**: Responsive daily health snapshot (`/dashboard/{child_id}`) with pull-to-refresh and retryable error states, plus personalized food/activity recommendations (`/recommendations/{child_id}`).
- **Health Report Export**: Downloadable CSV nutrition & growth report (`/reports/{child_id}/export`).

---

## Technology Stack

### Mobile & Web Frontend (`mobile/`)
- **Framework**: React Native (`0.86.x`) with **Expo SDK 57** (`expo ^57.0.31`, React `19.x`, `react-native-web`)
- **UI Library**: React Native Paper (`^5.12.3`), `@expo/vector-icons`
- **Navigation**: React Navigation (Bottom Tabs & Stack)
- **Charts & Media**: `react-native-chart-kit`, `react-native-svg`, `expo-audio`, `expo-speech`
- **Networking & Storage**: Axios (`apiClient` with automatic LAN/tunnel failover), `@react-native-async-storage/async-storage`

### Backend API (`backend/`)
- **Framework**: FastAPI (`0.95.2`) + Pydantic (`<2.0.0`) + Uvicorn (`0.27.1`)
- **ORM & Database**: SQLAlchemy (`2.0.34`), PyMySQL (`1.1.0`) with automatic local SQLite (`backend/nutritrack.db`) fallback when MySQL is unavailable
- **Auth & Security**: `python-jose`, `passlib`
- **Voice Processing**: `av` (PyAV), `SpeechRecognition`
- **Testing**: `pytest` + `httpx` (`TestClient`)

---

## Project Structure

```text
Nutrition-tracking/
├── backend/
│   ├── app/
│   │   ├── auth/            # JWT & password hashing utilities
│   │   ├── database/        # SQLAlchemy connection (MySQL + SQLite fallback)
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── routes/          # FastAPI routers (auth, children, meals, growth, water, voice, dashboard, recommendations, reports)
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   └── services/        # WHO growth & nutrition standards
│   ├── tests/               # Pytest test suite
│   ├── seed_foods.py        # Seeds initial Indian & staple foods + barcodes
│   └── requirements.txt
├── database/
│   └── schema.sql           # Relational MySQL schema
├── docs/
│   └── architecture.md      # Architecture & data flow documentation
├── mobile/
│   ├── src/
│   │   ├── api/             # Axios client & error formatting
│   │   ├── context/         # AuthContext & ChildContext
│   │   ├── navigation/      # AppNavigator & MainNavigator
│   │   ├── screens/         # Dashboard, Nutrition, AddMeal, VoiceAssistant, WaterTracker, Growth, Recommendations, Profile, etc.
│   │   └── utils/           # Client-side validation helpers
│   ├── App.js
│   └── package.json
└── start_all.sh             # Unified startup script (FastAPI + Cloudflare tunnel + Expo)
```

---

## Setup & Running Locally

### 1. Backend Setup
```bash
cd backend
python3.12 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
# Additional packages used by voice audio processing & FastAPI TestClient:
pip install av SpeechRecognition "httpx<0.28"
```

*(Optional)* Configure MySQL in `backend/.env` (`MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DB`, or `DATABASE_URL`). If MySQL is not running, the backend automatically falls back to a local SQLite database at `backend/nutritrack.db`.

Seed the food catalog and run the backend test suite:
```bash
python seed_foods.py
pytest
```

Start the FastAPI server manually:
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
API docs will be available at `http://127.0.0.1:8000/docs`.

### 2. Mobile / Web Setup
```bash
cd mobile
npm install
```

Start Expo:
```bash
npx expo start --port 8085 -c
```
- **Web**: Open `http://localhost:8085`
- **Mobile (Expo Go)**: Scan the terminal QR code (or run `npm run tunnel` for remote device access)

### 3. One-Command Startup (macOS/Linux)
From the repository root, run:
```bash
./start_all.sh
```
This starts the FastAPI backend on port `8000`, optionally opens a `cloudflared` tunnel for mobile devices, and launches Expo on port `8085`.

---

## Testing & Verification

- **Backend Unit & API Tests**:
  ```bash
  cd backend
  ./venv/bin/pytest
  ```
- **API Interactive Docs**: Open `http://127.0.0.1:8000/docs` while the FastAPI server is running.
- **Web App**: Open `http://localhost:8085` while Expo is running.
