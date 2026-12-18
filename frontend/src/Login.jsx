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
      <div className="card login">
        <div className="brandpane">
          <div>
            <div className="logo">B</div>
            <h2 style={{ marginTop: 18 }}>Every order, <em>on the move.</em></h2>
            <p>Accept orders, auto-assign riders and watch deliveries live.</p>
          </div>
          <small>Delivery management console</small>
        </div>
        <form onSubmit={submit}>
          <h3>Welcome back</h3>
          <label htmlFor="email">Email
            <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
          </label>
          <label htmlFor="password">Password
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="primary">Login</button>
          <small className="demo">Demo<br />admin@beram.com / Admin@123<br />rider1@beram.com / Rider@123</small>
          <div className="sign">Crafted by <b>Janvi Jangid</b></div>
        </form>
      </div>
    </div>
  );
}
