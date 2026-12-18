import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import fabricBanner from "../assets/fabric-banner.jpg";

const empty = {
  storeName: "",
  tagline: "",
  phone: "",
  email: "",
  address: "",
  hours: "",
  whatsapp: "",
  instagram: "",
  facebook: "",
  tiktok: "",
  footer_brand: "",
  footer_left: "",
  footer_right: "",
  logo_url: "",
  hero_url: "",
  hero_slides: [],
  hero_interval_seconds: 10,
  fabric_url: "",
  hero_kicker: "",
  hero_line1: "",
  hero_line2: "",
  hero_line3: "",
  planilla_url: "",
  talles_url: "",
  footer_care: "",
  clients: [],
  club_logos: [],
};

export default function Tienda({ onSaved }) {
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState("");
  const [mp, setMp] = useState(null);
  const [token, setToken] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [mpErr, setMpErr] = useState("");
  const [logoBusy, setLogoBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [params] = useSearchParams();

  useEffect(() => {
    api("/api/public/settings").then((s) =>
      setForm({
        ...empty,
        ...s,
        clients: Array.isArray(s.clients) ? s.clients : [],
        club_logos: Array.isArray(s.club_logos) ? s.club_logos : [],
        hero_slides: Array.isArray(s.hero_slides) ? s.hero_slides : [],
        hero_interval_seconds: Number(s.hero_interval_seconds) || 10,
      })
    );
    api("/api/mp/status").then(setMp).catch(() => setMp(null));
  }, []);

  useEffect(() => {
    if (params.get("mp") === "ok") setMsg("Cuenta de Mercado Pago vinculada");
    if (params.get("mp") === "error") setMpErr(params.get("msg") || "No se pudo vincular Mercado Pago");
  }, [params]);

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function applySaved(saved, keepClients) {
    setForm((f) => ({
      ...empty,
      ...saved,
      clients: Array.isArray(saved.clients) ? saved.clients : keepClients ? f.clients : saved.clients || [],
      club_logos: Array.isArray(saved.club_logos) ? saved.club_logos : f.club_logos,
      hero_slides: Array.isArray(saved.hero_slides) ? saved.hero_slides : f.hero_slides,
      hero_interval_seconds: Number(saved.hero_interval_seconds) || 10,
    }));
  }

  async function saveHeroBanners() {
    setBusy(true);
    setMsg("");
    try {
      const saved = await api("/api/settings", {
        method: "PUT",
        body: {
          hero_slides: form.hero_slides || [],
          hero_interval_seconds: form.hero_interval_seconds,
        },
      });
      applySaved(saved, true);
      setMsg("Banners del hero actualizados");
      onSaved?.(saved);
    } catch (err) {
      setMsg(err.message || "No se pudieron guardar los banners");
    } finally {
      setBusy(false);
    }
  }

  function addHeroSlide() {
    setForm((f) => {
      const slides = Array.isArray(f.hero_slides) ? f.hero_slides : [];
      if (slides.length >= 12) return f;
      return { ...f, hero_slides: [...slides, { desktop: "", mobile: "" }] };
    });
  }

  async function persistHeroSlides(slides, okMsg) {
    setBusy(true);
    try {
      const saved = await api("/api/settings", {
        method: "PUT",
        body: { hero_slides: slides, hero_interval_seconds: form.hero_interval_seconds },
      });
      applySaved(saved, true);
      if (okMsg) setMsg(okMsg);
      onSaved?.(saved);
    } catch (err) {
      setMsg(err.message || "No se pudieron actualizar los banners");
    } finally {
      setBusy(false);
    }
  }

  function moveHeroSlide(index, direction) {
    const slides = [...(form.hero_slides || [])];
    const next = index + direction;
    if (next < 0 || next >= slides.length) return;
    const [item] = slides.splice(index, 1);
    slides.splice(next, 0, item);
    persistHeroSlides(slides, "Orden de banners actualizado");
  }

  function removeHeroSlide(index) {
    const slides = (form.hero_slides || []).filter((_, i) => i !== index);
    persistHeroSlides(slides, "Banner quitado");
  }

  async function uploadHeroSlide(index, slot, file) {
    if (!file) return;
    setBusy(true);
    try {
      await api("/api/settings", {
        method: "PUT",
        body: {
          hero_slides: form.hero_slides || [],
          hero_interval_seconds: form.hero_interval_seconds,
        },
      });
      const fd = new FormData();
      fd.append("image", file);
      const saved = await api(`/api/settings/hero-slides/${index}/${slot}`, { method: "POST", body: fd, isForm: true });
      applySaved(saved, true);
      setMsg(slot === "desktop" ? "Imagen de PC actualizada" : "Imagen de celular actualizada");
      onSaved?.(saved);
    } catch (err) {
      setMsg(err.message || "No se pudo subir el banner");
    } finally {
      setBusy(false);
    }
  }

  async function clearHeroSlide(index, slot) {
    setBusy(true);
    try {
      const saved = await api(`/api/settings/hero-slides/${index}/${slot}`, { method: "DELETE" });
      applySaved(saved, true);
      setMsg("Imagen del banner quitada");
      onSaved?.(saved);
    } catch (err) {
      setMsg(err.message || "No se pudo quitar la imagen");
    } finally {
      setBusy(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    const payload = { ...form };
    delete payload.clients;
    delete payload.club_logos;
    delete payload.logo_url;
    delete payload.hero_url;
    delete payload.hero_slides;
    delete payload.fabric_url;
    delete payload.planilla_url;
    delete payload.talles_url;
    delete payload.mp_connected;
    delete payload.categories;
    const saved = await api("/api/settings", { method: "PUT", body: payload });
    applySaved(saved, true);
    setMsg("Textos de la tienda actualizados");
    onSaved?.(saved);
  }

  async function uploadLogo(file) {
    if (!file) return;
    setLogoBusy(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("image", file);
      const saved = await api("/api/settings/logo", { method: "POST", body: fd, isForm: true });
      setForm({ ...empty, ...saved });
      setMsg("Logo del navbar actualizado");
      onSaved?.(saved);
    } catch (err) {
      setMsg(err.message || "No se pudo subir el logo");
    } finally {
      setLogoBusy(false);
    }
  }

  async function uploadAsset(url, field, file, okMsg) {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append(field, file);
      const saved = await api(url, { method: "POST", body: fd, isForm: true });
      setForm((f) => ({
        ...empty,
        ...saved,
        clients: Array.isArray(saved.clients) ? saved.clients : f.clients,
        hero_slides: Array.isArray(saved.hero_slides) ? saved.hero_slides : f.hero_slides,
        hero_interval_seconds: Number(saved.hero_interval_seconds) || f.hero_interval_seconds,
      }));
      setMsg(okMsg);
      onSaved?.(saved);
    } catch (err) {
      setMsg(err.message || "No se pudo subir el archivo");
    } finally {
      setBusy(false);
    }
  }

  async function uploadDownload(kind, file) {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", kind);
      const saved = await api("/api/settings/file", { method: "POST", body: fd, isForm: true });
      setForm((f) => ({
        ...empty,
        ...saved,
        clients: Array.isArray(saved.clients) ? saved.clients : f.clients,
        hero_slides: Array.isArray(saved.hero_slides) ? saved.hero_slides : f.hero_slides,
        hero_interval_seconds: Number(saved.hero_interval_seconds) || f.hero_interval_seconds,
      }));
      setMsg(kind === "planilla" ? "Planilla cargada" : "Tabla de talles cargada");
      onSaved?.(saved);
    } catch (err) {
      setMsg(err.message || "No se pudo subir el archivo");
    } finally {
      setBusy(false);
    }
  }

  async function saveClients(next) {
    const saved = await api("/api/settings", { method: "PUT", body: { clients: next } });
    setForm((f) => ({ ...f, clients: saved.clients || next }));
    onSaved?.(saved);
  }

  async function uploadClientPhoto(id, file) {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const saved = await api(`/api/settings/clients/${id}/image`, { method: "POST", body: fd, isForm: true });
      setForm((f) => ({ ...empty, ...saved, clients: saved.clients || f.clients }));
      setMsg("Foto de cliente actualizada");
      onSaved?.(saved);
    } catch (err) {
      setMsg(err.message || "No se pudo subir la foto");
    } finally {
      setBusy(false);
    }
  }

  async function uploadClubLogo(file) {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const saved = await api("/api/settings/club-logos", { method: "POST", body: fd, isForm: true });
      setForm((f) => ({ ...f, club_logos: Array.isArray(saved.club_logos) ? saved.club_logos : f.club_logos }));
      setMsg("Logo del carrusel agregado");
      onSaved?.(saved);
    } catch (err) {
      setMsg(err.message || "No se pudo subir el logo");
    } finally {
      setBusy(false);
    }
  }

  async function removeClubLogo(id) {
    setBusy(true);
    try {
      const saved = await api(`/api/settings/club-logos/${id}`, { method: "DELETE" });
      setForm((f) => ({ ...f, club_logos: Array.isArray(saved.club_logos) ? saved.club_logos : [] }));
      setMsg("Logo del carrusel quitado");
      onSaved?.(saved);
    } catch (err) {
      setMsg(err.message || "No se pudo quitar el logo");
    } finally {
      setBusy(false);
    }
  }

  async function removeLogo() {
    setLogoBusy(true);
    try {
      const saved = await api("/api/settings/logo", { method: "DELETE" });
      setForm({ ...empty, ...saved });
      setMsg("Se quitó el logo; se usa el texto de respaldo");
      onSaved?.(saved);
    } catch (err) {
      setMsg(err.message || "No se pudo quitar el logo");
    } finally {
      setLogoBusy(false);
    }
  }

  return (
    <div>
      <h1>Tienda y footer</h1>
      <p style={{ color: "var(--muted)" }}>Estos textos se ven en el pie fijo, el contacto y las redes laterales.</p>
      {msg && <p className="ok">{msg}</p>}

      <div className="form-card">
        <h2>Logo del navbar</h2>
        <p style={{ color: "var(--muted)", marginTop: 0 }}>
          Imagen del botón principal (LEMA SPORTS). PNG o WebP con fondo transparente queda mejor. Tamaño recomendado: 440×116 px (máx. 5 MB).
        </p>
        <div className="row" style={{ alignItems: "center" }}>
          <div>
            <label>Archivo</label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              disabled={logoBusy}
              onChange={(e) => {
                uploadLogo(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
          <div className="logo-preview-wrap">
            {form.logo_url ? (
              <img className="logo-preview" src={form.logo_url} alt="Logo actual" />
            ) : (
              <div className="logo-preview placeholder">Sin imagen · se muestra el texto LEMA SPORTS</div>
            )}
          </div>
        </div>
        <div className="actions">
          {form.logo_url && (
            <button className="btn danger" type="button" disabled={logoBusy} onClick={removeLogo}>
              Quitar logo
            </button>
          )}
        </div>
      </div>

      <div className="form-card">
        <h2>Banners del hero</h2>
        <p style={{ color: "var(--muted)", marginTop: 0 }}>
          Podés agregar varios banners. Cada uno tiene imagen de PC y de celular. El carrusel rota solo si hay dos o más.
        </p>
        <div className="row">
          <div>
            <label>Segundos entre banners</label>
            <input
              type="number"
              min={3}
              max={120}
              value={form.hero_interval_seconds}
              onChange={(e) => set("hero_interval_seconds", Number(e.target.value) || 10)}
            />
            <p className="muted">Entre 3 y 120. Por defecto 10.</p>
          </div>
        </div>
        {(form.hero_slides || []).map((slide, index) => (
          <div key={`hero-slide-${index}`} className="form-card" style={{ marginTop: 12 }}>
            <h2>Banner {index + 1}</h2>
            <div className="actions">
              <button className="btn ghost" type="button" disabled={busy || index === 0} onClick={() => moveHeroSlide(index, -1)}>
                Subir
              </button>
              <button
                className="btn ghost"
                type="button"
                disabled={busy || index >= form.hero_slides.length - 1}
                onClick={() => moveHeroSlide(index, 1)}
              >
                Bajar
              </button>
              <button className="btn danger" type="button" disabled={busy} onClick={() => removeHeroSlide(index)}>
                Quitar
              </button>
            </div>
            <div className="row">
              <div>
                <label>PC</label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={busy}
                  onChange={(e) => {
                    uploadHeroSlide(index, "desktop", e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                {slide.desktop ? (
                  <img className="thumb" src={slide.desktop} alt={`Banner ${index + 1} PC`} />
                ) : (
                  <p className="muted">Sin imagen de PC. Tamaño recomendado: 1920×800 px (JPG o WebP, máx. 5 MB).</p>
                )}
                {slide.desktop && (
                  <button className="btn danger" type="button" disabled={busy} onClick={() => clearHeroSlide(index, "desktop")}>
                    Quitar imagen PC
                  </button>
                )}
              </div>
              <div>
                <label>Celular</label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={busy}
                  onChange={(e) => {
                    uploadHeroSlide(index, "mobile", e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                {slide.mobile ? (
                  <img className="thumb" src={slide.mobile} alt={`Banner ${index + 1} celular`} />
                ) : (
                  <p className="muted">Sin imagen de celular: se usa la de PC. Tamaño recomendado: 1080×1188 px (JPG o WebP, máx. 5 MB).</p>
                )}
                {slide.mobile && (
                  <button className="btn danger" type="button" disabled={busy} onClick={() => clearHeroSlide(index, "mobile")}>
                    Quitar imagen celular
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        <div className="actions">
          <button
            className="btn"
            type="button"
            disabled={busy || (form.hero_slides || []).length >= 12}
            onClick={addHeroSlide}
          >
            Agregar banner
          </button>
          <button className="btn" type="button" disabled={busy} onClick={saveHeroBanners}>
            Guardar banners
          </button>
        </div>
      </div>

      <div className="form-card">
        <h2>Sección telas</h2>
        <p style={{ color: "var(--muted)", marginTop: 0 }}>
          Banner completo de la sección telas. Horizontal, con el texto incluido. Tamaño recomendado: 1600×600 px
          (JPG o WebP, máx. 5 MB).
        </p>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={busy}
          onChange={(e) => {
            uploadAsset("/api/settings/fabric", "image", e.target.files?.[0], "Fondo de telas actualizado");
            e.target.value = "";
          }}
        />
        <img className="thumb" src={form.fabric_url || fabricBanner} alt="Banner de telas" />
        {form.fabric_url ? (
          <div className="actions">
            <button
              className="btn danger"
              type="button"
              disabled={busy}
              onClick={async () => {
                const saved = await api("/api/settings/fabric", { method: "DELETE" });
                setForm((f) => ({ ...empty, ...saved, clients: f.clients }));
                onSaved?.(saved);
              }}
            >
              Volver al banner original
            </button>
          </div>
        ) : (
          <p className="muted">Se usa el banner original de la tienda.</p>
        )}
      </div>

      <form className="form-card" onSubmit={save}>
        <h2>Descargas</h2>
        <div className="row">
          <div>
            <label>Planilla (PDF, Excel, ZIP)</label>
            <input
              type="file"
              disabled={busy}
              onChange={(e) => {
                uploadDownload("planilla", e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <p className="muted">{form.planilla_url ? `Archivo: ${form.planilla_url}` : "Todavía no hay archivo"}</p>
          </div>
          <div>
            <label>Tabla de talles</label>
            <input
              type="file"
              disabled={busy}
              onChange={(e) => {
                uploadDownload("talles", e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <p className="muted">{form.talles_url ? `Archivo: ${form.talles_url}` : "Todavía no hay archivo"}</p>
          </div>
        </div>

        <h2>Footer</h2>
        <div className="row">
          <div>
            <label>Marca en el pie</label>
            <input value={form.footer_brand} onChange={(e) => set("footer_brand", e.target.value)} />
          </div>
          <div>
            <label>Texto izquierda</label>
            <input value={form.footer_left} onChange={(e) => set("footer_left", e.target.value)} />
          </div>
          <div>
            <label>Texto derecha</label>
            <input value={form.footer_right} onChange={(e) => set("footer_right", e.target.value)} />
          </div>
        </div>

        <h2>Redes</h2>
        <div className="row">
          <div>
            <label>WhatsApp (enlace wa.me)</label>
            <input value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="https://wa.me/54911..." />
          </div>
          <div>
            <label>Instagram</label>
            <input value={form.instagram} onChange={(e) => set("instagram", e.target.value)} />
          </div>
          <div>
            <label>Facebook</label>
            <input value={form.facebook} onChange={(e) => set("facebook", e.target.value)} />
          </div>
          <div>
            <label>TikTok</label>
            <input value={form.tiktok} onChange={(e) => set("tiktok", e.target.value)} />
          </div>
        </div>

        <h2>Datos de contacto</h2>
        <div className="row">
          <div>
            <label>Nombre de la tienda</label>
            <input value={form.storeName} onChange={(e) => set("storeName", e.target.value)} />
          </div>
          <div>
            <label>Eslogan</label>
            <input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} />
          </div>
          <div>
            <label>Teléfono</label>
            <input value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </div>
          <div>
            <label>Email</label>
            <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
          </div>
          <div>
            <label>Dirección</label>
            <input value={form.address} onChange={(e) => set("address", e.target.value)} />
          </div>
          <div>
            <label>Horario</label>
            <input value={form.hours} onChange={(e) => set("hours", e.target.value)} />
          </div>
        </div>
        <label>Cuidado de prendas (pie)</label>
        <textarea rows={12} value={form.footer_care} onChange={(e) => set("footer_care", e.target.value)} />
        <div className="actions">
          <button className="btn">Guardar cambios</button>
        </div>
      </form>

      <div className="form-card">
        <h2>Clientes</h2>
        <p style={{ color: "var(--muted)", marginTop: 0 }}>Cada card de la sección Clientes: nombre, ciudad y foto. Foto vertical 3:4, tamaño recomendado: 600×800 px
          (JPG o WebP, máx. 5 MB). Dejá a la persona o el motivo en el centro.
        </p>
        {(form.clients || []).map((c, idx) => (
          <div key={c.id} className="row" style={{ marginBottom: 12, alignItems: "end" }}>
            <div>
              <label>Nombre</label>
              <input
                value={c.name}
                onChange={(e) => {
                  const next = form.clients.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x));
                  setForm((f) => ({ ...f, clients: next }));
                }}
                onBlur={() => saveClients(form.clients)}
              />
            </div>
            <div>
              <label>Ciudad / lugar</label>
              <input
                value={c.place}
                onChange={(e) => {
                  const next = form.clients.map((x, i) => (i === idx ? { ...x, place: e.target.value } : x));
                  setForm((f) => ({ ...f, clients: next }));
                }}
                onBlur={() => saveClients(form.clients)}
              />
            </div>
            <div>
              <label>Foto</label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={busy}
                onChange={(e) => {
                  uploadClientPhoto(c.id, e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {c.image_url && <img className="thumb-sm" src={c.image_url} alt="" />}
            </div>
            <div>
              <button
                className="btn danger"
                type="button"
                onClick={() => saveClients(form.clients.filter((x) => x.id !== c.id))}
              >
                Quitar
              </button>
            </div>
          </div>
        ))}
        <div className="actions">
          <button
            className="btn ghost"
            type="button"
            onClick={() =>
              saveClients([
                ...(form.clients || []),
                { id: `c${Date.now()}`, name: "Nuevo cliente", place: "", image_url: "" },
              ])
            }
          >
            Agregar cliente
          </button>
        </div>

        <h2>Logos del carrusel</h2>
        <p style={{ color: "var(--muted)", marginTop: 0 }}>
          Escudos de la franja verde, debajo de Clientes. PNG sin fondo, tamaño recomendado: 320×320 px (máx. 5 MB).
        </p>
        <label>Agregar logo PNG</label>
        <input
          type="file"
          accept="image/png"
          disabled={busy}
          onChange={(e) => {
            uploadClubLogo(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className="club-logo-list">
          {(form.club_logos || []).map((logo) => (
            <div key={logo.id} className="club-logo-item">
              <img src={logo.image_url} alt="" />
              <button className="btn danger" type="button" disabled={busy} onClick={() => removeClubLogo(logo.id)}>
                Quitar
              </button>
            </div>
          ))}
        </div>
      </div>

      <form
        className="form-card"
        onSubmit={async (e) => {
          e.preventDefault();
          setMpErr("");
          try {
            const st = await api("/api/mp/connect", { method: "POST", body: { access_token: token, public_key: publicKey } });
            setMp(st);
            setToken("");
            setPublicKey("");
            setMsg("Mercado Pago vinculado.");
            const s = await api("/api/public/settings");
            onSaved?.(s);
          } catch (err) {
            setMpErr(err.message);
          }
        }}
      >
        <h2>Mercado Pago</h2>
        <p style={{ color: "var(--muted)" }}>
          Vinculá la cuenta donde querés cobrar los presupuestos de la tienda. En{" "}
          <a href="https://www.mercadopago.com.ar/developers/panel/app" target="_blank" rel="noreferrer">
            Tus integraciones
          </a>{" "}
          creá una aplicación y copiá el Access Token (producción o prueba).
        </p>
        {mp?.connected ? (
          <p className="ok">
            Cuenta vinculada{mp.nickname ? `: ${mp.nickname}` : mp.has_env_token ? " (token de entorno)" : ""}.
          </p>
        ) : (
          <p>Todavía no hay una cuenta vinculada. Los presupuestos del panel siguen funcionando sin cobro online.</p>
        )}
        {mpErr && <p className="error">{mpErr}</p>}
        <div className="row">
          <div>
            <label>Access Token</label>
            <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="APP_USR-…" autoComplete="off" />
          </div>
          <div>
            <label>Public Key (opcional)</label>
            <input value={publicKey} onChange={(e) => setPublicKey(e.target.value)} placeholder="APP_USR-…" autoComplete="off" />
          </div>
        </div>
        <div className="actions">
          <button className="btn" type="submit">
            Vincular cuenta
          </button>
          {mp?.oauth_available && (
            <button
              className="btn ghost"
              type="button"
              onClick={async () => {
                setMpErr("");
                try {
                  const { url } = await api("/api/mp/oauth/start");
                  window.location.href = url;
                } catch (err) {
                  setMpErr(err.message);
                }
              }}
            >
              Vincular con Mercado Pago
            </button>
          )}
          {mp?.connected && (
            <button
              className="btn danger"
              type="button"
              onClick={async () => {
                const st = await api("/api/mp/disconnect", { method: "POST" });
                setMp(st);
                setMsg("Se desvinculó Mercado Pago");
              }}
            >
              Desvincular
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
