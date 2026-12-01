# NutriTrack AI - TODO List

## Phase 1: Planning (Completed)
- [x] Create project structure
- [x] Create PROJECT_PLAN.md
- [x] Create TODO.md
- [x] Create architecture documentation (`docs/architecture.md`)
- [x] Create database schema SQL file (`database/schema.sql`)

## Phase 2: Backend Setup (Completed)
- [x] Initialize Python virtual environment (`backend/venv`)
- [x] Install FastAPI, Uvicorn, SQLAlchemy, PyMySQL, etc.
- [x] Create `app/main.py`
- [x] Setup database connection config with MySQL + SQLite fallback
- [x] Test FastAPI health check endpoint (`GET /`)

## Phase 3: Database & Authentication (Completed)
- [x] Align `schema.sql` and SQLAlchemy models
- [x] Create SQLAlchemy models for Users
- [x] Create Pydantic schemas for Auth
- [x] Implement JWT token utility (`app/auth/security.py`)
- [x] Create `POST /auth/register`
- [x] Create `POST /auth/login`
- [x] Create `GET /auth/profile`

## Phase 4: Mobile App Foundation (Completed)
- [x] Initialize Expo React Native app (`mobile/`, SDK 57)
- [x] Install `react-navigation`, `axios`, `@react-native-async-storage/async-storage`, `react-native-paper`
- [x] Setup folder structure inside `mobile/src`
- [x] Create Bottom Tab & Stack Navigators (`MainNavigator.js`, `AppNavigator.js`)
- [x] Create Splash Screen
- [x] Create Onboarding Screen
- [x] Create Login & Registration Screens with input validation
- [x] Implement mobile Auth Context using AsyncStorage

## Phase 5: Child Management (In Progress)
- [x] Backend: Children CRUD endpoints
- [x] Mobile: API calls & `ChildContext` for Children
- [x] Mobile: Add Child UI (`AddChildScreen.js`)
- [ ] Mobile: Edit/Delete Child UI
- [x] Mobile: Child Selection UI (`ProfileScreen.js`)

## Phase 6: Food & Meals (Completed)
- [x] Backend: Food search, barcode lookup, & Meal CRUD endpoints
- [x] Backend: Sample Indian & staple food dataset script (`seed_foods.py`)
- [x] Mobile: Food Search UI with category filters & barcode scanner (`AddMealScreen.js`, `ScannerScreen.js`)
- [x] Mobile: Meal Tracking & Add Meal UI (`NutritionScreen.js`: Breakfast, Lunch, Snacks, Dinner)

## Phase 7: Nutrition & Growth (Completed)
- [x] Backend: Calculate calories, macros, BMI, and WHO assessment endpoints
- [x] Mobile: WHO Growth Standards & BMI UI (`GrowthScreen.js`)
- [x] Mobile: Growth Charts UI (`react-native-chart-kit`)
- [x] Mobile: Nutrition Dashboard UI (`NutritionScreen.js`)

## Phase 8: Recommendations & Voice Assistant (Completed)
- [x] Backend: Rules-based recommendation engine & NutriVoice AI (`/recommendations`, `/voice`)
- [x] Mobile: Recommendations UI (`RecommendationsScreen.js`) & NutriVoice AI UI (`VoiceAssistantScreen.js`)

## Phase 9: Dashboard & Water (Completed)
- [x] Backend: Dashboard summary & Water tracking endpoints
- [x] Mobile: Home Dashboard UI (`DashboardScreen.js`)
- [x] Mobile: Water Tracking & Reminder Settings UI (`WaterTrackerScreen.js`)

## Phase 10: Reports & Notifications (In Progress)
- [x] Backend: CSV report export endpoint (`GET /reports/{child_id}/export`)
- [ ] Backend: Native PDF report export endpoint
- [ ] Mobile: Native push notifications (`expo-notifications`) beyond web/in-app alerts
- [x] Mobile: CSV Report export trigger (`ProfileScreen.js`)

## Phase 11: Testing & Polish (In Progress)
- [x] Write backend unit & API tests (`backend/tests/`, 27 passing tests)
- [ ] Write automated mobile UI tests (Jest / React Native Testing Library)
- [x] Polish UI/UX (Healthcare theme, empty states, loading/error banners, responsive layouts)
- [x] Update documentation (`README.md`, `docs/architecture.md`, `database/schema.sql`)
