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
    <div className="stage">
      <form className="card login" onSubmit={submit}>
        <div className="logo">B</div>
        <h2>BERAM Dispatch</h2>
        <p>Sign in to manage orders and riders.</p>
        <label htmlFor="email">Email
          <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
        </label>
        <label htmlFor="password">Password
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="primary">Login</button>
        <small className="demo">Demo: admin@beram.com / Admin@123 &middot; rider1@beram.com / Rider@123</small>
        <div className="sign">Crafted by <b>Janvi Jangid</b></div>
      </form>
    </div>
  );
}
