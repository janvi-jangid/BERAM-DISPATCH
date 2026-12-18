from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .auth import admin_only, current_user
from .database import get_db
from .models import Order, Store, User
from .rules import accept_order, cancel_order

router = APIRouter(prefix="/api/orders", tags=["orders"])


class OrderIn(BaseModel):
    store_id: int
    customer_name: str = Field(min_length=1, max_length=100)
    customer_lat: float = Field(ge=-90, le=90)
    customer_lng: float = Field(ge=-180, le=180)
    amount: float = Field(gt=0, le=1_000_000)


def order_out(o: Order):
    return {
        "id": o.id,
        "status": o.status,
        "amount": o.amount,
        "customer_name": o.customer_name,
        "customer_lat": o.customer_lat,
        "customer_lng": o.customer_lng,
        "store": {"id": o.store.id, "name": o.store.name, "lat": o.store.latitude, "lng": o.store.longitude},
        "rider": {"id": o.rider.id, "name": o.rider.name} if o.rider else None,
        "created_at": o.created_at,
    }


def get_order(db: Session, order_id: int) -> Order:
    order = db.get(Order, order_id)
    if not order:
        raise HTTPException(404, "Order not found")
    return order


@router.get("")
def list_orders(status: str | None = None, user: User = Depends(current_user), db: Session = Depends(get_db)):
    q = select(Order).order_by(Order.id.desc())
    if user.role == "rider":  # riders only ever see their own orders
        q = q.where(Order.rider_id == user.id)
    if status:
        q = q.where(Order.status == status)
    return [order_out(o) for o in db.scalars(q.limit(300))]


@router.post("", status_code=201)
def create_order(body: OrderIn, _: User = Depends(admin_only), db: Session = Depends(get_db)):
    if not db.get(Store, body.store_id):
        raise HTTPException(422, "Store does not exist")
    order = Order(**body.model_dump())
    db.add(order)
    db.commit()
    db.refresh(order)
    return order_out(order)


@router.get("/{order_id}")
def view_order(order_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    order = get_order(db, order_id)
    if user.role == "rider" and order.rider_id != user.id:
        raise HTTPException(403, "Not your order")
    return order_out(order)


@router.post("/{order_id}/accept")
def accept(order_id: int, _: User = Depends(admin_only), db: Session = Depends(get_db)):
    order = get_order(db, order_id)
    accept_order(db, order)
    db.commit()
    return order_out(order)


@router.post("/{order_id}/cancel")
def cancel(order_id: int, _: User = Depends(admin_only), db: Session = Depends(get_db)):
    order = get_order(db, order_id)
    cancel_order(order)
    db.commit()
    return order_out(order)
