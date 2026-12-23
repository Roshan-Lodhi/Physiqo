# Physiqo — Wellness & Fitness Tracker

A full-stack fitness and wellness tracking web application built with **React, TypeScript, Vite, Tailwind CSS, and shadcn-ui** on the frontend, paired with a **Spring Boot 3.4.5 (Java 21) + MongoDB** REST API backend and stateless **JWT authentication**.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn-ui, Axios
- **Backend:** Java 21, Spring Boot 3.4.5, Spring Data MongoDB, Spring Security, JJWT
- **Database:** MongoDB (`physiqo` database)
- **Auth & Security:** Stateless JWT Bearer tokens, BCrypt password hashing, CORS configuration

## Key Modules & Features

- **Authentication & Guards:** Sign up, sign in, password recovery, route protection, and automatic token/401 handling
- **Dashboard & Theme:** Aggregated daily/weekly stats, dark/light theme toggle, and responsive layout
- **Core Tracking (CRUD + Persistence):** Meals, Workouts, Water Intake, Sleep Logs, Reminders, and Photo Progress
- **Planning & Insights:** Exercise Library, Workout Templates, AI Recommendations, Macro Calculator, Analytics (with CSV export), Wearables, Social feed/leaderboard, and Profile/Avatar management

## Project Structure

```text
├── src/                  # React + TypeScript frontend (routes, pages, API client, UI)
├── backend/              # Spring Boot 3.4.5 + Java 21 + MongoDB REST API
│   └── src/main/resources/application.yml
├── .env.example          # Environment variable template (never commit .env)
└── package.json
