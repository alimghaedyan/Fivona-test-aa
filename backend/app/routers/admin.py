"""Minimal administration endpoints.

The administrator can manage account lifecycle only. No endpoint in this module
reads, joins or returns transactions, budgets, reports or analytics belonging to
other users.
"""
from fastapi import APIRouter, HTTPException, Query, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.dependencies import AdminUser, DbSession
from app.models import User
from app.schema import AdminUserResponse, AdminUserStatusUpdate
from app.security_events import record_security_event

router = APIRouter(prefix="/api/admin", tags=["Admin"])


def _admin_user_response(user: User) -> AdminUserResponse:
    return AdminUserResponse(
        id=user.id,
        email=user.email,
        display_name=user.profile.display_name if user.profile else "",
        role=user.role,
        is_active=user.is_active,
        created_at=user.created_at,
    )


def _get_user(db: DbSession, user_id: int) -> User:
    user = db.scalar(
        select(User)
        .options(selectinload(User.profile))
        .where(User.id == user_id)
    )
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="کاربر پیدا نشد.")
    return user


@router.get("/users", response_model=list[AdminUserResponse])
def list_users(
    admin: AdminUser,
    db: DbSession,
    q: str | None = Query(default=None, max_length=254),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
):
    statement = (
        select(User)
        .options(selectinload(User.profile))
        .order_by(User.id.asc())
        .offset(offset)
        .limit(limit)
    )
    if q and q.strip():
        statement = statement.where(User.email.ilike(f"%{q.strip()}%"))
    return [_admin_user_response(user) for user in db.scalars(statement).all()]


@router.patch("/users/{user_id}/status", response_model=AdminUserResponse)
def update_user_status(
    user_id: int,
    data: AdminUserStatusUpdate,
    request: Request,
    admin: AdminUser,
    db: DbSession,
):
    if user_id == admin.id and not data.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="مدیر سامانه نمی‌تواند حساب خودش را غیرفعال کند.",
        )

    user = _get_user(db, user_id)
    user.is_active = data.is_active
    if not data.is_active:
        # نشست‌های باز کاربر غیرفعال بلافاصله باطل می‌شوند.
        user.token_version += 1
    record_security_event(
        db,
        request,
        "admin_user_enabled" if data.is_active else "admin_user_disabled",
        user_id=user.id,
        email=user.email,
    )
    db.commit()
    db.refresh(user)
    return _admin_user_response(user)


@router.post("/users/{user_id}/revoke-sessions", status_code=status.HTTP_204_NO_CONTENT)
def revoke_user_sessions(
    user_id: int,
    request: Request,
    admin: AdminUser,
    db: DbSession,
):
    user = _get_user(db, user_id)
    user.token_version += 1
    record_security_event(
        db,
        request,
        "admin_sessions_revoked",
        user_id=user.id,
        email=user.email,
    )
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
