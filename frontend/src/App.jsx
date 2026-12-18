import { useEffect, useState } from "react";
import { api, getToken } from "./api";
import Login from "./Login.jsx";
import Admin from "./Admin.jsx";
import Rider from "./Rider.jsx";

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
  if (!user) return <Login onLogin={setUser} />;
  return (
    <>
      <header className="bar">
        <b>BERAM Dispatch</b>
        <span>
          {user.name} ({user.role}) <button onClick={logout}>Logout</button>
        </span>
      </header>
      {user.role === "admin" ? <Admin /> : <Rider />}
    </>
  );
}
