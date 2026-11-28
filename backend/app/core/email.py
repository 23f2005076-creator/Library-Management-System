import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger("app.email")


def send_email(to_email: str, subject: str, body: str) -> bool:
    """Send an email via SMTP.

    Falls back to logging when SMTP is not configured, so the app
    keeps working in dev/test environments without mail credentials.
    Returns True if the email was handed off successfully (sent or logged).
    """

    if not settings.SMTP_HOST:
        logger.info(
            "SMTP not configured; skipping email to %s: %s",
            to_email,
            subject
        )
        return False

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = settings.EMAIL_FROM
    message["To"] = to_email
    message.set_content(body)

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()

            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)

            server.send_message(message)

        return True

    except (smtplib.SMTPException, OSError):
        logger.exception("Failed to send email to %s", to_email)
        return False
