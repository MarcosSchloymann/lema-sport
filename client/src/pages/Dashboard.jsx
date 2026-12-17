import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, money } from "../api.js";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/api/dashboard").then(setStats).catch((e) => setErr(e.message));
  }, []);

  if (err) return <p className="error">{err}</p>;
  if (!stats) return <p>Cargando dashboard…</p>;

  return (
    <div>
      <h1>Dashboard</h1>
      <p style={{ color: "var(--muted)" }}>Resumen de ventas, pedidos, presupuestos y stock.</p>
      <div className="kpis">
        <div className="kpi">
          Facturado
          <b>{money(stats.billed)}</b>
        </div>
        <div className="kpi">
          Cobrado
          <b>{money(stats.collected)}</b>
        </div>
        <div className="kpi">
          Adeudado
          <b>{money(stats.debt)}</b>
        </div>
        <div className="kpi">
          Ventas
          <b>{stats.salesCount}</b>
        </div>
        <div className="kpi">
          Pedidos abiertos
          <b>{stats.openOrders}</b>
        </div>
        <div className="kpi">
          Presupuestos
          <b>{stats.quotes}</b>
        </div>
        <div className="kpi">
          Artículos bajo stock
          <b>{stats.lowStock}</b>
        </div>
        <div className="kpi">
          Insumos bajos
          <b>{stats.lowSupplies}</b>
        </div>
      </div>
      <div className="actions">
        <Link className="btn" to="/app/ventas">
          Ir a ventas
        </Link>
        <Link className="btn ghost" to="/app/pedidos">
          Ir a pedidos
        </Link>
        <Link className="btn ghost" to="/app/stocks">
          Ir a stocks
        </Link>
        <Link className="btn ghost" to="/app/insumos">
          Ir a insumos
        </Link>
        <Link className="btn ghost" to="/app/tienda">
          Footer y redes
        </Link>
      </div>
    </div>
  );
}
