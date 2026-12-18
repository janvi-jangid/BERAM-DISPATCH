"""Runs on the server every second: auto-cancel, retry assignment, move riders."""
import asyncio

from sqlalchemy import select

from .database import SessionLocal
from .models import Order, User, now
from .rules import ACTIVE, assign_rider, auto_cancel_stale, change_status, distance_km

STEP_KM = 0.08  # a rider moves 80 m every second (fast, so demos are short)


def move_towards(rider: User, lat: float, lng: float) -> bool:
    """Move the rider one step. Returns True when they have reached the point."""
    d = distance_km(rider.latitude, rider.longitude, lat, lng)
    if d <= STEP_KM:
        rider.latitude, rider.longitude = lat, lng
        return True
    f = STEP_KM / d
    rider.latitude += (lat - rider.latitude) * f
    rider.longitude += (lng - rider.longitude) * f
    return False


def tick(db):
    auto_cancel_stale(db)

    # accepted orders that found no free rider earlier get another chance
    for o in db.scalars(select(Order).where(Order.status == "accepted").order_by(Order.id)):
        assign_rider(db, o)

    # each rider works on their oldest active order: store first, then customer
    riders = db.scalars(select(User).where(User.role == "rider", User.latitude.is_not(None))).all()
    for r in riders:
        order = db.scalars(
            select(Order).where(Order.rider_id == r.id, Order.status.in_(ACTIVE)).order_by(Order.assigned_at)
        ).first()
        if not order:
            continue
        if order.status == "rider_assigned":
            if move_towards(r, order.store.latitude, order.store.longitude):
                change_status(order, "picked_up")
        elif move_towards(r, order.customer_lat, order.customer_lng):
            change_status(order, "delivered")
            order.delivered_at = now()
    db.commit()


def run_tick():
    with SessionLocal() as db:
        tick(db)


async def loop():
    while True:
        try:
            await asyncio.to_thread(run_tick)
        except Exception as e:  # keep the loop alive whatever happens
            print("simulation error:", e)
        await asyncio.sleep(1)
