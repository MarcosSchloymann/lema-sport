import { useEffect, useMemo, useState } from "react";
import { api, money } from "../api.js";

const emptyProduct = {
  name: "",
  description: "",
  price: "",
  category: "camisetas",
  stock: "",
  sort_order: "0",
  image_hint: "jersey",
  active: 1,
};

const FALLBACK_CATEGORIES = [
  { id: "camisetas", label: "Camisetas", limit: 0 },
  { id: "shores", label: "Shores", limit: 0 },
  { id: "pantalon", label: "Pantalón", limit: 0 },
  { id: "banderas", label: "Banderas", limit: 0 },
  { id: "algodon", label: "Algodón", limit: 0 },
  { id: "calzas", label: "Calzas", limit: 0 },
];

export default function Stocks({ onSaved }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [product, setProduct] = useState(emptyProduct);
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [msg, setMsg] = useState("");
  const [newCatLabel, setNewCatLabel] = useState("");

  async function load() {
    const [p, settings] = await Promise.all([api("/api/products"), api("/api/public/settings")]);
    setProducts(p);
    const cats = Array.isArray(settings.categories) && settings.categories.length
      ? settings.categories
      : FALLBACK_CATEGORIES;
    setCategories(cats);
    onSaved?.(settings);
    setProduct((prev) => ({
      ...prev,
      category: cats.some((c) => c.id === prev.category) ? prev.category : cats[0].id,
    }));
  }

  useEffect(() => {
    load();
  }, []);

  const byCategory = useMemo(() => {
    const map = {};
    for (const c of categories) map[c.id] = [];
    for (const p of products) {
      const key = map[p.category] ? p.category : categories[0]?.id;
      if (!key) continue;
      if (!map[key]) map[key] = [];
      map[key].push(p);
    }
    for (const id of Object.keys(map)) {
      map[id].sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0) || a.id - b.id);
    }
    return map;
  }, [products, categories]);

  function pickImage(file) {
    setImageFile(file || null);
    setPreview(file ? URL.createObjectURL(file) : product.image_url || "");
  }

  function resetProduct(categoryId) {
    setProduct({
      ...emptyProduct,
      category: categoryId || categories[0]?.id || "camisetas",
    });
    setImageFile(null);
    setPreview("");
  }

  async function saveCategories(next) {
    const saved = await api("/api/settings", { method: "PUT", body: { categories: next } });
    const cats = saved.categories || next;
    setCategories(cats);
    onSaved?.(saved);
    return cats;
  }

  async function saveProduct(e) {
    e.preventDefault();
    const fd = new FormData();
    fd.append("name", product.name);
    fd.append("description", product.description || "");
    fd.append("price", String(Number(product.price) || 0));
    fd.append("stock", String(Number(product.stock) || 0));
    fd.append("sort_order", String(Number(product.sort_order) || 0));
    fd.append("category", product.category || categories[0]?.id || "camisetas");
    fd.append("active", String(product.active ?? 1));
    fd.append("image_hint", product.image_hint || "");
    if (imageFile) fd.append("image", imageFile);
    if (product.id) await api(`/api/products/${product.id}`, { method: "PUT", body: fd, isForm: true });
    else await api("/api/products", { method: "POST", body: fd, isForm: true });
    const cat = product.category;
    resetProduct(cat);
    setMsg("Artículo guardado");
    await load();
  }

  function productFormData(p, extra = {}) {
    const fd = new FormData();
    fd.append("name", p.name);
    fd.append("description", p.description || "");
    fd.append("price", String(Number(p.price) || 0));
    fd.append("stock", String(Number(extra.stock ?? p.stock) || 0));
    fd.append("sort_order", String(Number(extra.sort_order ?? p.sort_order) || 0));
    fd.append("category", p.category || "camisetas");
    fd.append("active", String(extra.active ?? p.active ?? 1));
    fd.append("image_hint", p.image_hint || "");
    return fd;
  }

  async function toggleSale(p) {
    const next = Number(p.active) === 0 ? 1 : 0;
    await api(`/api/products/${p.id}`, { method: "PUT", body: productFormData(p, { active: next }), isForm: true });
    setMsg(next ? "El artículo volvió a la venta" : "El artículo se ocultó de la tienda");
    if (product.id === p.id) setProduct({ ...product, active: next });
    await load();
  }

  async function removeProduct(p) {
    if (!confirm(`¿Eliminar "${p.name}"?`)) return;
    await api(`/api/products/${p.id}`, { method: "DELETE" });
    if (product.id === p.id) resetProduct(p.category);
    setMsg("Artículo eliminado");
    await load();
  }

  async function moveProduct(list, index, dir) {
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const a = list[index];
    const b = list[target];
    await Promise.all([
      api(`/api/products/${a.id}`, { method: "PUT", body: productFormData(a, { sort_order: Number(b.sort_order) || 0 }), isForm: true }),
      api(`/api/products/${b.id}`, { method: "PUT", body: productFormData(b, { sort_order: Number(a.sort_order) || 0 }), isForm: true }),
    ]);
    await load();
  }

  async function addCategory(e) {
    e.preventDefault();
    const label = newCatLabel.trim();
    if (!label) return;
    const idBase = label
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `cat-${Date.now()}`;
    let id = idBase;
    let n = 2;
    while (categories.some((c) => c.id === id)) {
      id = `${idBase}-${n++}`;
    }
    const next = [...categories, { id, label, limit: 0 }];
    await saveCategories(next);
    setNewCatLabel("");
    setMsg(`Categoría "${label}" creada. Tiene su propio carrusel en la tienda.`);
    resetProduct(id);
  }

  async function renameCategory(cat, label) {
    const next = categories.map((c) => (c.id === cat.id ? { ...c, label } : c));
    await saveCategories(next);
    setMsg("Nombre de categoría actualizado");
  }

  async function setCategoryLimit(cat, limit) {
    const next = categories.map((c) => (c.id === cat.id ? { ...c, limit: Math.max(0, Number(limit) || 0) } : c));
    await saveCategories(next);
  }

  async function removeCategory(cat) {
    if (categories.length <= 1) {
      setMsg("Tiene que quedar al menos una categoría");
      return;
    }
    const count = (byCategory[cat.id] || []).length;
    if (count > 0) {
      setMsg(`No se puede borrar "${cat.label}": tiene ${count} artículo(s). Movelos antes.`);
      return;
    }
    if (!confirm(`¿Eliminar la categoría "${cat.label}" y su carrusel?`)) return;
    const next = categories.filter((c) => c.id !== cat.id);
    await saveCategories(next);
    setMsg("Categoría eliminada");
    resetProduct(next[0]?.id);
  }

  return (
    <div>
      <h1>Stocks</h1>
      {msg && <p className="ok">{msg}</p>}

      <form className="form-card" onSubmit={addCategory}>
        <h2>Categorías / carruseles</h2>
        <p style={{ color: "var(--muted)", marginTop: 0 }}>
          Cada categoría es un carrusel en la tienda (Diseños, Algodón, Gorras…). Podés agregar más.
        </p>
        <div className="row">
          <div>
            <label>Nueva categoría</label>
            <input value={newCatLabel} onChange={(e) => setNewCatLabel(e.target.value)} placeholder="Ej. Conjuntos" />
          </div>
        </div>
        <div className="actions">
          <button className="btn" type="submit">
            Agregar categoría
          </button>
        </div>
      </form>

      <form className="form-card" onSubmit={saveProduct}>
        <h2>{product.id ? "Editar artículo" : "Alta de artículo"}</h2>
        <div className="row">
          <div>
            <label>Nombre</label>
            <input value={product.name} onChange={(e) => setProduct({ ...product, name: e.target.value })} required />
          </div>
          <div>
            <label>Precio</label>
            <input type="number" min="0" step="0.01" value={product.price} onChange={(e) => setProduct({ ...product, price: e.target.value })} required />
          </div>
          <div>
            <label>Stock</label>
            <input type="number" min="0" value={product.stock} onChange={(e) => setProduct({ ...product, stock: e.target.value })} />
          </div>
          <div>
            <label>Orden</label>
            <input type="number" value={product.sort_order} onChange={(e) => setProduct({ ...product, sort_order: e.target.value })} />
          </div>
          <div>
            <label>Categoría</label>
            <select value={product.category} onChange={(e) => setProduct({ ...product, category: e.target.value })}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <label className="check-inline">
          <input
            type="checkbox"
            checked={Number(product.active) !== 0}
            onChange={(e) => setProduct({ ...product, active: e.target.checked ? 1 : 0 })}
          />
          A la venta (se muestra en la tienda)
        </label>
        <label>Descripción</label>
        <textarea value={product.description} onChange={(e) => setProduct({ ...product, description: e.target.value })} />
        <label>Foto del artículo</label>
        <p className="muted" style={{ margin: "0 0 6px" }}>
          Tamaño recomendado: 1000×1150 px (proporción 1:1,15), JPG o WebP, máx. 5 MB. Dejá la prenda centrada.
        </p>
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => pickImage(e.target.files?.[0])} />
        {(preview || product.image_url) && <img className="thumb" src={preview || product.image_url} alt="Vista previa" />}
        <div className="actions">
          <button className="btn">{product.id ? "Actualizar artículo" : "Alta de artículo"}</button>
          {product.id && (
            <button type="button" className="btn ghost" onClick={() => resetProduct(product.category)}>
              Nuevo
            </button>
          )}
        </div>
      </form>

      {categories.map((cat) => {
        const list = byCategory[cat.id] || [];
        return (
          <section key={cat.id} className="form-card stock-cat-section">
            <div className="stock-cat-head">
              <h2>{cat.label}</h2>
              <div className="row" style={{ flex: 1 }}>
                <div>
                  <label>Nombre en tienda</label>
                  <input
                    defaultValue={cat.label}
                    key={`${cat.id}-${cat.label}`}
                    onBlur={(e) => {
                      const v = e.target.value.trim();
                      if (v && v !== cat.label) renameCategory(cat, v);
                    }}
                  />
                </div>
                <div>
                  <label>Máx. en carrusel (0 = todos)</label>
                  <input
                    type="number"
                    min="0"
                    defaultValue={cat.limit || 0}
                    key={`${cat.id}-limit-${cat.limit}`}
                    onBlur={(e) => setCategoryLimit(cat, e.target.value)}
                  />
                </div>
              </div>
              <button className="btn danger" type="button" onClick={() => removeCategory(cat)}>
                Borrar categoría
              </button>
            </div>

            <div className="actions" style={{ marginBottom: 12 }}>
              <button className="btn ghost" type="button" onClick={() => resetProduct(cat.id)}>
                + Artículo en {cat.label}
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th></th>
                    <th>Artículo</th>
                    <th>Precio</th>
                    <th>Stock</th>
                    <th>Orden</th>
                    <th>Venta</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {list.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ color: "var(--muted)" }}>
                        Sin artículos en esta categoría.
                      </td>
                    </tr>
                  )}
                  {list.map((p, index) => (
                    <tr key={p.id}>
                      <td>{p.image_url ? <img className="thumb-sm" src={p.image_url} alt="" /> : "—"}</td>
                      <td>{p.name}</td>
                      <td>{money(p.price)}</td>
                      <td>{p.stock}</td>
                      <td>{p.sort_order ?? 0}</td>
                      <td>{Number(p.active) === 0 ? "Oculto" : "A la venta"}</td>
                      <td>
                        <div className="actions" style={{ margin: 0 }}>
                          <button className="btn ghost" type="button" disabled={index === 0} onClick={() => moveProduct(list, index, -1)}>
                            ↑
                          </button>
                          <button
                            className="btn ghost"
                            type="button"
                            disabled={index === list.length - 1}
                            onClick={() => moveProduct(list, index, 1)}
                          >
                            ↓
                          </button>
                          <button
                            className="btn ghost"
                            type="button"
                            onClick={() => {
                              setProduct({ ...p, sort_order: String(p.sort_order ?? 0) });
                              setImageFile(null);
                              setPreview(p.image_url || "");
                            }}
                          >
                            Editar
                          </button>
                          <button className="btn ghost" type="button" onClick={() => toggleSale(p)}>
                            {Number(p.active) === 0 ? "Poner a la venta" : "Sacar de venta"}
                          </button>
                          <button className="btn danger" type="button" onClick={() => removeProduct(p)}>
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}
