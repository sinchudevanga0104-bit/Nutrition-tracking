# NutriTrack AI – Project Plan

## Phase 1: Requirements Analysis & Architecture Design (Completed)
- [x] Inspect workspace
- [x] Create project directory structure
- [x] Create PROJECT_PLAN.md
- [x] Create TODO.md
- [x] Design architecture (docs/architecture.md)
- [x] Design database schema (database/schema.sql)

## Phase 2: System Setup & Backend Foundation (Completed)
- [x] Initialize Python virtual environment (`backend/venv`)
- [x] Install FastAPI dependencies (`backend/requirements.txt`)
- [x] Setup backend project structure (`app/main.py`, routes, models, schemas)
- [x] Configure MySQL database connection with SQLite fallback (`app/database/connection.py`)

## Phase 3: Database & Authentication (Completed)
- [x] Define `schema.sql` and SQLAlchemy models
- [x] Implement user models and schemas
- [x] Build authentication endpoints (Register, Login, Profile)
- [x] Implement JWT token generation and validation

## Phase 4: Mobile App Foundation (Completed)
- [x] Initialize Expo React Native project (SDK 57)
- [x] Install navigation and UI libraries (React Native Paper, React Navigation)
- [x] Setup folder structure (`mobile/src/api`, `context`, `navigation`, `screens`, `utils`)
- [x] Create basic navigation (Bottom Tabs, Stack)
- [x] Build Splash and Onboarding screens
- [x] Build Login and Registration screens with validation
- [x] Connect mobile auth to backend API

## Phase 5: Child Management Module (In Progress)
- [x] Backend: CRUD endpoints for Children
- [x] Mobile: Add Child screen with dietary preferences & allergies
- [ ] Mobile: Edit Child and Delete Child screens
- [x] Mobile: Child Selection screen (`ProfileScreen`)
- [x] Mobile: Child Profile screen (`ProfileScreen`)

## Phase 6: Food Database & Meal Tracking (Completed)
- [x] Backend: Food search, barcode lookup, and Meal CRUD endpoints
- [x] Mobile: Food Search (with category filters) and Barcode Scanner (`ScannerScreen`)
- [x] Mobile: Meal Tracking (`NutritionScreen`) and Add Meal (`AddMealScreen`) screens
- [x] Mobile: Calculate calories & macros from meals against WHO daily targets

## Phase 7: Nutrition & Growth Tracking (Completed)
- [x] Backend: Nutrition calculation and WHO nutritional target endpoints
- [x] Backend: Growth (Height, Weight, BMI) tracking & WHO assessment endpoints
- [x] Mobile: BMI Module and WHO Z-score / percentile assessment
- [x] Mobile: Growth Charts integration (`react-native-chart-kit`)
- [x] Mobile: Nutrition Dashboard and daily summary progress bars

## Phase 8: AI Recommendation & Voice Assistant (Completed)
- [x] Backend: Recommendation logic based on age, BMI, nutrition, and allergies
- [x] Backend: Expose recommendations & NutriVoice AI (`/voice/assistant`, `/voice/audio-query`) via API
- [x] Mobile: Recommendations screen & NutriVoice AI Assistant screen (`VoiceAssistantScreen`)

## Phase 9: Dashboard & Additional Features (Completed)
- [x] Backend: Dashboard summary and Water tracking endpoints
- [x] Mobile: Home Dashboard (Cards, NutriVoice banner, Insights, Pull-to-refresh)
- [x] Mobile: Water Tracking and Goals (`WaterTrackerScreen`)
- [x] Mobile: Hydration reminders (audio chime & browser notifications on web)

## Phase 10: Reports & Polish (In Progress)
- [x] Backend: CSV report export endpoint (`GET /reports/{child_id}/export`)
- [ ] Backend: PDF report export endpoint
- [x] Mobile: CSV export trigger in Profile screen
- [x] UI/UX polishing, responsive layouts, input validation, and backend pytest suite (27 tests)
- [x] Documentation (`README.md`, `docs/architecture.md`, `database/schema.sql`)
