import { useState } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, CircleMarker, Marker, Tooltip } from "react-leaflet";
import { api, usePoll } from "./api";
import { Tag, Stepper, label } from "./ui.jsx";

// Icons are created once so the marker element survives updates and can glide (CSS transition).
const dot = (cls) => L.divIcon({ className: "rider-icon", html: `<span class="rider-dot ${cls}"></span>`, iconSize: [18, 18] });
const ICONS = { free: dot("free"), busy: dot("busy"), "free sel": dot("free sel"), "busy sel": dot("busy sel") };
const STORE_ICON = L.divIcon({ className: "rider-icon", html: '<span class="store-dot"></span>', iconSize: [14, 14] });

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
      <label>Store
        <select id="o-store" value={f.store_id} onChange={set("store_id")} required>
          <option value="">Choose a store</option>
          {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label>Customer
        <input id="o-name" placeholder="Name" value={f.customer_name} onChange={set("customer_name")} required />
      </label>
      <label>Latitude
        <input id="o-lat" value={f.customer_lat} onChange={set("customer_lat")} required />
      </label>
      <label>Longitude
        <input id="o-lng" value={f.customer_lng} onChange={set("customer_lng")} required />
      </label>
      <label>Amount (₹)
        <input id="o-amount" placeholder="499" value={f.amount} onChange={set("amount")} required />
      </label>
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
          <div className="card tile"><b>{report.total_orders}</b><span>Total orders</span></div>
          <div className="card tile"><b>{report.cancel_rate_percent}%</b><span>Cancel rate</span></div>
          <div className="card tile"><b>{report.avg_delivery_minutes} min</b><span>Avg delivery</span></div>
          <div className="card tile"><b>{riders ? riders.filter((r) => r.orders.length).length : 0}/{riders?.length || 0}</b><span>Riders busy</span></div>
        </div>
      )}
      <div className="sec"><h3>New order</h3></div>
      {stores && <CreateOrder stores={stores} onDone={reloadOrders} />}
      {error && <p className="error">{error}</p>}

      <div className="sec"><h3>Live riders</h3><span>updates every second</span></div>
      <div className="split">
        <div className="mapwrap">
        <div className="legend"><span><i style={{ background: "#2563eb" }} />Busy</span><span><i style={{ background: "#16a34a" }} />Free</span><span><i style={{ background: "var(--accent)", borderRadius: 2 }} />Store</span></div>
        <span className="map-tag">Janvi Jangid</span>
        <MapContainer center={[12.9716, 77.5946]} zoom={12} className="map">
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
          {stores?.map((s) => (
            <Marker key={"s" + s.id} position={[s.lat, s.lng]} icon={STORE_ICON}>
              <Tooltip>Store: {s.name}</Tooltip>
            </Marker>
          ))}
          {riders?.filter((r) => r.lat).map((r) => (
            <Marker
              key={r.id} position={[r.lat, r.lng]}
              icon={ICONS[(r.orders.length ? "busy" : "free") + (r.id === selected ? " sel" : "")]}
              eventHandlers={{ click: () => setSelected(r.id) }}
            >
              <Tooltip>{r.name} ({r.orders.length}/2)</Tooltip>
            </Marker>
          ))}
          {rider?.orders.map((o) => (
            <CircleMarker key={"c" + o.id} center={[o.customer_lat, o.customer_lng]} radius={6} pathOptions={{ color: "#dc2626" }}>
              <Tooltip>Customer of #{o.id}: {o.customer_name}</Tooltip>
            </CircleMarker>
          ))}
        </MapContainer>
        </div>

        <div className="card side">
          {rider ? (
            <>
              <h4>{rider.name}</h4>
              {rider.orders.length ? rider.orders.map((o) => (
                <div className="row" key={o.id}>
                  <b>#{o.id}</b> <Tag status={o.status} />
                  <div>{o.store.name} → {o.customer_name}</div>
                  <Stepper status={o.status} />
                </div>
              )) : <p className="empty">No active orders.</p>}
            </>
          ) : <p className="empty">Click a rider on the map to see their orders.</p>}
        </div>
      </div>

      <div className="sec"><h3>Orders by status</h3><span>updates every 2 seconds</span></div>
      <div className="board">
        {COLUMNS.map((s) => {
          const list = orders?.filter((o) => o.status === s) || [];
          return (
            <section key={s} className={"col " + s}>
              <h4>{label(s)} <span className="count">{list.length}</span></h4>
              {list.slice(0, 15).map((o) => (
                <div className="card order" key={o.id}>
                  <div className="top"><b>#{o.id}</b> <span>₹{o.amount}</span></div>
                  <div>{o.store.name} → {o.customer_name}</div>
                  {o.rider && <div className="sub">Rider: {o.rider.name}</div>}
                  <div className="actions">
                    {o.status === "placed" && <button className="primary" onClick={() => act(o.id, "accept")}>Accept</button>}
                    {["placed", "accepted"].includes(o.status) && <button onClick={() => act(o.id, "cancel")}>Cancel</button>}
                  </div>
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </main>
  );
}
