from datetime import timedelta

import pytest
from fastapi import HTTPException

from app.models import now
from app.rules import accept_order, auto_cancel_stale, cancel_order, change_status
from app.simulation import tick

from .conftest import make_order


def test_status_cannot_skip_steps(db, world):
    order = make_order(db, world[0])
    with pytest.raises(HTTPException):
        change_status(order, "picked_up")
    with pytest.raises(HTTPException):
        change_status(order, "delivered")


@pytest.mark.parametrize("status", ["rider_assigned", "picked_up", "delivered"])
def test_cancel_only_when_placed_or_accepted(db, world, status):
    with pytest.raises(HTTPException):
        cancel_order(make_order(db, world[0], status))


def test_accept_assigns_nearest_rider(db, world):
    order = make_order(db, world[0])
    accept_order(db, order)
    assert order.status == "rider_assigned" and order.rider_id == world[1].id


def test_rider_gets_at_most_two_orders(db, world):
    orders = [make_order(db, world[0]) for _ in range(3)]
    for o in orders:
        accept_order(db, o)
        db.commit()
    assert [o.status for o in orders] == ["rider_assigned", "rider_assigned", "accepted"]


def test_unaccepted_order_auto_cancels_after_2_minutes(db, world):
    old = make_order(db, world[0])
    old.created_at = now() - timedelta(minutes=3)
    fresh = make_order(db, world[0])
    auto_cancel_stale(db)
    assert (old.status, fresh.status) == ("cancelled", "placed")


def test_rider_moves_to_store_then_customer_and_delivers(db, world):
    order = make_order(db, world[0])
    accept_order(db, order)
    db.commit()
    seen = [order.status]
    for _ in range(400):
        tick(db)
        if seen[-1] != order.status:
            seen.append(order.status)
        if order.status == "delivered":
            break
    assert seen == ["rider_assigned", "picked_up", "delivered"]
