import logging
import os
from contextlib import asynccontextmanager

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s"
)

from apscheduler.schedulers.background import BackgroundScheduler

from fastapi import FastAPI
from fastapi.security import HTTPBearer
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
# Import ALL models FIRST
from app.models.user import User
from app.models.book import Book
from app.models.borrow import Borrow
from app.models.reservation import Reservation
from app.models.fine import Fine
from app.models.settings import Settings
from app.models.notification import Notification
from app.models.review import Review
from app.models.reading_progress import ReadingProgress
# Import routers AFTER models
from app.api.v1.fines import router as fine_router
from app.api.v1.auth import router as auth_router
from app.api.v1.books import router as books_router
from app.api.v1.genres import router as genres_router
from app.api.v1.languages import router as languages_router
from app.api.v1.borrow import router as borrow_router
from app.api.v1.reservation import router as reservation_router
from app.api.v1.users import router as users_router
from app.api.v1.settings import router as settings_router
from app.database.database import Base, engine, SessionLocal
from app.api.v1 import dashboard
from app.api.v1.notifications import router as notification_router
from app.api.v1.reading import router as reading_router
from app.api.v1.contact import router as contact_router
from app.core.config import settings
from app.services.reminder_service import run_due_date_reminders

Base.metadata.create_all(bind=engine)

STATIC_DIR = os.path.join(os.path.dirname(__file__), "..", "static")
os.makedirs(os.path.join(STATIC_DIR, "covers"), exist_ok=True)

logger = logging.getLogger("app.scheduler")
scheduler = BackgroundScheduler()


def _run_reminders_job():
    db = SessionLocal()

    try:
        run_due_date_reminders(db)

    except Exception:
        logger.exception("Due-date reminder job failed")

    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    scheduler.add_job(
        _run_reminders_job,
        "interval",
        hours=settings.REMINDER_CHECK_INTERVAL_HOURS,
        id="due_date_reminders",
        replace_existing=True,
    )
    scheduler.start()

    yield

    scheduler.shutdown(wait=False)


app = FastAPI(
    title="Library Management API",
    version="1.0.0",
    lifespan=lifespan
)

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

bearer_scheme = HTTPBearer()

app.include_router(
    auth_router,
    prefix="/api/v1/auth",
    tags=["Authentication"]
)

app.include_router(
    books_router,
    prefix="/api/v1/books",
    tags=["Books"]
)
app.include_router(
    genres_router,
    prefix="/api/v1/genres",
    tags=["Genres"]
)
app.include_router(
    languages_router,
    prefix="/api/v1/languages",
    tags=["Languages"]
)
app.include_router(
    borrow_router,
    prefix="/api/v1/borrow",
    tags=["Borrow"]
)

app.include_router(
    users_router,
    prefix="/api/v1/users",
    tags=["Users"]
)

app.include_router(

    settings_router,

    prefix="/api/v1/settings",

    tags=["Settings"]

)

app.include_router(
    dashboard.router,
    prefix="/api/v1/dashboard",
    tags=["Dashboard"],
)


app.include_router(
    fine_router,
    prefix="/api/v1/fines",
    tags=["Fines"]
)
app.include_router(
    reservation_router,
    prefix="/api/v1/reservations",
    tags=["Reservations"]
)


app.include_router(
    notification_router,
    prefix="/api/v1/notifications",
    tags=["Notifications"]
)

app.include_router(
    reading_router,
    prefix="/api/v1/reading",
    tags=["Reading"]
)

app.include_router(
    contact_router,
    prefix="/api/v1/contact",
    tags=["Contact"]
)



@app.get("/")
def root():
    return {"message": "Library Management API Running 🚀"}