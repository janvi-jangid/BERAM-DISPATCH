import { usePoll } from "./api";
import { Stepper, Tag } from "./ui.jsx";

export default function Rider() {
  const [orders] = usePoll("/orders");
  if (!orders) return <p className="pad">Loading...</p>;
  const active = orders.filter((o) => ["rider_assigned", "picked_up"].includes(o.status));
  const past = orders.filter((o) => o.status === "delivered").slice(0, 10);

  const row = (o) => (
    <div className="card order" key={o.id}>
      <div className="top"><b>#{o.id}</b> <span>₹{o.amount}</span></div>
      <Tag status={o.status} />
      <div>Pickup: {o.store.name}</div>
      <div className="sub">Deliver to: {o.customer_name}</div>
      <Stepper status={o.status} />
    </div>
  );

  return (
    <main className="pad rider">
      <h3>My active orders ({active.length}/2)</h3>
      <div className="stats">{active.length ? active.map(row) : <p className="side empty">No orders right now. New ones are assigned automatically.</p>}</div>
      <h3>Recently delivered</h3>
      <div className="stats">{past.map(row)}</div>
    </main>
  );
}
