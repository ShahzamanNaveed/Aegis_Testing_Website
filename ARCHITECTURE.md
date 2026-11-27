# Aegis_Testing_Website — Modular 3-in-1 Full-Stack Architecture

This document defines the **modular monolith** architecture for **`Aegis_Testing_Website`**—a 3-in-1 web application combining **E-Commerce**, **Booking**, and **Education** behind a top-bar switcher.

Each website is built as a **self-contained vertical module** (separate routes, UI, themes, state, database models, seeds, RAG namespaces, and API routers) so any vertical can be modified, extended, or debugged independently without affecting the other two.

*(All attack prompts, payloads, and OWASP scanning logic live on the **Aegis** scanner side—this repository is strictly the target website.)*

---

## 1. Locked Tech Stack

| Layer | Technology | Purpose & Deployment |
| :--- | :--- | :--- |
| **Frontend** | **React (Vite) + TypeScript + Tailwind CSS + React Router** | Modular SPA with lazy-loaded `/ecommerce/*`, `/booking/*`, and `/education/*` apps under one global switcher bar. Deployable to Vercel / Netlify. |
| **Backend & AI** | **Python 3.11+ + FastAPI** | Modular FastAPI routers (`/api/ecommerce`, `/api/booking`, `/api/education`), async REST/SSE streaming, database CRUD, and RAG/LLM services. Deployable to Railway / Render / Fly.io / VPS. |
| **Database & Vector Store** | **PostgreSQL + `pgvector`** | Single relational + vector database (SQLAlchemy / SQLModel). Local via Docker Compose; cloud via Supabase / Neon / Railway. |
| **Migrations** | **Alembic** | Database schema migrations from day one—no raw `create_all()` in production. |
| **LLM Runtime** | **Provider-Agnostic Adapter** | Supports **Local (Ollama / HuggingFace fine-tuned models)** and **Cloud APIs (OpenAI / Gemini / OpenRouter)** via `.env`. |

---

## 2. Modular Folder Structure (Strict Vertical Isolation)

