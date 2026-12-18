import { useState } from "react";
import { api } from "./api";

export default function Login({ onLogin }) {
  const [email, setEmail] = useState("admin@beram.com");
  const [password, setPassword] = useState("Admin@123");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    try {
      const { token, user } = await api("/auth/login", "POST", { email, password });
      localStorage.setItem("token", token);
      onLogin(user);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="card login" onSubmit={submit}>
      <h2>BERAM Dispatch</h2>
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
      {error && <p className="error">{error}</p>}
      <button className="primary">Login</button>
      <small>Demo: admin@beram.com / Admin@123 &middot; rider1@beram.com / Rider@123</small>
    </form>
  );
}
