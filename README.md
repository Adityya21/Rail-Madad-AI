<div align="center">

# 🚆 Rail Madad AI

### AI-powered complaint management for Indian Railways

<p>
  <img src="https://img.shields.io/badge/Next.js_14-black?style=flat-square&logo=next.js" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/TailwindCSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img src="https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=flat-square&logo=drizzle&logoColor=black" />
  <img src="https://img.shields.io/badge/Google_Gemini-8E75B2?style=flat-square&logo=google&logoColor=white" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/License-MIT-22c55e?style=flat-square" />
</p>

<p><i>Every complaint classified. Every grievance tracked. Every passenger heard.</i></p>

</div>

---

## Overview

Rail Madad AI replaces the traditional complaint black hole with an intelligent, end-to-end grievance system. When a passenger submits a complaint, **Google Gemini AI** instantly classifies it, routes it to the right department, and keeps the passenger updated in real time — no manual triage, no lost tickets.

Three roles. One system. Full visibility.

---

## ✨ Features

| | Feature | Description |
|---|---|---|
| 🤖 | **AI Classification** | Gemini auto-categorizes complaints by type, urgency & department |
| 📡 | **Real-time Tracking** | Live status updates & notifications at every stage |
| 👥 | **Role-based Dashboards** | Tailored views for passengers, staff, and admins |
| 💬 | **24/7 AI Chatbot** | Conversational assistant for passenger guidance |
| 📎 | **File Attachments** | Upload photos or documents with any complaint |
| 📊 | **Analytics Dashboard** | Resolution rates, trends & department performance |
| 🔐 | **Secure Auth** | JWT authentication with bcrypt password hashing |

---

## 🛠️ Tech Stack

```
Frontend    →  Next.js 14  ·  TypeScript  ·  TailwindCSS  ·  ShadCN UI
Backend     →  Next.js API Routes
Database    →  SQLite (dev)  ·  PostgreSQL (prod)
ORM         →  Drizzle ORM
AI          →  Google Gemini AI
Auth        →  JWT + bcrypt
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A [Google Gemini API key](https://ai.google.dev/)

### 1. Clone & install

```bash
git clone https://github.com/<your-username>/rail-madad-ai.git
cd rail-madad-ai
npm install
```

### 2. Configure environment

Create a `.env` file in the project root:

```env
DATABASE_URL="file:./sqlite.db"
JWT_SECRET="your-secret-key-here"
GEMINI_API_KEY="your-gemini-api-key"
```

### 3. Initialize the database

```bash
npm run db:migrate   # apply schema migrations
npm run db:seed      # load sample data
```

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and you're in.

---

## 🔑 Default Credentials

| Role | Email | Password |
|------|-------|----------|
| 👑 Admin | `admin@railmadad.com` | `password123` |
| 🛠️ Staff | `staff1@railmadad.com` | `password123` |
| 🧳 Passenger | `passenger1@example.com` | `password123` |

> ⚠️ Change all credentials before any production deployment.

---

## 📖 How It Works

### Passenger — filing a complaint

1. Log in and go to **Complaints → New Complaint**
2. Describe the issue in plain language
3. Gemini AI suggests a category and priority automatically
4. Attach photos or documents (optional)
5. Submit — a tracking ID is issued immediately

### Staff — managing complaints

- View complaints assigned to your department
- Update status, add internal notes, escalate if needed

### Admin — full control

- Reroute complaints across departments
- Monitor analytics and SLA compliance
- Manage users and system settings

---

## 🔌 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/login` | Authenticate, receive JWT |
| `POST` | `/api/auth/register` | Register a new user |
| `GET` | `/api/complaints` | List complaints (role-filtered) |
| `POST` | `/api/complaints` | File a new complaint |
| `PATCH` | `/api/complaints/:id` | Update status or notes |
| `POST` | `/api/upload` | Attach files to a complaint |
| `GET` | `/api/analytics` | Reporting data (admin only) |

---

## 🗄️ Database

```bash
npm run db:migrate    # apply pending migrations
npm run db:seed       # seed with sample data
npm run db:studio     # open Drizzle Studio (visual browser)
npm run db:fresh      # ⚠️ full reset + re-seed
```

Uses **SQLite** locally (zero setup) and **PostgreSQL** in production. Switch by updating `DATABASE_URL`.

---

## 📜 Scripts

```bash
npm run dev           # development server → localhost:3000
npm run build         # production build
npm run start         # production server
npm run db:migrate    # run migrations
npm run db:seed       # seed sample data
npm run db:studio     # Drizzle Studio GUI
npm run db:fresh      # reset & re-seed (destructive)
```

---

## 🗂️ Project Structure

```
rail-madad-ai/
├── app/
│   ├── (auth)/             # login & register
│   ├── dashboard/          # role-based views
│   ├── complaints/         # filing & tracking
│   └── api/                # route handlers
├── components/             # ShadCN UI components
├── lib/
│   ├── db/                 # Drizzle schema & migrations
│   ├── ai/                 # Gemini integration
│   └── auth/               # JWT helpers
└── public/                 # static assets
```

---

## 🤝 Contributing

```bash
# fork → branch → change → PR
git checkout -b feat/your-feature
git commit -m "feat: describe your change"
git push origin feat/your-feature
```

Follow [Conventional Commits](https://www.conventionalcommits.org/). All PRs welcome.

---

## 📄 License

MIT — see [LICENSE](LICENSE) for details.

---

<div align="center">
<sub>Built for Indian Railways · Powered by Google Gemini AI</sub><br/>
<sub><i>Because every complaint deserves a resolution.</i></sub>
</div>
