import { useEffect, useState } from "react";
import { api, getToken } from "./api";
import Login from "./Login.jsx";
import Admin from "./Admin.jsx";
import Rider from "./Rider.jsx";
import { Footer } from "./ui.jsx";

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());

  useEffect(() => {
    if (getToken()) api("/auth/me").then(setUser).catch(() => localStorage.removeItem("token")).finally(() => setReady(true));
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  if (!ready) return null;
  if (!user) return <><Login onLogin={setUser} /><Footer /></>;
  return (
    <>
      <header className="bar">
        <div className="brand">
          <div className="logo">B</div>
          <div>
            <b>BERAM Dispatch</b>
            <small>by Janvi Jangid</small>
          </div>
        </div>
        <div className="who">
          <span>{user.name}</span>
          <em>{user.role}</em>
          <button className="ghost" onClick={logout}>Logout</button>
        </div>
      </header>
      {user.role === "admin" ? <Admin /> : <Rider />}
      <Footer />
    </>
  );
}
