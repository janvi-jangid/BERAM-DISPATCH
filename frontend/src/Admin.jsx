import { useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import { api, usePoll } from "./api";

const COLUMNS = ["placed", "accepted", "rider_assigned", "picked_up", "delivered", "cancelled"];

function CreateOrder({ stores, onDone }) {
  const [f, setF] = useState({ store_id: "", customer_name: "", customer_lat: "12.98", customer_lng: "77.60", amount: "" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api("/orders", "POST", {
        store_id: +f.store_id, customer_name: f.customer_name,
        customer_lat: +f.customer_lat, customer_lng: +f.customer_lng, amount: +f.amount,
      });
      setError("");
      onDone();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="card create" onSubmit={submit}>
      <select value={f.store_id} onChange={set("store_id")} required>
        <option value="">Store...</option>
        {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <input placeholder="Customer name" value={f.customer_name} onChange={set("customer_name")} required />
      <input placeholder="Lat" value={f.customer_lat} onChange={set("customer_lat")} required />
      <input placeholder="Lng" value={f.customer_lng} onChange={set("customer_lng")} required />
      <input placeholder="Amount" value={f.amount} onChange={set("amount")} required />
      <button className="primary">Create order</button>
      {error && <span className="error">{error}</span>}
    </form>
  );
}

export default function Admin() {
  const [orders, reloadOrders] = usePoll("/orders");
  const [riders] = usePoll("/riders", 1000); // 1s so the riders look smooth on the map
  const [stores] = usePoll("/stores", 60000);
  const [report] = usePoll("/reports", 5000);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  const act = async (id, action) => {
    try {
      setError("");
      await api(`/orders/${id}/${action}`, "POST");
      reloadOrders();
    } catch (e) {
      setError(e.message);
    }
  };

  const rider = riders?.find((r) => r.id === selected);

  return (
    <main className="pad">
      {report && (
        <div className="stats">
          <span>Orders: <b>{report.total_orders}</b></span>
          <span>Cancel rate: <b>{report.cancel_rate_percent}%</b></span>
          <span>Avg delivery: <b>{report.avg_delivery_minutes} min</b></span>
        </div>
      )}
      {stores && <CreateOrder stores={stores} onDone={reloadOrders} />}
      {error && <p className="error">{error}</p>}

      <div className="split">
        <MapContainer center={[12.9716, 77.5946]} zoom={12} className="map">
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
          {stores?.map((s) => (
            <CircleMarker key={"s" + s.id} center={[s.lat, s.lng]} radius={7} pathOptions={{ color: "#b45309", fillOpacity: 0.9 }}>
              <Tooltip>Store: {s.name}</Tooltip>
            </CircleMarker>
          ))}
          {riders?.filter((r) => r.lat).map((r) => (
            <CircleMarker
              key={r.id} center={[r.lat, r.lng]} radius={r.id === selected ? 11 : 8}
              pathOptions={{ color: r.orders.length ? "#2563eb" : "#16a34a", fillOpacity: 0.9 }}
              eventHandlers={{ click: () => setSelected(r.id) }}
            >
              <Tooltip>{r.name} ({r.orders.length}/2)</Tooltip>
            </CircleMarker>
          ))}
          {rider?.orders.map((o) => (
            <CircleMarker key={"c" + o.id} center={[o.customer_lat, o.customer_lng]} radius={6} pathOptions={{ color: "#dc2626" }}>
              <Tooltip>Customer of #{o.id}: {o.customer_name}</Tooltip>
            </CircleMarker>
          ))}
        </MapContainer>

        <div className="card side">
          {rider ? (
            <>
              <h4>{rider.name}</h4>
              {rider.orders.length ? rider.orders.map((o) => (
                <div key={o.id}>#{o.id} <span className={"tag " + o.status}>{o.status.replace("_", " ")}</span> {o.store.name} → {o.customer_name}</div>
              )) : <p>No active orders.</p>}
            </>
          ) : <p>Click a rider on the map to see their orders. Blue = busy, green = free.</p>}
        </div>
      </div>

      <div className="board">
        {COLUMNS.map((s) => {
          const list = orders?.filter((o) => o.status === s) || [];
          return (
            <section key={s} className="col">
              <h4>{s.replace("_", " ")} <span className="count">{list.length}</span></h4>
              {list.slice(0, 15).map((o) => (
                <div className="card order" key={o.id}>
                  <b>#{o.id}</b> ₹{o.amount}
                  <div>{o.store.name} → {o.customer_name}</div>
                  {o.rider && <div>Rider: {o.rider.name}</div>}
                  {o.status === "placed" && <button className="primary" onClick={() => act(o.id, "accept")}>Accept</button>}
                  {["placed", "accepted"].includes(o.status) && <button onClick={() => act(o.id, "cancel")}>Cancel</button>}
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </main>
  );
}
