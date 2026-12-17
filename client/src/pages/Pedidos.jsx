import { useEffect, useMemo, useRef, useState } from "react";
import { api, downloadPdf, money } from "../api.js";

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function Pedidos() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [client, setClient] = useState("");
  const [date, setDate] = useState(today());
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState([{ productId: "", name: "", qty: 1, price: "" }]);
  const [msg, setMsg] = useState("");
  const [importItems, setImportItems] = useState([]);
  const [importImage, setImportImage] = useState(null);
  const [done, setDone] = useState({});
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const drawing = useRef(false);

  useEffect(() => {
    Promise.all([api("/api/products"), api("/api/orders")]).then(([p, o]) => {
      setProducts(p);
      setOrders(o);
    });
  }, []);

  const prices = useMemo(() => [...new Set(products.map((p) => Number(p.price)).filter(Boolean))], [products]);
  const total = lines.reduce((a, l) => a + Number(l.qty || 0) * Number(l.price || 0), 0);

  function setLine(i, patch) {
    setLines((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  function pickProduct(i, id) {
    const p = products.find((x) => String(x.id) === String(id));
    if (!p) return setLine(i, { productId: id });
    setLine(i, { productId: id, name: p.name, price: p.price });
  }

  async function saveOrder(e) {
    e.preventDefault();
    const items = lines.filter((l) => l.name);
    const order = await api("/api/orders", {
      method: "POST",
      body: { client_name: client, order_date: date, notes, items_json: items, total },
    });
    setOrders((prev) => [order, ...prev]);
    setMsg("Pedido guardado");
  }

  async function toQuote(order) {
    const q = await api(`/api/orders/${order.id}/quote`, { method: "POST" });
    setMsg(`Presupuesto LS-${String(q.id).padStart(4, "0")} generado`);
    await downloadPdf(q.id);
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    const data = await api("/api/import/list", { method: "POST", body, isForm: true });
    setImportItems((data.items || []).map((text, i) => ({ id: i + 1, text })));
    setImportImage(data.imageDataUrl || null);
    setDone({});
    e.target.value = "";
  }

  function drawList() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = Math.min(900, wrapRef.current?.clientWidth || 700);
    const lineH = 42;
    const header = 90;
    const h = importImage ? Math.round(w * 1.25) : header + Math.max(importItems.length, 1) * lineH + 40;
    canvas.width = w * 2;
    canvas.height = h * 2;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    const ctx = canvas.getContext("2d");
    ctx.scale(2, 2);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--bg-card").trim() || "#111";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, w, 70);
    ctx.fillStyle = "rgb(161,253,3)";
    ctx.font = "700 22px Segoe UI";
    ctx.fillText("Lema Sport — lista de pedidos", 16, 32);
    ctx.fillStyle = "#fff";
    ctx.font = "12px Segoe UI";
    ctx.fillText("Marcá con el dedo o el mouse para tachar. Podés borrar ítems de la lista.", 16, 52);

    if (importImage) {
      const img = new Image();
      img.onload = () => {
        const maxH = h - 80;
        const scale = Math.min(w / img.width, maxH / img.height);
        ctx.drawImage(img, 8, 78, img.width * scale, img.height * scale);
      };
      img.src = importImage;
      return;
    }

    importItems.forEach((item, i) => {
      const y = header + i * lineH;
      ctx.fillStyle = i % 2 ? "rgba(161,253,3,0.08)" : "transparent";
      ctx.fillRect(8, y, w - 16, lineH - 4);
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--text").trim() || "#eee";
      ctx.font = "16px Segoe UI";
      ctx.fillText(`${i + 1}. ${item.text}`, 18, y + 26);
      if (done[item.id]) {
        ctx.strokeStyle = "rgb(161,253,3)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(16, y + 22);
        ctx.lineTo(w - 20, y + 22);
        ctx.stroke();
      }
    });
  }

  useEffect(() => {
    drawList();
  }, [importItems, importImage, done]);

  function canvasPos(ev) {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const src = ev.touches ? ev.touches[0] : ev;
    return { x: src.clientX - rect.left, y: src.clientY - rect.top };
  }

  function startDraw(ev) {
    drawing.current = true;
    const ctx = canvasRef.current.getContext("2d");
    const { x, y } = canvasPos(ev);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scale = canvasRef.current.width / canvasRef.current.getBoundingClientRect().width;
    ctx.strokeStyle = "rgb(161,253,3)";
    ctx.lineWidth = 4 * scale;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x * scale, y * scale);
    canvasRef.current._last = { x: x * scale, y: y * scale };
    ctx.restore();
  }
  function moveDraw(ev) {
    if (!drawing.current) return;
    ev.preventDefault();
    const ctx = canvasRef.current.getContext("2d");
    const { x, y } = canvasPos(ev);
    const scale = canvasRef.current.width / canvasRef.current.getBoundingClientRect().width;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.strokeStyle = "rgb(161,253,3)";
    ctx.lineWidth = 4 * scale;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(canvasRef.current._last.x, canvasRef.current._last.y);
    ctx.lineTo(x * scale, y * scale);
    ctx.stroke();
    canvasRef.current._last = { x: x * scale, y: y * scale };
    ctx.restore();
  }
  function endDraw() {
    drawing.current = false;
  }

  function downloadPng() {
    const a = document.createElement("a");
    a.href = canvasRef.current.toDataURL("image/png");
    a.download = "lema-sport-pedidos.png";
    a.click();
  }

  return (
    <div>
      <h1>Pedidos</h1>
      <form className="form-card" onSubmit={saveOrder}>
        <div className="row">
          <div>
            <label>Cliente</label>
            <input value={client} onChange={(e) => setClient(e.target.value)} required />
          </div>
          <div>
            <label>Fecha</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label>Total (auto)</label>
            <input readOnly value={total} list="money-opts" />
          </div>
        </div>
        <datalist id="money-opts">
          {prices.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        {lines.map((line, i) => (
          <div className="row" key={i} style={{ marginTop: 8 }}>
            <div>
              <label>Artículo</label>
              <select value={line.productId} onChange={(e) => pickProduct(i, e.target.value)}>
                <option value="">Elegir…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Cantidad</label>
              <input type="number" min="1" value={line.qty} onChange={(e) => setLine(i, { qty: e.target.value })} />
            </div>
            <div>
              <label>Precio</label>
              <input list="money-opts" value={line.price} onChange={(e) => setLine(i, { price: e.target.value })} />
            </div>
          </div>
        ))}
        <label>Notas</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="actions">
          <button type="button" className="btn ghost" onClick={() => setLines((l) => [...l, { productId: "", name: "", qty: 1, price: "" }])}>
            Agregar renglón
          </button>
          <button className="btn">Guardar pedido</button>
        </div>
      </form>
      {msg && <p className="ok">{msg}</p>}

      <h2>Pedidos cargados</h2>
      <div className="table-wrap" style={{ marginBottom: 24 }}>
        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>Total</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{String(o.order_date).slice(0, 10)}</td>
                <td>{o.client_name}</td>
                <td>{money(o.total)}</td>
                <td>{o.status}</td>
                <td>
                  <button className="btn" onClick={() => toQuote(o)}>
                    Generar presupuesto PDF
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Lista visual desde archivo</h2>
      <p style={{ color: "var(--muted)" }}>Subí Excel, CSV, Word (.docx) o una imagen (JPG/PNG). Tachá con mouse o touch, o eliminá solicitudes.</p>
      <input type="file" accept=".xlsx,.xls,.csv,.docx,.jpg,.jpeg,.png,.webp" onChange={onFile} />
      {importItems.length > 0 && (
        <div style={{ marginTop: 12 }}>
          {importItems.map((item) => (
            <div className={`check-item ${done[item.id] ? "done" : ""}`} key={item.id}>
              <button type="button" className="btn ghost" onClick={() => setDone((d) => ({ ...d, [item.id]: !d[item.id] }))}>
                {done[item.id] ? "Desmarcar" : "Tachar"}
              </button>
              <span>{item.text}</span>
              <button
                type="button"
                className="btn danger"
                onClick={() => setImportItems((items) => items.filter((x) => x.id !== item.id))}
              >
                Eliminar
              </button>
            </div>
          ))}
        </div>
      )}
      {(importItems.length > 0 || importImage) && (
        <div className="checklist" ref={wrapRef} style={{ marginTop: 12 }}>
          <canvas
            ref={canvasRef}
            onPointerDown={startDraw}
            onPointerMove={moveDraw}
            onPointerUp={endDraw}
            onPointerLeave={endDraw}
          />
          <div className="actions">
            <button className="btn" type="button" onClick={downloadPng}>
              Descargar imagen
            </button>
            <button className="btn ghost" type="button" onClick={drawList}>
              Redibujar lista
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
