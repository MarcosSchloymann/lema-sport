import { useEffect, useMemo, useState } from "react";
import { api, money } from "../api.js";

const empty = {
  client_name: "",
  sale_date: new Date().toISOString().slice(0, 10),
  total: "",
  adelantado: "",
  cancelado: "",
  notes: "",
};

export default function Ventas() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [err, setErr] = useState("");

  async function load() {
    setRows(await api("/api/sales"));
  }
  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  const adeudado = useMemo(() => {
    const t = Number(form.total) || 0;
    const a = Number(form.adelantado) || 0;
    const c = Number(form.cancelado) || 0;
    return Math.max(0, t - a - c);
  }, [form]);

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function save(e) {
    e.preventDefault();
    setErr("");
    const payload = {
      ...form,
      total: Number(form.total) || 0,
      adelantado: Number(form.adelantado) || 0,
      cancelado: Number(form.cancelado) || 0,
      items_json: [],
    };
    try {
      if (form.id) await api(`/api/sales/${form.id}`, { method: "PUT", body: payload });
      else await api("/api/sales", { method: "POST", body: payload });
      setForm(empty);
      await load();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  return (
    <div>
      <h1>Ventas</h1>
      <form className="form-card" onSubmit={save}>
        <div className="row">
          <div>
            <label>Cliente</label>
            <input value={form.client_name} onChange={(e) => set("client_name", e.target.value)} required />
          </div>
          <div>
            <label>Fecha</label>
            <input type="date" value={form.sale_date} onChange={(e) => set("sale_date", e.target.value)} required />
          </div>
          <div>
            <label>Total</label>
            <input type="number" min="0" step="0.01" value={form.total} onChange={(e) => set("total", e.target.value)} required />
          </div>
          <div>
            <label>Adelantado</label>
            <input type="number" min="0" step="0.01" value={form.adelantado} onChange={(e) => set("adelantado", e.target.value)} />
          </div>
          <div>
            <label>Cancelado</label>
            <input type="number" min="0" step="0.01" value={form.cancelado} onChange={(e) => set("cancelado", e.target.value)} />
          </div>
          <div>
            <label>Adeudado (auto)</label>
            <input readOnly value={adeudado} />
          </div>
        </div>
        <label>Notas</label>
        <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} />
        {err && <p className="error">{err}</p>}
        <div className="actions">
          <button className="btn">{form.id ? "Actualizar venta" : "Registrar venta"}</button>
          {form.id && (
            <button type="button" className="btn ghost" onClick={() => setForm(empty)}>
              Cancelar edición
            </button>
          )}
        </div>
      </form>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>Total</th>
              <th>Adelantado</th>
              <th>Adeudado</th>
              <th>Cancelado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{String(r.sale_date).slice(0, 10)}</td>
                <td>{r.client_name}</td>
                <td>{money(r.total)}</td>
                <td>{money(r.adelantado)}</td>
                <td>{money(r.adeudado)}</td>
                <td>{money(r.cancelado)}</td>
                <td>
                  <button className="btn ghost" onClick={() => setForm({ ...r, sale_date: String(r.sale_date).slice(0, 10) })}>
                    Editar
                  </button>{" "}
                  <button
                    className="btn danger"
                    onClick={async () => {
                      await api(`/api/sales/${r.id}`, { method: "DELETE" });
                      load();
                    }}
                  >
                    Borrar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
