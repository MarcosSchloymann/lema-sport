import { useEffect, useState } from "react";
import { api, downloadPdf, money } from "../api.js";

export default function Presupuestos() {
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/api/quotes").then(setRows).catch((e) => setErr(e.message));
  }, []);

  return (
    <div>
      <h1>Presupuestos</h1>
      <p style={{ color: "var(--muted)" }}>
        Los presupuestos se generan desde el carrito de la tienda o desde Pedidos. El PDF incluye el nombre de la tienda y el estado de pago.
      </p>
      {err && <p className="error">{err}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>N°</th>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>Origen</th>
              <th>Pago</th>
              <th>Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((q) => (
              <tr key={q.id}>
                <td>LS-{String(q.id).padStart(4, "0")}</td>
                <td>{String(q.quote_date).slice(0, 10)}</td>
                <td>{q.client_name}</td>
                <td>{q.source === "tienda" ? "Tienda" : "Panel"}</td>
                <td>
                  {q.payment_status === "approved"
                    ? "Pagado"
                    : q.payment_status === "pending"
                      ? "Pendiente"
                      : q.payment_status === "rejected"
                        ? "Rechazado"
                        : "Sin pagar"}
                </td>
                <td>{money(q.total)}</td>
                <td className="actions" style={{ marginTop: 0 }}>
                  <button className="btn" onClick={() => downloadPdf(q.id)}>
                    Ver PDF
                  </button>
                  {q.public_token && (
                    <a className="btn ghost" href={`/presupuesto/${q.public_token}`} target="_blank" rel="noreferrer">
                      Link cliente
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
