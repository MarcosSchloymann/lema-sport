import { useState } from "react";
import { Link } from "react-router-dom";
import { login } from "../auth.js";
import { BrandLogo } from "../components/ShopChrome.jsx";

export default function Login({ onLogin, theme, setTheme, settings }) {
  const [email, setEmail] = useState("admin@lemasport.com");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const user = await login(email, password);
      onLogin(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={onSubmit}>
        <div className="panel-logo panel-logo-login">
          <BrandLogo logoUrl={settings?.logo_url} />
        </div>
        <h2>Ingreso al panel</h2>
        <p style={{ color: "var(--muted)" }}>Presupuestos, ventas, pedidos, stocks e insumos.</p>
        <label>Email</label>
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="username" />
        <label>Contraseña</label>
        <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="current-password" />
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button className="btn" disabled={busy}>
            {busy ? "Ingresando…" : "Entrar"}
          </button>
          <button type="button" className="btn ghost" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            Tema
          </button>
          <Link className="btn ghost" to="/">
            Volver a la tienda
          </Link>
        </div>
      </form>
    </div>
  );
}
