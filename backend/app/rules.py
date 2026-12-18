"""All business rules live here, so the API and the simulation share them."""
from datetime import timedelta
from math import asin, cos, radians, sin, sqrt

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import Order, User, now

MAX_ORDERS_PER_RIDER = 2
ACCEPT_TIMEOUT = timedelta(minutes=2)
ACTIVE = ("rider_assigned", "picked_up")  # statuses that count towards a rider's limit

# Each status can only move to the ones listed. This is what stops skipping steps.
TRANSITIONS = {
    "placed": {"accepted", "cancelled"},
    "accepted": {"rider_assigned", "cancelled"},
    "rider_assigned": {"picked_up"},
    "picked_up": {"delivered"},
    "delivered": set(),
    "cancelled": set(),
}


def distance_km(lat1, lng1, lat2, lng2):
    """Haversine distance."""
    dlat, dlng = radians(lat2 - lat1), radians(lng2 - lng1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlng / 2) ** 2
    return 6371 * 2 * asin(sqrt(a))


def change_status(order: Order, new: str):
    if new not in TRANSITIONS[order.status]:
        raise HTTPException(409, f"Cannot change order from '{order.status}' to '{new}'")
    order.status = new


def accept_order(db: Session, order: Order):
    change_status(order, "accepted")
    assign_rider(db, order)


def cancel_order(order: Order):
    # TRANSITIONS only allows cancel from placed / accepted
    change_status(order, "cancelled")


def assign_rider(db: Session, order: Order) -> bool:
    """Give an accepted order to the nearest rider who has fewer than 2 active orders."""
    # Lock rider rows so two orders accepted at once cannot both take a rider's last slot.
    riders = db.scalars(
        select(User).where(User.role == "rider", User.latitude.is_not(None)).with_for_update()
    ).all()
    counts = dict(
        db.execute(
            select(Order.rider_id, func.count()).where(Order.status.in_(ACTIVE)).group_by(Order.rider_id)
        ).all()
    )
    free = [r for r in riders if counts.get(r.id, 0) < MAX_ORDERS_PER_RIDER]
    if not free:
        return False  # stays "accepted"; the simulation retries every second
    s = order.store
    nearest = min(free, key=lambda r: distance_km(r.latitude, r.longitude, s.latitude, s.longitude))
    change_status(order, "rider_assigned")
    order.rider_id = nearest.id
    order.rider = nearest
    order.assigned_at = now()
    return True


def auto_cancel_stale(db: Session):
    cutoff = now() - ACCEPT_TIMEOUT
    for o in db.scalars(select(Order).where(Order.status == "placed", Order.created_at < cutoff)):
        cancel_order(o)
