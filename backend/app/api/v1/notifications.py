"""Notification System Module: Push, Email, SMS alerts, read-state & test dispatch."""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models import Notification, User
from app.schemas.domain import NotificationCreate
from app.services.notification_service import create_notification

router = APIRouter(prefix="/notifications", tags=["Notifications"])


def _scope_notifications_query(query, current_user: User):
    if current_user.role == "Administrator":
        return query
    if current_user.role == "Fleet Manager":
        return query.filter(
            (Notification.user_id == current_user.id)
            | (Notification.target_role == "Fleet Manager")
            | (Notification.category.in_(["Maintenance Alert", "Vehicle Health", "Fuel Analytics", "Driver Assignment", "System Alert"]))
        )
    if current_user.role == "Dispatcher":
        return query.filter(
            (Notification.user_id == current_user.id)
            | (Notification.target_role == "Dispatcher")
            | (Notification.category.in_(["Shipment Delay", "Shipment Update", "Delivery Notification", "Route Change", "Driver Assignment"]))
        )
    # Driver: strictly personal or Driver-targeted notifications
    return query.filter((Notification.user_id == current_user.id) | (Notification.target_role == "Driver"))


@router.get("")
def list_notifications(
    category: Optional[str] = None,
    channel: Optional[str] = None,
    unread_only: bool = False,
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = _scope_notifications_query(db.query(Notification), current_user)
    if category:
        query = query.filter(Notification.category == category)
    if channel:
        query = query.filter(Notification.channel == channel)
    if unread_only:
        query = query.filter(Notification.is_read == False)  # noqa: E712

    items = query.order_by(Notification.created_at.desc()).limit(limit).all()
    unread_count = _scope_notifications_query(
        db.query(Notification).filter(Notification.is_read == False),  # noqa: E712
        current_user,
    ).count()

    return {
        "unread_count": unread_count,
        "items": [
            {
                "id": n.id,
                "category": n.category,
                "channel": n.channel,
                "delivery_status": n.delivery_status,
                "title": n.title,
                "message": n.message,
                "severity": n.severity,
                "target_role": n.target_role,
                "is_read": n.is_read,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in items
        ],
    }


@router.post("/dispatch", status_code=201)
def dispatch_notification(
    payload: NotificationCreate,
    current_user: User = Depends(require_roles("Administrator", "Fleet Manager", "Dispatcher")),
    db: Session = Depends(get_db),
):
    notif = create_notification(
        db,
        category=payload.category,
        title=payload.title,
        message=payload.message,
        severity=payload.severity,
        channel=payload.channel,
        target_role=payload.target_role,
        recipient_email=payload.recipient_email or current_user.email,
    )
    return {
        "id": notif.id,
        "delivery_status": notif.delivery_status,
        "channel": notif.channel,
        "title": notif.title,
    }


@router.patch("/{notif_id}/read")
def mark_notification_read(
    notif_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notif = _scope_notifications_query(db.query(Notification).filter(Notification.id == notif_id), current_user).first()
    if not notif:
        raise HTTPException(status_code=403 if db.query(Notification).filter(Notification.id == notif_id).first() else 404, detail="Notification not accessible.")
    notif.is_read = True
    db.commit()
    return {"id": notif.id, "is_read": True}


@router.post("/mark-all-read")
def mark_all_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scoped_ids = [
        n.id
        for n in _scope_notifications_query(
            db.query(Notification).filter(Notification.is_read == False),  # noqa: E712
            current_user,
        ).all()
    ]
    if scoped_ids:
        db.query(Notification).filter(Notification.id.in_(scoped_ids)).update({"is_read": True}, synchronize_session=False)
    db.commit()
    return {"message": "All visible notifications marked as read."}
