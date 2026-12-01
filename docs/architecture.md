# NutriTrack AI - Project Architecture

## 1. System Overview
NutriTrack AI is a cross-platform mobile and web application designed to help parents monitor their child's nutrition, hydration, growth, and overall health. The system consists of a React Native (Expo) frontend for mobile and web, a RESTful FastAPI backend API for business logic and WHO benchmark calculations, and a relational database (MySQL with automatic local SQLite fallback) for data persistence.

## 2. Technology Stack

### Mobile & Web Frontend (`mobile/`)
- **Framework:** React Native (`0.86.x`) with **Expo SDK 57** & React Native Web
- **Language:** JavaScript (JSX)
- **UI Components:** React Native Paper (`MD3LightTheme`), `@expo/vector-icons`
- **Charts:** `react-native-chart-kit` + `react-native-svg`
- **Navigation:** React Navigation (Bottom Tabs & Stack)
- **Voice & Audio:** `expo-audio`, `expo-speech`, and Web Speech API fallback
- **Networking & Storage:** Axios (with automatic tunnel/LAN failover) and `AsyncStorage`

### Backend API (`backend/`)
- **Framework:** FastAPI (`0.95.2`), Pydantic (`<2.0.0`), Uvicorn
- **ORM:** SQLAlchemy (`2.0.34`)
- **Authentication:** JWT (`python-jose`), password hashing (`passlib`)
- **Clinical & AI Services:** WHO Growth & Nutrition Standards (`app/services/who_standards.py`), rule-based AI Recommendations (`app/routes/recommendations.py`), and NutriVoice AI NLP + audio transcription (`av`, `SpeechRecognition`)
- **Testing:** `pytest` + `httpx` (`TestClient`)

### Database (`database/`)
- **Type:** Relational
- **Primary Engine:** MySQL (`pymysql`), schema defined in `database/schema.sql`
- **Local Fallback:** SQLite (`backend/nutritrack.db`) when MySQL is unavailable

## 3. High-Level Architecture Diagram

```mermaid
graph TD
    A[Mobile & Web App - Expo / React Native] <-->|REST API JSON + Audio| B[Backend Server - FastAPI]
    B <-->|SQLAlchemy ORM| C[(MySQL / SQLite Fallback)]
    B <--> D[WHO Growth & Nutrition Standards]
    B <--> E[NutriVoice AI & Recommendations]
```

## 4. Folder Structure

- `mobile/`: React Native Expo project (`src/api/`, `src/context/`, `src/navigation/`, `src/screens/`, `src/utils/`).
- `backend/`: FastAPI server (`app/auth/`, `app/database/`, `app/models/`, `app/routes/`, `app/schemas/`, `app/services/`, `tests/`, `seed_foods.py`).
- `database/`: Relational MySQL schema (`schema.sql`).
- `docs/`: Technical documentation (`architecture.md`).
- `start_all.sh`: Unified local startup script (FastAPI + Cloudflare tunnel + Expo).

## 5. Security & Authentication
- Protected API endpoints require a valid Bearer JWT issued by `POST /auth/login`.
- Passwords are hashed using `passlib` before storage.
- Child data, meals, growth records, water logs, and reports are scoped to the authenticated parent account (`Parent`, `Nutritionist`, `Admin` roles).

## 6. Core Data Flows
1. **Meal & Barcode Logging:** User searches foods (`GET /meals/foods`) or scans a barcode (`GET /meals/foods/barcode/{barcode}`), creates/reuses a daily meal (`POST /meals/`), and adds items (`POST /meals/{meal_id}/items`) to update daily calorie/protein totals against WHO targets (`GET /meals/who-targets/{child_id}`).
2. **NutriVoice AI:** Client submits text (`POST /voice/assistant`) or recorded audio (`POST /voice/audio-query`); backend transcribes audio (via PyAV + `SpeechRecognition`), detects intent (`LOG_MEAL`, `WATER_TRACK`, `GROWTH_LOGGED`, `GROWTH_INFO`, `RECOMMENDATION`, `NAVIGATE`), updates records when requested, and returns text + spoken response payloads.
3. **WHO Growth Evaluation:** Parent logs height and weight (`POST /growth/`); backend computes BMI and evaluates WHO BMI-for-age Z-scores and percentiles (`GET /growth/{child_id}/who-assessment`).
