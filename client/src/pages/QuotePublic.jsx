import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api, money } from "../api.js";
import ShopChrome from "../components/ShopChrome.jsx";

const LABELS = {
  unpaid: "Sin pagar",
  pending: "Pago pendiente",
  approved: "Pagado",
  rejected: "Pago rechazado",
};

export default function QuotePublic({ theme, setTheme, settings, user }) {
  const { token } = useParams();
  const location = useLocation();
  const [quote, setQuote] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const mpError = location.state?.mp_error;
  const params = new URLSearchParams(location.search);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const paymentId = params.get("payment_id") || params.get("collection_id");
        if (paymentId) {
          const q = await api(`/api/public/quotes/${token}/sync`, { method: "POST", body: { payment_id: paymentId } });
          if (!cancelled) setQuote(q);
          return;
        }
        const q = await api(`/api/public/quotes/${token}`);
        if (!cancelled) setQuote(q);
      } catch (e) {
        if (!cancelled) setErr(e.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, location.search]);

  async function pay() {
    setBusy(true);
    setErr("");
    try {
      const data = await api(`/api/public/quotes/${token}/pay`, { method: "POST" });
      if (data.checkout_url) {
        window.location.href = data.checkout_url;
        return;
      }
      setQuote(data.quote);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (err && !quote) {
    return (
      <ShopChrome theme={theme} setTheme={setTheme} settings={settings} user={user}>
        <div className="page public">
          <p className="error">{err}</p>
          <Link to="/">Volver a la tienda</Link>
        </div>
      </ShopChrome>
    );
  }
  if (!quote) return <div className="boot">Cargando presupuesto…</div>;

  const mpFlag = params.get("mp");
  const paid = quote.payment_status === "approved";

  return (
    <ShopChrome theme={theme} setTheme={setTheme} settings={settings} user={user}>
    <div className="page public">
      <h1>Presupuesto LS-{String(quote.id).padStart(4, "0")}</h1>
      <p>
        {quote.client_name} · {String(quote.quote_date).slice(0, 10)} · {LABELS[quote.payment_status] || quote.payment_status}
      </p>
      {mpFlag === "success" && !paid && <p className="ok">Mercado Pago confirmó el retorno. Estamos sincronizando el pago.</p>}
      {mpFlag === "failure" && <p className="error">El pago no se completó. Podés intentar de nuevo.</p>}
      {mpFlag === "pending" && <p>El pago quedó pendiente de acreditación.</p>}
      {mpError && <p className="error">No se pudo abrir Mercado Pago: {mpError}. El presupuesto igual quedó generado.</p>}
      {err && <p className="error">{err}</p>}
      <div className="table-wrap" style={{ margin: "16px 0" }}>
        <table>
          <thead>
            <tr>
              <th>Artículo</th>
              <th>Cant.</th>
              <th>P. unit.</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {(quote.items_json || []).map((it, i) => (
              <tr key={i}>
                <td>{it.name}</td>
                <td>{it.qty}</td>
                <td>{money(it.price)}</td>
                <td>{money(Number(it.qty) * Number(it.price))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <strong>Total: {money(quote.total)}</strong>
      </p>
      <div className="actions">
        {!paid && (quote.checkout_url || settings?.mp_connected) && (
          <button className="btn" disabled={busy} onClick={pay}>
            {busy ? "Redirigiendo…" : "Pagar con Mercado Pago"}
          </button>
        )}
        <a className="btn ghost" href={`/api/public/quotes/${token}/pdf`} target="_blank" rel="noreferrer">
          Descargar PDF
        </a>
        <Link className="btn ghost" to="/" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>
          Volver a la tienda
        </Link>
      </div>
    </div>
    </ShopChrome>
  );
}
