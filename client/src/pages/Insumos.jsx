import { useEffect, useState } from "react";
import { api } from "../api.js";

const emptySupply = { name: "", unit: "metro", stock_qty: "", used_qty: 0 };

export default function Insumos() {
  const [supplies, setSupplies] = useState([]);
  const [supply, setSupply] = useState(emptySupply);
  const [useQty, setUseQty] = useState({});
  const [msg, setMsg] = useState("");

  async function load() {
    setSupplies(await api("/api/supplies"));
  }

  useEffect(() => {
    load().catch((err) => setMsg(err.message || "No se pudieron cargar los insumos"));
  }, []);

  async function saveSupply(e) {
    e.preventDefault();
    const body = { ...supply, stock_qty: Number(supply.stock_qty) || 0, used_qty: Number(supply.used_qty) || 0 };
    if (supply.id) await api(`/api/supplies/${supply.id}`, { method: "PUT", body });
    else await api("/api/supplies", { method: "POST", body });
    setSupply(emptySupply);
    setMsg("Insumo guardado");
    await load();
  }

  async function consume(id) {
    const qty = Number(useQty[id] || 0);
    if (!qty) return;
    await api(`/api/supplies/${id}/use`, { method: "POST", body: { qty } });
    setUseQty((u) => ({ ...u, [id]: "" }));
    setMsg("Consumo descontado");
    await load();
  }

  return (
    <div>
      <h1>Insumos</h1>
      <p style={{ color: "var(--muted)" }}>Tela, hilo y demás materiales en metro o kilo.</p>
      {msg && <p className="ok">{msg}</p>}

      <form className="form-card" onSubmit={saveSupply}>
        <h2>{supply.id ? "Editar insumo" : "Alta de insumo"}</h2>
        <div className="row">
          <div>
            <label>Nombre</label>
            <input value={supply.name} onChange={(e) => setSupply({ ...supply, name: e.target.value })} required />
          </div>
          <div>
            <label>Unidad</label>
            <select value={supply.unit} onChange={(e) => setSupply({ ...supply, unit: e.target.value })}>
              <option value="metro">Metro</option>
              <option value="kilo">Kilo</option>
            </select>
          </div>
          <div>
            <label>Stock ingresado</label>
            <input
              type="number"
              min="0"
              step="0.001"
              value={supply.stock_qty}
              onChange={(e) => setSupply({ ...supply, stock_qty: e.target.value })}
              required
            />
          </div>
          <div>
            <label>Ya usado</label>
            <input
              type="number"
              min="0"
              step="0.001"
              value={supply.used_qty}
              onChange={(e) => setSupply({ ...supply, used_qty: e.target.value })}
            />
          </div>
        </div>
        <div className="actions">
          <button className="btn">{supply.id ? "Actualizar insumo" : "Alta de insumo"}</button>
          {supply.id && (
            <button type="button" className="btn ghost" onClick={() => setSupply(emptySupply)}>
              Nuevo
            </button>
          )}
        </div>
      </form>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Insumo</th>
              <th>Unidad</th>
              <th>Ingresado</th>
              <th>Usado</th>
              <th>Restante</th>
              <th>Consumir</th>
            </tr>
          </thead>
          <tbody>
            {supplies.length === 0 && (
              <tr>
                <td colSpan={6} style={{ color: "var(--muted)" }}>
                  Todavía no hay insumos.
                </td>
              </tr>
            )}
            {supplies.map((s) => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td>{s.unit}</td>
                <td>{s.stock_qty}</td>
                <td>{s.used_qty}</td>
                <td>
                  <strong>{s.remaining}</strong>
                </td>
                <td>
                  <div className="actions" style={{ margin: 0 }}>
                    <input
                      style={{ maxWidth: 90 }}
                      type="number"
                      min="0"
                      step="0.001"
                      value={useQty[s.id] || ""}
                      onChange={(e) => setUseQty({ ...useQty, [s.id]: e.target.value })}
                      placeholder="usado"
                    />
                    <button className="btn" type="button" onClick={() => consume(s.id)}>
                      Descontar
                    </button>
                    <button className="btn ghost" type="button" onClick={() => setSupply(s)}>
                      Editar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
