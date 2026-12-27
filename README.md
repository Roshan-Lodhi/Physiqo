# PHYSIQO – Full-Stack Fitness & Nutrition Tracker

**Craft Your Ultimate Self.** PHYSIQO is a full-stack fitness, nutrition, and wellness tracking platform powered by a **React 18 + TypeScript + Vite + Tailwind CSS** frontend and a **Java 21 + Spring Boot 3.4.5 + Spring Data MongoDB** REST API backend.

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-Bundler-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Utility_UI-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.4.5-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Java](https://img.shields.io/badge/Java-21_LTS-ED8B00?logo=openjdk&logoColor=white)](https://openjdk.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Spring_Data-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)

---

## Tech Stack

### Frontend (Repository Root)
- **Framework**: React 18, TypeScript, Vite
- **Styling & UI**: Tailwind CSS with custom accessible React/ARIA UI primitives in `src/components/ui/` (dark & light theme support)
- **HTTP & Auth**: Native `fetch` client (`src/api/axiosConfig.ts`) with `AbortController` timeouts, JWT Bearer token handling, and `ProtectedRoute` guard
- **State & Routing**: React Router v6, TanStack Query

### Backend (`backend/`)
- **Runtime**: Java 21, Spring Boot 3.4.5, Maven Wrapper (`mvnw` / `mvnw.cmd`)
- **Database**: Spring Data MongoDB (`mongodb://localhost:27017/physiqo`)
- **Security**: Spring Security (stateless), BCrypt password hashing, JJWT (`0.12.6`) Bearer authentication, global CORS (`http://localhost:5173`, `http://localhost:5174`, `CORS_ALLOWED_ORIGINS`)
- **Validation & Errors**: Jakarta Validation + `@RestControllerAdvice` returning consistent `{ message, status }` JSON payloads

---

## Features

- **Authentication**: Sign Up, Sign In, and Forgot Password (`/auth`) backed by `/api/auth/*`
- **Dashboard (`/dashboard`)**: Smart Streak & Consistency Score card (`/api/dashboard/streak`), daily calories, workouts, weekly progress, weight, water intake, and sleep summary
- **Meal Log (`/meals`)**: Full CRUD with 1-click Indian Diet Quick-Add Presets (`Roti`, `Dal`, `Paneer`, `Poha`, `Boiled Eggs`, `Rice`, `Curd`) + instant local nutrition lookup
- **Workouts (`/workouts`)**: Full CRUD with exercise sets/reps/weights and automatic calorie calculation
- **Water (`/water`) & Sleep (`/sleep`)**: Quick-add hydration tracking, goal setting, sleep logs, and averages
- **Macro Calculator (`/macros`) & Profile (`/profile`)**: Body Weight & TDEE Trend tracking (`/api/weights`), auto-recalculated daily targets, goal persistence, and avatar upload
- **Exercise Library (`/exercises`) & Templates (`/templates`)**: Exercise guides with animations and reusable workout templates
- **Photo Progress (`/photos`), Reminders (`/reminders`), Analytics (`/analytics`), Wearables (`/wearables`), AI Plans (`/ai-recommendations`), and Community (`/social`)**

---

## Prerequisites
- **Node.js** (18+) and **npm**
- **Java 21** (no global Maven install required; `backend/` includes `mvnw` / `mvnw.cmd`)
- **MongoDB** running locally on `mongodb://localhost:27017/physiqo` (or set `MONGODB_URI`)

---

## Getting Started

### 1. Configure Environment Variables

Copy `.env.example` to `.env` in the repository root and update values as needed:

```sh
cp .env.example .env
```

Default frontend API base URL:

```env
VITE_API_BASE_URL="http://localhost:8080/api"
```

### 2. Start the Backend (`backend/`)

```powershell
cd backend
.\mvnw.cmd clean package -DskipTests
java -jar target\physiqo-backend-0.0.1-SNAPSHOT.jar
```

Verify health check:

```sh
curl http://localhost:8080/api/ping
# {"status":"ok"}
```

Optional backend environment overrides (`backend/src/main/resources/application.yml`):
- `PORT` (default `8080`)
- `MONGODB_URI` (default `mongodb://localhost:27017/physiqo`)
- `JWT_SECRET`
- `JWT_EXPIRATION_MS` (default `604800000`)

### 3. Start the Frontend (Repository Root)

```sh
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

---

## Build & Verification Commands

### Frontend
```powershell
npx tsc --noEmit
npm run build
```

### Backend
```powershell
cd backend
.\mvnw.cmd clean package -DskipTests
```

---

## REST API Overview

- **Public**: `GET /api/ping`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`
- **Authenticated (Bearer JWT)**:
  - `/api/profile`, `POST /api/profile/avatar`, `/api/goals`
  - `/api/meals`, `/api/workouts`, `/api/water`, `/api/sleep`, `/api/photos`, `/api/reminders`
  - `/api/templates`, `/api/workout-plans`, `/api/meal-plans`, `/api/wearables`, `/api/exercises`
  - `/api/dashboard/streak`, `/api/weights`
  - `/api/social/feed`, `/api/social/users`, `/api/social/leaderboard`, `/api/social/share`, `/api/social/like/{id}`, `/api/social/follow/{id}`
