import { usePoll } from "./api";

export default function Rider() {
  const [orders] = usePoll("/orders");
  if (!orders) return <p className="pad">Loading...</p>;
  const active = orders.filter((o) => ["rider_assigned", "picked_up"].includes(o.status));
  const past = orders.filter((o) => o.status === "delivered").slice(0, 10);

  const row = (o) => (
    <div className="card order" key={o.id}>
      <b>#{o.id}</b> <span className={"tag " + o.status}>{o.status.replace("_", " ")}</span>
      <div>Pickup: {o.store.name}</div>
      <div>Deliver to: {o.customer_name}</div>
      <div>₹{o.amount}</div>
    </div>
  );

  return (
    <main className="pad">
      <h3>My active orders ({active.length}/2)</h3>
      {active.length ? active.map(row) : <p>No orders right now. New ones are assigned automatically.</p>}
      <h3>Recently delivered</h3>
      {past.map(row)}
    </main>
  );
}