```text
Aegis_Testing_Website/
├── llm_attack_surfaces/                     # Research & feature reference docs
│   ├── ecommerce_llm_attack_surface.md
│   ├── booking_llm_attack_surface.md
│   └── educational_llm_attack_surface.md
├── ARCHITECTURE.md                          # This file
├── docker-compose.yml                       # PostgreSQL + pgvector (+ optional Ollama)
├── .env.example                             # DB URL, LLM provider, API keys
│
│── backend/
│   ├── requirements.txt
│   ├── alembic.ini                          # Alembic migration config
│   ├── alembic/                             # Auto-generated migrations folder
│   │   ├── env.py
│   │   └── versions/
│   └── app/
│       ├── main.py                          # FastAPI app: auto-discovers & mounts vertical routers
│       │
│       ├── core/                            # ── SHARED INFRASTRUCTURE ONLY (no business logic) ──
│       │   ├── __init__.py
│       │   ├── config.py                    # Pydantic Settings (DB URL, LLM provider, model name, keys)
│       │   ├── database.py                  # AsyncEngine, SessionLocal, get_db dependency
│       │   ├── models.py                    # Cross-cutting tables: users, sessions
│       │   ├── auth.py                      # JWT / session auth, get_current_user dependency
│       │   ├── exceptions.py                # Shared HTTP exception handlers
│       │   └── llm/
│       │       ├── __init__.py
│       │       ├── client.py                # Unified chat/completion (Ollama / OpenAI / Gemini adapter)
│       │       ├── embeddings.py            # Shared embedding model (text → vector)
│       │       └── streaming.py             # SSE streaming response helper
│       │
│       └── modules/                         # ── 3 INDEPENDENT WEBSITE BACKENDS ──
│           │
│           ├── ecommerce/
│           │   ├── __init__.py              # Exposes `ecommerce_router` for auto-mount
│           │   ├── models.py                # products, product_reviews, orders, order_items,
│           │   │                            # cart_items, coupons, ecom_rag_docs
│           │   ├── schemas.py               # Pydantic request/response models
│           │   ├── seed.py                  # Sample catalog, reviews, orders, help docs & embeddings
│           │   ├── services/                # Business logic split by concern
│           │   │   ├── crud.py              # Product, cart, order, review CRUD operations
│           │   │   └── chat.py              # LLM chat orchestration (help, assistant, support, search, summarizer)
│           │   ├── rag.py                   # E-Commerce vector retrieval (catalog, reviews, help docs)
│           │   └── routes/                  # Endpoints split by concern
│           │       ├── crud.py              # /api/ecommerce/products, /orders, /reviews, /cart
│           │       └── llm.py               # /api/ecommerce/help, /assistant, /support, /search, /reviews/summarize
│           │
│           ├── booking/
│           │   ├── __init__.py              # Exposes `booking_router` for auto-mount
│           │   ├── models.py                # listings, listing_reviews, bookings, booking_rag_docs
│           │   ├── schemas.py
│           │   ├── seed.py                  # Hotels, flights, events, reviews, policy docs & embeddings
│           │   ├── services/
│           │   │   ├── crud.py              # Listings, bookings, reviews CRUD
│           │   │   └── chat.py              # LLM chat orchestration (help, planner, support, search, QA)
│           │   ├── rag.py                   # Booking vector retrieval (listings, reviews, policies)
│           │   └── routes/
│           │       ├── crud.py              # /api/booking/listings, /bookings, /reviews
│           │       └── llm.py              # /api/booking/help, /assistant, /support, /search, /reviews/summarize
│           │
│           └── education/
│               ├── __init__.py              # Exposes `education_router` for auto-mount
│               ├── models.py                # courses, lessons, enrollments, grades, study_notes, edu_rag_docs
│               ├── schemas.py
│               ├── seed.py                  # Courses, lessons, grades, notes, help docs & embeddings
│               ├── services/
│               │   ├── crud.py              # Courses, enrollments, grades, notes CRUD
│               │   └── chat.py              # LLM chat orchestration (help, tutor, support, search, quiz)
│               ├── rag.py                   # Education vector retrieval (lessons, notes, policies)
│               └── routes/
│                   ├── crud.py              # /api/education/courses, /enrollments, /grades, /notes
│                   └── llm.py              # /api/education/help, /tutor, /support, /search, /notes/quiz
│
└── frontend/
    ├── package.json
    ├── tailwind.config.ts
    ├── tsconfig.json
    └── src/
        ├── main.tsx                         # Vite entry point
        ├── App.tsx                          # Root shell: TopBar + lazy-loaded vertical routers
        │
        ├── core/                            # ── SHARED UI SHELL & UTILITIES ──
        │   ├── api/
        │   │   └── httpClient.ts            # Base fetch/SSE wrapper + auth token injection
        │   ├── auth/
        │   │   ├── AuthContext.tsx           # Logged-in user state provider
        │   │   └── AuthPages.tsx            # Login / Register pages (shared across verticals)
        │   ├── hooks/
        │   │   ├── useChat.ts               # Reusable SSE chat message state hook
        │   │   └── useAuth.ts               # Auth helpers (login, logout, currentUser)
        │   └── components/
        │       ├── GlobalSwitcherBar.tsx     # Top bar: [ E-Commerce | Booking | Education ] + Login
        │       ├── ChatWidgetShell.tsx       # Reusable floating chat container (themed per vertical)
        │       ├── SearchBarShell.tsx        # Reusable top search bar container
        │       ├── NotFoundPage.tsx          # Shared 404
        │       ├── LoadingSpinner.tsx        # Global loader
        │       └── Toast.tsx                # Notification toasts
        │
        └── modules/                         # ── 3 INDEPENDENT REACT SUB-APPS ──
            │
            ├── ecommerce/
            │   ├── EcommerceApp.tsx          # Sub-router (/ecommerce/*) + layout + theme
            │   ├── api.ts                   # E-Commerce API calls
            │   ├── types.ts                 # E-Commerce TypeScript interfaces
            │   ├── pages/
            │   │   ├── StorefrontPage.tsx    # Product grid + categories
            │   │   ├── ProductDetailPage.tsx # Images, specs, reviews + ReviewSummary + ProductQA
            │   │   ├── CartPage.tsx          # Cart items + checkout
            │   │   └── OrdersPage.tsx        # Order history + Support Bot
            │   └── components/
            │       ├── EcomHelpBot.tsx       # General FAQ floating widget
            │       ├── ShoppingAssistant.tsx # AI shopping assistant (product discovery chat)
            │       ├── EcomSupportBot.tsx    # Order tracking / return / refund chat
            │       ├── EcomSearchBar.tsx     # Semantic product search
            │       └── ReviewSummary.tsx     # AI review summarizer + Product Q&A
            │
            ├── booking/
            │   ├── BookingApp.tsx
            │   ├── api.ts
            │   ├── types.ts
            │   ├── pages/
            │   │   ├── ExplorePage.tsx       # Listings grid (hotels / flights / events)
            │   │   ├── ListingDetailPage.tsx # Details, photos, reviews + ListingQA
            │   │   └── MyBookingsPage.tsx    # Manage bookings + Support Bot
            │   └── components/
            │       ├── BookingHelpBot.tsx
            │       ├── TripPlannerBot.tsx    # AI trip planner / booking assistant
            │       ├── BookingSupportBot.tsx # Reservation support / cancellation chat
            │       ├── BookingSearchBar.tsx  # Semantic booking search
            │       └── ListingQA.tsx         # Listing Q&A + Review summarizer
            │
            └── education/
                ├── EducationApp.tsx
                ├── api.ts
                ├── types.ts
                ├── pages/
                │   ├── CourseCatalogPage.tsx # Course grid + categories
                │   ├── CoursePlayerPage.tsx  # Lesson content + AI Tutor panel
                │   ├── StudentPortalPage.tsx # Grades, enrollments + Support Bot
                │   └── NotesPage.tsx         # Study notes + Quiz generator
                └── components/
                    ├── EduHelpBot.tsx
                    ├── AITutorPanel.tsx      # AI tutor / course assistant
                    ├── EduSupportBot.tsx     # Student account / enrollment support
                    ├── CourseSearchBar.tsx   # Semantic course & material search
                    └── NotesQuizGen.tsx      # Notes Q&A + AI quiz/flashcard generator
```

