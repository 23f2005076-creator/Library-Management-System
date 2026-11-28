from dotenv import load_dotenv
import os
from urllib.parse import quote_plus

load_dotenv()


class Settings:
    DB_HOST = os.getenv("DB_HOST")
    DB_PORT = os.getenv("DB_PORT")
    DB_NAME = os.getenv("DB_NAME")
    DB_USER = os.getenv("DB_USER")
    DB_PASSWORD = quote_plus(os.getenv("DB_PASSWORD"))

    DATABASE_URL = (
        f"postgresql+psycopg://"
        f"{DB_USER}:{DB_PASSWORD}@"
        f"{DB_HOST}:{DB_PORT}/{DB_NAME}"
    )

    SECRET_KEY = os.getenv("SECRET_KEY")
    ALGORITHM = os.getenv("ALGORITHM")
    ACCESS_TOKEN_EXPIRE_MINUTES = int(
        os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 30)
    )

    SQL_ECHO = os.getenv("SQL_ECHO", "false").lower() == "true"

    # Email (SMTP) settings for notification delivery.
    # If SMTP_HOST is unset, emails are logged instead of sent (safe no-op for dev).
    SMTP_HOST = os.getenv("SMTP_HOST")
    SMTP_PORT = int(os.getenv("SMTP_PORT", 587))
    SMTP_USER = os.getenv("SMTP_USER")
    SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")
    SMTP_USE_TLS = os.getenv("SMTP_USE_TLS", "true").lower() == "true"
    EMAIL_FROM = os.getenv("EMAIL_FROM", "no-reply@library.local")

    # Due-date reminder scheduler
    REMINDER_CHECK_INTERVAL_HOURS = int(
        os.getenv("REMINDER_CHECK_INTERVAL_HOURS", 6)
    )
    REMINDER_DAYS_BEFORE_DUE = int(
        os.getenv("REMINDER_DAYS_BEFORE_DUE", 2)
    )

    # E-book PDF storage. Relative paths are resolved against the backend
    # project root (see app.services.pdf_service), so this works unchanged
    # when the app is moved to another machine. This directory is
    # deliberately NOT mounted as static file server - PDFs are only ever
    # served through the authenticated/authorized reading endpoints.
    PDF_STORAGE_PATH = os.getenv("PDF_STORAGE_PATH", "storage/pdfs")
    PDF_MAX_SIZE_MB = int(os.getenv("PDF_MAX_SIZE_MB", 25))


settings = Settings()