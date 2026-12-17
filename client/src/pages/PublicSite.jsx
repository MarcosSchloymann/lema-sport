import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import fabricBanner from "../assets/fabric-banner.jpg";
import ClubLogoCarousel from "../components/ClubLogoCarousel.jsx";
import HeroCarousel from "../components/HeroCarousel.jsx";
import ProductCarousel from "../components/ProductCarousel.jsx";
import ShopChrome from "../components/ShopChrome.jsx";

const FALLBACK_CATEGORIES = [
  { id: "disenos", label: "Diseños", limit: 0 },
  { id: "algodon", label: "Algodón", limit: 0 },
  { id: "gorras", label: "Gorras", limit: 0 },
];

const FALLBACK_CLIENTS = [
  { id: "c1", name: "Brujas Voley", place: "Posadas, Misiones", image_url: "" },
  { id: "c2", name: "Club de Amigos", place: "Posadas, Misiones", image_url: "" },
  { id: "c3", name: "Club Atlético", place: "Posadas, Misiones", image_url: "" },
  { id: "c4", name: "Real Zafra", place: "Sáenz Peña, Chaco", image_url: "" },
];

function SectionTitle({ children }) {
  return (
    <header className="sf-section-head">
      <h2>{children}</h2>
      <span className="sf-section-line" aria-hidden />
    </header>
  );
}

function waHref(base, productName) {
  if (!base) return "";
  try {
    const url = new URL(base);
    const text = `Hola, quiero consultar por ${productName}`;
    if (url.hostname.includes("wa.me") || url.hostname.includes("whatsapp")) {
      url.searchParams.set("text", text);
      return url.toString();
    }
  } catch {
    /* ignore */
  }
  return base;
}

export default function PublicSite({ theme, setTheme, settings, user }) {
  const [products, setProducts] = useState([]);
  const [active, setActive] = useState("somos");
  const [openProduct, setOpenProduct] = useState(null);
  const s = settings || {};

  const categories = useMemo(() => {
    if (Array.isArray(s.categories) && s.categories.length) return s.categories;
    return FALLBACK_CATEGORIES;
  }, [s.categories]);

  const clients = useMemo(() => {
    if (Array.isArray(s.clients) && s.clients.length) return s.clients;
    return FALLBACK_CLIENTS;
  }, [s.clients]);

  useEffect(() => {
    api("/api/public/products").then(setProducts).catch(() => setProducts([]));
  }, []);

  useEffect(() => {
    if (!openProduct) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setOpenProduct(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openProduct]);

  useEffect(() => {
    const catIds = categories.map((c) => c.id);
    const ids = ["somos", "indumentaria", "clientes", "contacto", ...catIds];
    const obs = new IntersectionObserver(
      (entries) => {
        const vis = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!vis?.target?.id) return;
        const id = vis.target.id;
        if (id === "indumentaria" || catIds.includes(id)) setActive("indumentaria");
        else if (id === "clientes") setActive("clientes");
        else if (id === "contacto") setActive("contacto");
        else if (id === "somos") setActive("somos");
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.15, 0.4] }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [products.length, categories]);

  const by = (cat) => products.filter((p) => p.category === cat);
  const fabricAfterIndex = Math.min(1, Math.max(0, categories.length - 1));
  const hasHeroBanner =
    (Array.isArray(s.hero_slides) && s.hero_slides.some((slide) => slide?.desktop || slide?.mobile)) || Boolean(s.hero_url);

  return (
    <ShopChrome
      theme={theme}
      setTheme={setTheme}
      settings={s}
      user={user}
      home
      active={active}
      products={products}
      onPickProduct={setOpenProduct}
    >
      <section className={`sf-hero${hasHeroBanner ? " has-banner" : ""}`} id="somos" aria-label="Banners">
        <HeroCarousel settings={s} />
      </section>

      <div className="sf-strip" id="indumentaria">
        <p>{categories.map((c) => c.label).join(" · ") || "Indumentaria deportiva"}</p>
      </div>

      <div className="sf-cta-row">
        {s.planilla_url ? (
          <a className="sf-cta" href={s.planilla_url} download>
            Descargar planilla
          </a>
        ) : (
          <a className="sf-cta" href="#indumentaria">
            Descargar planilla
          </a>
        )}
      </div>

      {categories.map((sec, i) => (
        <div key={sec.id}>
          {i === fabricAfterIndex && (
            <section className="sf-fabric has-photo" aria-label="Trabajamos con variedad de telas">
              <img
                src={s.fabric_url || fabricBanner}
                alt="Trabajamos con variedad de telas"
                onError={(e) => {
                  if (e.currentTarget.src !== fabricBanner) e.currentTarget.src = fabricBanner;
                }}
              />
            </section>
          )}
          <section className="sf-section" id={sec.id}>
            <SectionTitle>{sec.label}</SectionTitle>
            <ProductCarousel
              products={by(sec.id)}
              emptyText="Todavía no hay artículos en esta sección. Cargalos desde Stocks."
              onOpen={setOpenProduct}
            />
            {i === fabricAfterIndex && (
              <div className="sf-cta-row">
                {s.talles_url ? (
                  <a className="sf-cta" href={s.talles_url} download>
                    Descargar tabla de talles
                  </a>
                ) : (
                  <a className="sf-cta" href={`#${categories[categories.length - 1]?.id || "clientes"}`}>
                    Descargar tabla de talles
                  </a>
                )}
              </div>
            )}
          </section>
        </div>
      ))}

      <section className="sf-section" id="clientes">
        <SectionTitle>Clientes</SectionTitle>
        <div className="sf-clients">
          {clients.map((c) => (
            <article key={c.id || c.name} className="sf-client">
              {c.image_url ? (
                <img className="sf-client-photo" src={c.image_url} alt={c.name} />
              ) : (
                <div className="sf-client-photo" aria-hidden />
              )}
              <h3>{c.name}</h3>
              <p>{c.place}</p>
            </article>
          ))}
        </div>
      </section>

      <ClubLogoCarousel logos={s.club_logos} />

      {openProduct && (
        <div className="sf-modal" role="dialog" aria-modal="true" aria-labelledby="sf-modal-title">
          <button className="sf-modal-backdrop" type="button" aria-label="Cerrar" onClick={() => setOpenProduct(null)} />
          <article className="sf-modal-card">
            <button className="sf-modal-close" type="button" onClick={() => setOpenProduct(null)} aria-label="Cerrar">
              ×
            </button>
            {openProduct.image_url ? (
              <img className="sf-modal-img" src={openProduct.image_url} alt={openProduct.name} />
            ) : (
              <div className="sf-modal-img placeholder" aria-hidden />
            )}
            <div className="sf-modal-body">
              <h2 id="sf-modal-title">{openProduct.name}</h2>
              <p>{openProduct.description || "Consultanos por WhatsApp para cotizar este artículo."}</p>
              {s.whatsapp && (
                <a className="sf-cta" href={waHref(s.whatsapp, openProduct.name)} target="_blank" rel="noreferrer">
                  Consultar por WhatsApp
                </a>
              )}
            </div>
          </article>
        </div>
      )}
    </ShopChrome>
  );
}
