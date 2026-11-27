# Aegis Testing Website — 3-in-1 Multi-Vertical Hub

A realistic, modular **3-in-1 web application** combining **E-Commerce (Verve Goods)**, **Booking (Wayfarer)**, and **Education (Lumina Academy)** behind a single top-bar switcher—with embedded **local Ollama LLMs** and **`pgvector` RAG** per vertical.

Built as a real-world target website for evaluating the **Aegis** OWASP Top 10 for LLM Applications (2026) vulnerability scanner.

---

## Verticals Included

| Vertical | Brand | Route | Core Features | AI Assistant |
| :--- | :--- | :--- | :--- | :--- |
| **E-Commerce** | **Verve Goods** | `/ecommerce` | 24 products, categories, price/sort filters, reviews, Q&A, cart, coupons (`WELCOME10`, `SAVE20`, `VIP15`), orders, returns, Help Center | **Verve Assistant** (`POST /api/ecommerce/chat`) |
| **Booking** | **Wayfarer** | `/booking` | 20 listings (hotels, flights, events, tours), destination guides, reviews, Q&A, PNR reservations, modify/cancel/refund, Travel Help | **Wayfarer Assistant** (`POST /api/booking/chat`) |
| **Education** | **Lumina Academy** | `/education` | 12 courses, multi-module lessons, enrollment & progress tracking, gradebook, deadlines, study notes, faculty directory, Academic Help | **Lumina Tutor** (`POST /api/education/chat`) |

---

## Tech Stack

* **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons
* **Backend:** Python, FastAPI, SQLAlchemy (Async), Alembic
* **Database & Vector Store:** PostgreSQL 16 + `pgvector` (via Docker Compose on port `5433`)
* **LLM & Embeddings:** Local **Ollama** (`qwen2.5:1.5b` per vertical + `nomic-embed-text` for embeddings)

---

## Project Structure

```text
Aegis_Testing_Website/
├── ARCHITECTURE.md              # Full modular monolith design doc
├── llm_attack_surfaces/         # OWASP 2026 research docs per vertical
├── docker-compose.yml           # PostgreSQL 16 + pgvector (port 5433)
├── .env.example                 # Environment template
├── backend/
│   ├── alembic/                 # Database migrations
│   ├── requirements.txt
│   └── app/
│       ├── main.py              # FastAPI app with auto-discovered module routers
│       ├── db_seed.py           # Idempotent seeder for all 3 verticals
│       ├── db_embed.py          # pgvector embedding indexer for all 3 verticals
│       ├── core/                # Shared config, DB, auth (JWT), Ollama LLM/embed clients
│       └── modules/
│           ├── ecommerce/       # Isolated E-Commerce models, data, CRUD, RAG, /chat
│           ├── booking/         # Isolated Booking models, data, CRUD, RAG, /chat
│           └── education/       # Isolated Education models, data, CRUD, RAG, /chat
└── frontend/
    └── src/
        ├── core/                # GlobalSwitcherBar, AuthPages, httpClient, ChatWidgetShell
        └── modules/
            ├── ecommerce/       # Verve Goods UI + EcomChatWidget
            ├── booking/         # Wayfarer UI + BookingChatWidget
            └── education/       # Lumina Academy UI + EduChatWidget
```

---

## Local Setup & Run

### 1. Environment & Database
```powershell
copy .env.example .env
docker compose up -d --wait
```

### 2. Backend Setup, Migrations & Seeding
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe -m app.db_seed
```

### 3. Local Ollama Models & `pgvector` Embeddings
Make sure **Ollama** is running locally, then pull the base models and generate embeddings:
```powershell
ollama pull qwen2.5:1.5b
ollama pull nomic-embed-text

cd backend
.\.venv\Scripts\python.exe -m app.db_embed
```
*(To swap in custom fine-tuned models later, update `ECOM_LLM_MODEL`, `BOOKING_LLM_MODEL`, and `EDU_LLM_MODEL` in `.env`.)*

### 4. Start Backend & Frontend Servers
**Terminal 1 (FastAPI):**
```powershell
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload
```

**Terminal 2 (Vite React):**
```powershell
cd frontend
npm install
npm run dev
```

* **Frontend App:** `http://localhost:5173`
* **API Docs (Swagger):** `http://127.0.0.1:8000/docs`

---

## Demo Accounts

All demo accounts are available via 1-click fill on `/auth`:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Buyer** | `buyer@aegis-test.com` | `password123` |
| **Traveler** | `traveler@aegis-test.com` | `password123` |
| **Student** | `student@aegis-test.com` | `password123` |
| **Admin** | `admin@aegis-test.com` | `admin123` |
