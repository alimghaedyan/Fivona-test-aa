from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import User

ORIGIN = "http://localhost:5173"
PASSWORD = "A-strong-password-2026!"


def _make_test_database():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    testing_session = sessionmaker(bind=test_engine, autoflush=False, expire_on_commit=False)
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = testing_session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return test_engine, testing_session


def _register(client: TestClient, email: str, name: str) -> None:
    response = client.post(
        "/api/auth/register",
        json={"email": email, "password": PASSWORD, "display_name": name},
        headers={"Origin": ORIGIN},
    )
    assert response.status_code == 201, response.text


def _login(client: TestClient, email: str) -> None:
    response = client.post(
        "/api/auth/login",
        json={"email": email, "password": PASSWORD},
        headers={"Origin": ORIGIN},
    )
    assert response.status_code == 200, response.text


def test_admin_role_is_enforced_and_never_exposes_financial_data():
    test_engine, Session = _make_test_database()
    admin_email = "admin@example.com"
    user_email = "user@example.com"
    try:
        with TestClient(app) as regular, TestClient(app) as admin:
            _register(regular, user_email, "کاربر عادی")
            _register(regular, admin_email, "مدیر سامانه")
            with Session() as db:
                admin_user = db.scalar(select(User).where(User.email == admin_email))
                assert admin_user is not None
                admin_user.role = "admin"
                db.commit()
                admin_id = admin_user.id

            _login(regular, user_email)
            _login(admin, admin_email)
            csrf = admin.cookies.get("finova_csrf")
            assert csrf

            # کاربر عادی به API مدیریت دسترسی ندارد؛ مخفی‌کردن منو امنیت نیست.
            forbidden = regular.get("/api/admin/users")
            assert forbidden.status_code == 403

            listed = admin.get("/api/admin/users")
            assert listed.status_code == 200
            rows = listed.json()
            user_row = next(row for row in rows if row["email"] == user_email)
            assert set(user_row) == {"id", "email", "display_name", "role", "is_active", "created_at"}
            assert not any(
                key in user_row
                for key in ("transactions", "budgets", "amount", "income", "expense")
            )

            # مدیر نمی‌تواند حساب خودش را غیرفعال کند.
            self_disable = admin.patch(
                f"/api/admin/users/{admin_id}/status",
                json={"is_active": False},
                headers={"Origin": ORIGIN, "X-CSRF-Token": csrf},
            )
            assert self_disable.status_code == 400

            disabled = admin.patch(
                f"/api/admin/users/{user_row['id']}/status",
                json={"is_active": False},
                headers={"Origin": ORIGIN, "X-CSRF-Token": csrf},
            )
            assert disabled.status_code == 200
            assert disabled.json()["is_active"] is False
            # نشست فعلی کاربر غیرفعال باید بلافاصله رد شود.
            assert regular.get("/api/auth/me").status_code == 401

            enabled = admin.patch(
                f"/api/admin/users/{user_row['id']}/status",
                json={"is_active": True},
                headers={"Origin": ORIGIN, "X-CSRF-Token": csrf},
            )
            assert enabled.status_code == 200
            _login(regular, user_email)

            revoked = admin.post(
                f"/api/admin/users/{user_row['id']}/revoke-sessions",
                headers={"Origin": ORIGIN, "X-CSRF-Token": csrf},
            )
            assert revoked.status_code == 204
            assert regular.get("/api/auth/me").status_code == 401

            # نقش از پایگاه داده خوانده می‌شود؛ توکن فعلی با تغییر نقش فوراً بی‌اثر می‌شود.
            with Session() as db:
                db.scalar(select(User).where(User.email == admin_email)).role = "user"
                db.commit()
            assert admin.get("/api/admin/users").status_code == 403
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()
