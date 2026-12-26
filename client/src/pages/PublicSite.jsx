import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import CategoryNav from "../components/CategoryNav.jsx";
import ClientCarousel from "../components/ClientCarousel.jsx";
import ClubLogoCarousel from "../components/ClubLogoCarousel.jsx";
import HeroCarousel from "../components/HeroCarousel.jsx";
import ProductCarousel from "../components/ProductCarousel.jsx";
import ShopChrome from "../components/ShopChrome.jsx";

const FALLBACK_CATEGORIES = [
  { id: "camisetas", label: "Camisetas", limit: 0 },
  { id: "shores", label: "Shores", limit: 0 },
  { id: "pantalon", label: "Pantalón", limit: 0 },
  { id: "banderas", label: "Banderas", limit: 0 },
  { id: "algodon", label: "Algodón", limit: 0 },
  { id: "calzas", label: "Calzas", limit: 0 },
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
    const catIds = [...categories.map((c) => c.id), "gorras"];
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
  const sections = useMemo(() => {
    const known = new Set(categories.map((c) => c.id));
    if (!known.has("gorras") && products.some((p) => p.category === "gorras")) {
      return [...categories, { id: "gorras", label: "Gorras", limit: 0 }];
    }
    return categories;
  }, [categories, products]);
  const fabricAfterIndex = Math.min(1, Math.max(0, sections.length - 1));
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

      <div className="sf-cta-row sf-cta-row-purple" id="indumentaria">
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

      <CategoryNav categories={categories} />

      {sections.map((sec, i) => (
        <div key={sec.id}>
          <section className="sf-section" id={sec.id}>
            <SectionTitle>{sec.label}</SectionTitle>
            <ProductCarousel
              products={by(sec.id)}
              emptyText="Todavía no hay artículos en esta sección. Cargalos desde Stocks."
              onOpen={setOpenProduct}
            />
          </section>
          {i === fabricAfterIndex && (
            <div className="sf-cta-row sf-cta-row-purple">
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
        </div>
      ))}

      <section className="sf-section" id="clientes">
        <SectionTitle>Clientes</SectionTitle>
        <ClientCarousel clients={clients} />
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
