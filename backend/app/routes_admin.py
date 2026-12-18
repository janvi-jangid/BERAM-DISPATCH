from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .auth import admin_only
from .database import get_db
from .models import Order, Store, User
from .routes_orders import order_out
from .rules import ACTIVE

router = APIRouter(prefix="/api", tags=["admin"], dependencies=[Depends(admin_only)])


@router.get("/stores")
def stores(db: Session = Depends(get_db)):
    return [{"id": s.id, "name": s.name, "lat": s.latitude, "lng": s.longitude} for s in db.scalars(select(Store))]


@router.get("/riders")
def riders(db: Session = Depends(get_db)):
    """Every rider with live position and their current orders (for the map)."""
    out = []
    for r in db.scalars(select(User).where(User.role == "rider").order_by(User.id)):
        orders = db.scalars(select(Order).where(Order.rider_id == r.id, Order.status.in_(ACTIVE))).all()
        out.append({"id": r.id, "name": r.name, "lat": r.latitude, "lng": r.longitude,
                    "orders": [order_out(o) for o in orders]})
    return out


@router.get("/reports")
def reports(db: Session = Depends(get_db)):
    total = db.scalar(select(func.count()).select_from(Order))
    cancelled = db.scalar(select(func.count()).where(Order.status == "cancelled"))
    avg_secs = db.scalar(select(func.avg(func.extract("epoch", Order.delivered_at - Order.created_at))).where(Order.status == "delivered"))
    per_rider = db.execute(
        select(User.name, func.count(Order.id)).join(Order, Order.rider_id == User.id).group_by(User.name).order_by(User.name)
    ).all()
    return {
        "total_orders": total,
        "cancel_rate_percent": round(100 * cancelled / total, 1) if total else 0,
        "avg_delivery_minutes": round(float(avg_secs) / 60, 1) if avg_secs else 0,
        "orders_per_rider": [{"rider": n, "orders": c} for n, c in per_rider],
    }
