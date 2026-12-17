import os
from pathlib import Path
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent
TEST = os.getenv("AK_TEST") == "1"
DEBUG = False
SECRET_KEY = os.getenv("AK_SECRET_KEY", "")
if TEST:
    SECRET_KEY = "test-only-not-for-deployment-" * 3
elif len(SECRET_KEY) < 50:
    raise ImproperlyConfigured("Set a strong AK_SECRET_KEY outside Git")
ALLOWED_HOSTS = ["testserver", "localhost"] if TEST else os.environ["AK_ALLOWED_HOSTS"].split(",")
if not TEST and (not all(ALLOWED_HOSTS) or "*" in ALLOWED_HOSTS):
    raise ImproperlyConfigured("Explicit hosts required")
ROOT_URLCONF = "kirienko.urls"
WSGI_APPLICATION = "kirienko.wsgi.application"
INSTALLED_APPS = [
    "django.contrib.admin", "django.contrib.auth", "django.contrib.contenttypes",
    "django.contrib.sessions", "django.contrib.messages", "django.contrib.staticfiles",
    "django_otp", "django_otp.plugins.otp_totp", "core",
]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django_otp.middleware.OTPMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
TEMPLATES = [{"BACKEND": "django.template.backends.django.DjangoTemplates", "APP_DIRS": True,
    "OPTIONS": {"context_processors": ["django.template.context_processors.request",
        "django.contrib.auth.context_processors.auth", "django.contrib.messages.context_processors.messages"]}}]
DATABASES = {"default": {"ENGINE":"django.db.backends.postgresql",
    "NAME":os.getenv("POSTGRES_DB","kirienko"), "USER":os.getenv("POSTGRES_USER","kirienko"),
    "PASSWORD":os.environ["POSTGRES_PASSWORD"], "HOST":os.getenv("POSTGRES_HOST","db"),
    "PORT":os.getenv("POSTGRES_PORT","5432"), "CONN_MAX_AGE":60}}
LANGUAGE_CODE = "ru"
TIME_ZONE = "Europe/Moscow"
USE_I18N = True
USE_TZ = True
STATIC_URL = "/admin-static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
AUTH_PASSWORD_VALIDATORS = [{"NAME":"django.contrib.auth.password_validation."+n} for n in (
    "UserAttributeSimilarityValidator","MinimumLengthValidator","CommonPasswordValidator","NumericPasswordValidator")]
AUTH_PASSWORD_VALIDATORS[1]["OPTIONS"] = {"min_length": 14}
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = not TEST
SECURE_HSTS_SECONDS = 31536000 if not TEST else 0
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "no-referrer"
X_FRAME_OPTIONS = "DENY"
SESSION_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Strict"
SESSION_COOKIE_AGE = 1800
SESSION_SAVE_EVERY_REQUEST = True
CSRF_COOKIE_SECURE = True
CSRF_COOKIE_SAMESITE = "Strict"
CSRF_COOKIE_HTTPONLY = True
DATA_UPLOAD_MAX_MEMORY_SIZE = 16384
DATA_UPLOAD_MAX_NUMBER_FIELDS = 20
FILE_UPLOAD_MAX_MEMORY_SIZE = 0
OTP_TOTP_THROTTLE_FACTOR = 2
REQUESTS_ENABLED = os.getenv("AK_REQUESTS_ENABLED") == "1"
CONSENT_VERSION = os.getenv("AK_CONSENT_VERSION", "")
RETENTION_DAYS = int(os.getenv("AK_RETENTION_DAYS", "90"))
if REQUESTS_ENABLED and not TEST and (os.getenv("AK_OPERATOR_APPROVED") != "1" or not 1 <= len(CONSENT_VERSION) <= 100 or not 1 <= RETENTION_DAYS <= 365):
    raise ImproperlyConfigured("Operator approval, consent version and retention policy required")