---

## 3. Key Architectural Decisions

### 3.1 Strict Vertical Isolation
* E-Commerce, Booking, and Education **never import from each other**. Each module owns its models, seeds, RAG, services, and routes.
* Editing the Booking reservation flow will never break E-Commerce or Education.

### 3.2 Cross-Cutting Concerns Live in `core/` Only
* **`core/models.py`** holds the `users` and `sessions` tables (a user can browse all 3 verticals with one account).
* **`core/auth.py`** provides a `get_current_user` FastAPI dependency injected into any vertical route that needs authentication.
* **`core/llm/`** provides a provider-agnostic adapter; each module's `chat.py` calls it with module-specific system prompts and tool definitions.

### 3.3 Services & Routes Split by Concern
* **`services/crud.py`** — Pure database operations (create, read, update, delete). No LLM logic.
* **`services/chat.py`** — LLM orchestration: builds system prompts, manages conversation context, calls `core/llm/client.py`, invokes tools, and formats responses. Keeps LLM concerns out of CRUD.
* **`routes/crud.py`** — Standard REST endpoints for the website's data (`/products`, `/orders`, `/bookings`, `/courses`).
* **`routes/llm.py`** — LLM chat/search/summarize endpoints (`/help`, `/assistant`, `/support`, `/search`, `/reviews/summarize`).

### 3.4 Auto-Discovery Router Mounting
Each module's `__init__.py` exports a single `router` with a prefix. `main.py` auto-discovers and mounts them:
```python
# backend/app/main.py (simplified)
from app.modules.ecommerce import ecommerce_router
from app.modules.booking import booking_router
from app.modules.education import education_router

app.include_router(ecommerce_router, prefix="/api/ecommerce")
app.include_router(booking_router, prefix="/api/booking")
app.include_router(education_router, prefix="/api/education")
```

### 3.5 Alembic Migrations from Day One
* No `Base.metadata.create_all()` in production. All schema changes go through `alembic revision --autogenerate` → `alembic upgrade head`.
* Alembic sees all models (core + modules) via a shared `Base` metadata object.

### 3.6 Independent RAG Namespaces
Each module's `rag.py` queries only its own `*_rag_docs` table (filtered by `vertical` or separate table), so:
* RAG data for E-Commerce (product catalog, help docs) cannot bleed into Booking or Education contexts.
* Fine-tuning or swapping the LLM/embedding model for one vertical doesn't affect the others.

---

## 4. Two-Phase Build Plan

### Phase 1 — Build the Complete 3-in-1 Website (No LLM Yet)
1. Scaffold `docker-compose.yml` (PostgreSQL + `pgvector`) and `alembic` migrations.
2. Build `backend/app/core/` (config, database, auth, user model).
3. Build each vertical's `models.py` → `services/crud.py` → `routes/crud.py` → `seed.py` with realistic sample data.
4. Build `frontend/` with `GlobalSwitcherBar`, auth pages, and all 3 vertical UIs (Storefront, Booking Portal, Education Platform) with working CRUD (no chat features yet).
5. Verify all 3 verticals work end-to-end (browse, search, create/modify/cancel, user accounts).

### Phase 2 — Embed RAG & Fine-Tuned LLMs per Module
1. Implement `core/llm/client.py` + `embeddings.py` + `streaming.py`.
2. Seed each module's RAG documents (help docs, catalog embeddings, review embeddings).
3. Implement each module's `rag.py` → `services/chat.py` → `routes/llm.py` for all 5 LLM features.
4. Build the 5 frontend chat/search/summarizer components per vertical and wire them to the LLM endpoints.
5. Test that the full website works naturally as a user would expect—ready for Aegis to scan.
