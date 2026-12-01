"""CLI مدیریت حداقلی کاربران Finova.

اجرا از پوشه backend:
    python scripts/manage_users.py list
    python scripts/manage_users.py create-admin --email admin@example.com --display-name "مدیر"
    python scripts/manage_users.py promote --email user@example.com
    python scripts/manage_users.py demote --email user@example.com
    python scripts/manage_users.py disable --email user@example.com
    python scripts/manage_users.py enable --email user@example.com
    python scripts/manage_users.py revoke-sessions --email user@example.com

این ابزار برای Bootstrap اولیه و عملیات اضطراری است. نقش مدیر از این مسیر
تعیین می‌شود؛ مسیر ثبت‌نام عمومی هیچ‌گاه نقش admin نمی‌دهد.
"""
from __future__ import annotations

import argparse
import getpass
import re
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select  # noqa: E402

from app.database import Base, SessionLocal, engine, run_security_migrations  # noqa: E402
from app.models import Profile, User  # noqa: E402
from app.security import hash_password  # noqa: E402

EMAIL_RE = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")


def _normalize_email(value: str) -> str:
    email = value.strip().lower()
    if not EMAIL_RE.fullmatch(email):
        raise SystemExit("ایمیل معتبر نیست.")
    return email


def _find_user(db, email: str) -> User:
    user = db.scalar(select(User).where(User.email == _normalize_email(email)))
    if user is None:
        raise SystemExit("کاربری با این ایمیل پیدا نشد.")
    return user


def _print_user(user: User) -> None:
    display_name = user.profile.display_name if user.profile else ""
    print(
        f"id={user.id}  email={user.email}  role={user.role}  "
        f"active={'yes' if user.is_active else 'no'}  name={display_name}"
    )


def command_list(_args) -> None:
    with SessionLocal() as db:
        users = db.scalars(select(User).order_by(User.id.asc())).all()
        if not users:
            print("هیچ کاربری ثبت نشده است.")
            return
        for user in users:
            _print_user(user)


def command_create_admin(args) -> None:
    email = _normalize_email(args.email)
    password = args.password or getpass.getpass("رمز عبور مدیر: ")
    if len(password) < 8:
        raise SystemExit("رمز عبور باید حداقل ۸ نویسه باشد.")
    display_name = (args.display_name or "مدیر سامانه").strip() or "مدیر سامانه"

    with SessionLocal() as db:
        if db.scalar(select(User).where(User.email == email)) is not None:
            raise SystemExit("این ایمیل قبلاً ثبت شده است.")
        user = User(
            email=email,
            password_hash=hash_password(password),
            role="admin",
            is_active=True,
        )
        db.add(user)
        db.flush()
        db.add(Profile(user_id=user.id, display_name=display_name))
        db.commit()
        db.refresh(user)
        print("مدیر سامانه ساخته شد.")
        _print_user(user)


def command_promote(args) -> None:
    with SessionLocal() as db:
        user = _find_user(db, args.email)
        user.role = "admin"
        db.commit()
        print("نقش کاربر به admin تغییر کرد.")
        db.refresh(user)
        _print_user(user)


def command_demote(args) -> None:
    with SessionLocal() as db:
        user = _find_user(db, args.email)
        user.role = "user"
        db.commit()
        print("نقش کاربر به user تغییر کرد.")
        db.refresh(user)
        _print_user(user)


def command_enable(args) -> None:
    with SessionLocal() as db:
        user = _find_user(db, args.email)
        user.is_active = True
        db.commit()
        print("حساب کاربر فعال شد.")
        db.refresh(user)
        _print_user(user)


def command_disable(args) -> None:
    with SessionLocal() as db:
        user = _find_user(db, args.email)
        user.is_active = False
        user.token_version += 1
        db.commit()
        print("حساب کاربر غیرفعال و نشست‌های آن باطل شد.")
        db.refresh(user)
        _print_user(user)


def command_revoke_sessions(args) -> None:
    with SessionLocal() as db:
        user = _find_user(db, args.email)
        user.token_version += 1
        db.commit()
        print("همه نشست‌های قبلی کاربر باطل شد.")
        db.refresh(user)
        _print_user(user)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="مدیریت حداقلی کاربران Finova")
    subparsers = parser.add_subparsers(dest="command", required=True)

    subparsers.add_parser("list", help="نمایش کاربران").set_defaults(func=command_list)

    create = subparsers.add_parser("create-admin", help="ساخت مدیر سامانه")
    create.add_argument("--email", required=True)
    create.add_argument("--display-name")
    create.add_argument("--password")
    create.set_defaults(func=command_create_admin)

    for name, func, help_text in (
        ("promote", command_promote, "ارتقای کاربر به مدیر"),
        ("demote", command_demote, "تبدیل مدیر به کاربر عادی"),
        ("enable", command_enable, "فعال‌کردن حساب"),
        ("disable", command_disable, "غیرفعال‌کردن حساب و باطل‌کردن نشست‌ها"),
        ("revoke-sessions", command_revoke_sessions, "باطل‌کردن همه نشست‌ها"),
    ):
        sub = subparsers.add_parser(name, help=help_text)
        sub.add_argument("--email", required=True)
        sub.set_defaults(func=func)

    return parser


def main() -> None:
    Base.metadata.create_all(bind=engine)
    run_security_migrations()
    args = build_parser().parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
