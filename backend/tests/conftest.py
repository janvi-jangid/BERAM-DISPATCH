import os

# Use a separate database so tests never touch real data.
base = os.getenv("DATABASE_URL", "postgresql+psycopg://postgres:postgres@localhost:5432/beram_dispatch")
os.environ["DATABASE_URL"] = base.rsplit("/", 1)[0] + "/beram_test"

import pytest  # noqa: E402
from sqlalchemy import create_engine, text  # noqa: E402

admin = create_engine(base, isolation_level="AUTOCOMMIT")
with admin.connect() as c:
    if not c.scalar(text("select 1 from pg_database where datname='beram_test'")):
        c.execute(text("create database beram_test"))

from app.database import Base, SessionLocal, engine  # noqa: E402
from app.models import Order, Store, User  # noqa: E402


@pytest.fixture()
def db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as s:
        yield s


@pytest.fixture()
def world(db):
    """One store, one rider next to it."""
    store = Store(name="S", address="a", latitude=12.97, longitude=77.59)
    rider = User(name="R", email="r@x.com", password_hash="x", role="rider", latitude=12.97, longitude=77.59)
    db.add_all([store, rider])
    db.commit()
    return store, rider


def make_order(db, store, status="placed"):
    o = Order(store_id=store.id, customer_name="C", customer_lat=12.98, customer_lng=77.6, amount=100, status=status)
    db.add(o)
    db.commit()
    return o
