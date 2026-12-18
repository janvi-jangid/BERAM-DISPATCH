"""Demo data: 1 admin, 10 riders, 5 stores, 200 orders.

Run:  python -m app.seed      (wipes and re-creates all data)
The API also calls seed_if_empty() on startup, so a fresh database just works.
"""
import random
from datetime import timedelta

from sqlalchemy import select

from .auth import hash_password
from .database import Base, SessionLocal, engine
from .models import Order, Store, User, now

CENTER = (12.9716, 77.5946)  # Bengaluru
STORES = ["Fresh Basket", "Daily Mart", "Spice Kitchen", "Green Grocers", "Pizza Point"]
CUSTOMERS = ["Aarav", "Diya", "Kabir", "Meera", "Rohan", "Sana", "Vihaan", "Isha", "Arjun", "Tara"]


def jitter(v, spread):
    return v + random.uniform(-spread, spread)


def seed(db):
    random.seed(7)
    admin_pw, rider_pw = hash_password("Admin@123"), hash_password("Rider@123")
    db.add(User(name="Admin", email="admin@beram.com", password_hash=admin_pw, role="admin"))
    riders = [
        User(name=f"Rider {i}", email=f"rider{i}@beram.com", password_hash=rider_pw, role="rider",
             latitude=jitter(CENTER[0], 0.04), longitude=jitter(CENTER[1], 0.04))
        for i in range(1, 11)
    ]
    stores = [
        Store(name=n, address=f"{n}, Bengaluru", latitude=jitter(CENTER[0], 0.04), longitude=jitter(CENTER[1], 0.04))
        for n in STORES
    ]
    db.add_all(riders + stores)
    db.flush()

    # 14 live orders (max 2 per rider), 8 waiting, the rest history
    statuses = ["rider_assigned"] * 8 + ["picked_up"] * 6 + ["placed"] * 5 + ["accepted"] * 3
    statuses += ["delivered"] * 150 + ["cancelled"] * 28
    live = 0
    for i, status in enumerate(statuses):
        store = random.choice(stores)
        o = Order(
            store_id=store.id, customer_name=random.choice(CUSTOMERS),
            customer_lat=jitter(CENTER[0], 0.05), customer_lng=jitter(CENTER[1], 0.05),
            amount=round(random.uniform(150, 1500), 2), status=status,
        )
        if status in ("rider_assigned", "picked_up"):
            o.rider_id = riders[live % 10].id  # round robin => never more than 2 each
            o.assigned_at = now() - timedelta(seconds=live)
            live += 1
        elif status in ("delivered", "cancelled"):
            o.created_at = now() - timedelta(hours=random.uniform(1, 150))
            if status == "delivered":
                o.rider_id = random.choice(riders).id
                o.assigned_at = o.created_at + timedelta(minutes=2)
                o.delivered_at = o.created_at + timedelta(minutes=random.uniform(15, 55))
        db.add(o)
    db.commit()


def seed_if_empty():
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if not db.scalar(select(User).limit(1)):
            seed(db)


if __name__ == "__main__":
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed(db)
    print("Seeded. Admin: admin@beram.com / Admin@123   Rider: rider1@beram.com / Rider@123")
