# Library Management System

A full-stack library management system with role-based access for **Members**, **Librarians**, and **Admins**. The backend is a FastAPI + PostgreSQL REST API; the frontend is a React (Vite) single-page application. Physical and e-book circulation are modeled as a single, coherent workflow: every borrow (physical or e-book) is a **request** that a librarian approves, physical returns are always librarian-processed, e-book returns are self-service, and reservations are fulfilled automatically in FIFO order the moment a copy becomes free.

## Features

### Member
- Browse, search (typo-tolerant fuzzy search via Postgres `pg_trgm`), and filter books by genre, language, and access type
- View book details, ratings, and reviews; leave a rating/review on a book they've borrowed
- Request to borrow a book as either a **physical copy** or an **e-book** — every request needs librarian approval before it's granted
- Track requests through their full lifecycle: Pending Approval → Approved (physical, awaiting collection) / Borrowed → Returned
- Read approved e-books in an in-browser reader with page navigation, zoom controls, and saved reading progress; return an e-book directly at any time
- Return a physical book only in person — the app shows "Return at Library" instead of a self-return action
- Reserve a book that's fully checked out; automatically get priority on the next copy returned, in first-come-first-served order
- Fine tracking for overdue/lost/damaged books
- Due-date and reservation email notifications, plus an in-app notification center
- Contact/support message form
- Profile management and password change

### Librarian
- **Manage Books** — add/edit/archive/delete books, upload cover images and e-book PDFs, manage genres/languages
- **Issue Books** — approve or reject pending borrow requests (with full re-validation of availability, eligibility, and duplicates), or issue a book directly to a member who walks in with their library card (search by membership ID or book title/ID) without them ever having submitted an online request
- **Return Books** — process physical returns (the only party who can), mark books lost/damaged, and view a per-book reservation queue while returning
- **Reservations** — view-only FIFO queue per book (no manual "approve" step — fulfillment is fully automatic)
- Review member-submitted book requests and contact messages
- Dashboard analytics: borrowing trends, inventory, overdue items, active loans by type

### Admin
- Manage users (members, librarians) and roles, activate/deactivate accounts
- System-wide analytics: circulation (pending/active/rejected requests by type), reservations, fines, genre/inventory breakdowns, top books and members
- Configure application-wide settings: library name, loan period, borrow limit, fine rate, renewal limit, and maintenance mode
- Review and respond to contact messages

### Platform-wide
- JWT-based authentication with role-based route protection, enforced server-side (never trusts the frontend's claimed role)
- Automatic reservation fulfillment: the moment a physical copy is freed (return, cancelled approval, etc.), the oldest waiting reservation is granted priority and its member notified — no librarian action required
- Email + in-app notifications for every circulation event (request submitted/approved/rejected, ready for collection, e-book access granted, returns, reservation created/fulfilled)
- Scheduled due-date reminder jobs (APScheduler)
- Maintenance mode that blocks new borrow/reservation activity while enabled
- Book cover and e-book PDF storage, served only through authenticated endpoints

## Tech Stack

**Backend:** FastAPI, SQLAlchemy, Alembic, PostgreSQL (via `psycopg`, with the `pg_trgm` extension for fuzzy search), APScheduler, JWT auth (`python-jose`), Passlib/bcrypt, `pypdf`
**Frontend:** React 19, Vite, React Router, Tailwind CSS, Axios, Recharts, Framer Motion, React Hook Form, React Toastify

## Project Structure

```
backend/
  app/
    api/v1/        # API routers (books, borrow, reservations, reading, genres, languages, users, settings, dashboard, contact, etc.)
    models/        # SQLAlchemy models
    schemas/       # Pydantic schemas
    services/      # Business logic (borrow/reservation state machine, reading access, PDF handling, etc.)
    core/          # Config, security, email, business rules
    dependencies/  # Auth/role guards, maintenance-mode gate
    database/      # DB session/engine setup
  alembic/         # Database migrations
  seed_*.py        # Sample data seed scripts
  tests/           # Pytest test suite

frontend/
  src/
    pages/         # Route-level pages (public, member, librarian, admin)
    components/    # Reusable UI components
    services/      # API client modules
    routes/        # React Router configuration
    context/       # React context (auth, settings, messages)
```

## Prerequisites

- Python 3.11+
- Node.js 18+ and npm
- PostgreSQL (running instance with a database created for this project; the `pg_trgm` extension is enabled automatically by the app's migrations)

## Setup & Running the App

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv venv
source venv/bin/activate        # on Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in `backend/` with the following variables:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=your_db_name
DB_USER=your_db_user
DB_PASSWORD=your_db_password

SECRET_KEY=your_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Optional — email notifications (omit to log emails instead of sending)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_USE_TLS=true
EMAIL_FROM=no-reply@library.local

# Optional — due-date reminder scheduler
REMINDER_CHECK_INTERVAL_HOURS=6
REMINDER_DAYS_BEFORE_DUE=2

# Optional — e-book PDF storage
PDF_STORAGE_PATH=storage/pdfs
PDF_MAX_SIZE_MB=25
```

Run database migrations:

```bash
alembic upgrade head
```

(Optional) Seed sample data:

> `seed_dashboard_data.py` also needs user accounts that `seed_users.py` does not create, so it stops with a "Missing users" message unless they already exist.

```bash
python seed_users.py
python seed_books.py
python seed_dashboard_data.py   # optional — sample activity for analytics dashboards
```

Start the API server:

```bash
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000` (docs at `http://localhost:8000/docs`).

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5173`.

### 3. Running Tests (Backend)

```bash
cd backend
pip install pytest httpx
pytest
```

The tests use the database configured in `.env` and need seeded users and books. Use a separate test database. They expect a librarian account at `librarian@gmail.com`, while `seed_users.py` creates `library@gmail.com`.

## Borrow & Reservation Workflow

Every borrow — physical or e-book — starts as a member-submitted **request** and requires librarian approval; nothing is granted automatically from the member side, and this is enforced server-side, not just hidden in the UI.

- **Physical:** Request → Approved (copy reserved, awaiting collection) → Borrowed (librarian confirms collection) → Returned (librarian-only; the member is never shown a self-return action). Marking a copy lost or damaged is also librarian-only.
- **E-book:** Request → Borrowed (approval grants reading access immediately, no collection step) → Returned (the member can return it themselves at any time, which revokes reading access).
- **Reservations** (physical only — e-books have unlimited simultaneous access, so they're never reservable): if a book has no copies available, a member can reserve it. Reservations are strictly FIFO by creation time. The instant a copy is freed (a return, a cancelled approval, etc.), the system automatically grants the oldest waiting reservation priority on that copy and notifies that member — there is no librarian "approve reservation" step anywhere in the app.
- **Library-card issue:** a librarian can also issue a book directly to a member who walks in in person (looked up by membership ID), bypassing the online request step entirely, while still enforcing every normal validation (availability, borrow limits, existing active borrows, reservation priority, etc.).

## License

This project was created for a team assignment (Team 104, May 2026 batch).
