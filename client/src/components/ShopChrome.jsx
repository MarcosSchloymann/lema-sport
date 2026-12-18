import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

const HOME_TABS = [
  { id: "somos", label: "Somos" },
  { id: "indumentaria", label: "Indumentaria" },
  { id: "clientes", label: "Clientes" },
  { id: "contacto", label: "Contacto" },
];

const SOMOS_TEXT = [
  "Somos un emprendimiento argentino con más de 3 años de trayectoria en el diseño y la confección de indumentaria deportiva personalizada.",
  "Nacimos de la pasión por el deporte y el diseño, con el objetivo de crear prendas que combinen calidad, comodidad, rendimiento e identidad.",
  "Desarrollamos camisetas, musculosas, conjuntos deportivos, shorts, calzas, tops y remeras de algodón, adaptándonos al estilo y las necesidades de cada cliente, equipo o institución.",
  "Cuidamos cada detalle, desde el diseño hasta la confección, porque sabemos que una camiseta representa mucho más que una prenda: representa pertenencia, esfuerzo y pasión.",
  "Desde Salta, llegamos a todo el país, acompañando a quienes eligen superarse dentro y fuera de la cancha.",
];

const OLD_FOOTER_CARE =
  "Lavá las prendas del revés, con agua fría y sin suavizante para conservar colores y estampados.";

const CARE_INTRO =
  "En LEMA SPORTS queremos que disfrutes de tu indumentaria por mucho más tiempo. Para conservar la calidad de los tejidos, la intensidad de los colores y el buen estado de los estampados, escudos y apliques termotransferibles, te recomendamos seguir estos consejos.";

const CARE_SECTIONS = [
  {
    title: "Lavado",
    items: [
      "Lavá las prendas a mano o en lavarropas con un programa delicado, utilizando agua fría o a una temperatura máxima de 30 °C.",
      "Colocá las prendas del revés antes de lavarlas para proteger los estampados y apliques.",
      "Utilizá jabón neutro o detergente suave. Evitá el uso de lavandina, blanqueadores y productos abrasivos.",
      "No retuerzas ni estrujes las prendas para eliminar el exceso de agua.",
      "Evitá dejarlas en remojo durante períodos prolongados.",
    ],
  },
  {
    title: "Secado",
    items: [
      "Dejá secar las prendas de manera natural, preferentemente del revés, a la sombra y en un ambiente ventilado.",
      "Evitá la exposición prolongada al sol para preservar la intensidad de los colores.",
      "No utilices secadora, ya que las altas temperaturas pueden deteriorar los tejidos, escudos y estampados.",
    ],
  },
  {
    title: "Planchado",
    items: [
      "Recomendamos evitar el planchado de las prendas deportivas de poliéster.",
      "Si fuera necesario, realizalo del revés y a temperatura mínima.",
      "Nunca apliques calor directamente sobre escudos, vinilos, estampas o apliques termotransferibles.",
    ],
  },
  {
    title: "Cuidados adicionales",
    items: [
      "Evitá el contacto con superficies rugosas, abrojos, cierres metálicos y elementos que puedan dañar o enganchar la tela.",
      "No guardes las prendas húmedas ni transpiradas.",
      "Respetá las indicaciones de cuidado específicas de cada producto.",
    ],
  },
];

const CARE_CLOSE =
  "Un buen cuidado prolonga la vida útil de tu indumentaria y conserva su calidad, comodidad y apariencia original.";

const CARE_SIGN = "LEMA SPORTS | Calidad que te acompaña en cada desafío.";

const CARE_DEFAULT = [
  CARE_INTRO,
  ...CARE_SECTIONS.flatMap((section) => [section.title, ...section.items]),
  CARE_CLOSE,
  CARE_SIGN,
].join("\n");

function showStructuredCare(text) {
  const value = String(text || "").trim();
  return !value || value === OLD_FOOTER_CARE || value === CARE_DEFAULT;
}

const INDUMENTARIA_ITEMS = [
  "Musculosas",
  "Conjuntos deportivos",
  "Shorts deportivos",
  "Calzas",
  "Tops deportivos",
  "Remeras de algodón",
  "Gorras personalizadas",
];

const INFO_MODALS = new Set(["somos", "indumentaria"]);

const INFO_TITLES = {
  somos: "Somos",
  indumentaria: "Indumentaria",
  cuidado: "Cuidado de tus prendas",
};

function CareGuide({ text }) {
  if (!showStructuredCare(text)) {
    return <p className="sf-care-custom">{text}</p>;
  }
  return (
    <div className="sf-care">
      <p>{CARE_INTRO}</p>
      {CARE_SECTIONS.map((section) => (
        <div key={section.title}>
          <h4>{section.title}</h4>
          <ul>
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
      <p>{CARE_CLOSE}</p>
      <p className="sf-care-sign">{CARE_SIGN}</p>
    </div>
  );
}

function IgIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm11.2 1.3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4zM12 7.2A4.8 4.8 0 1 1 12 16.8 4.8 4.8 0 0 1 12 7.2zm0 2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z" />
    </svg>
  );
}

function FbIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h2.6l.4-3H13v-2c0-.6.4-1 1-1z" />
    </svg>
  );
}

function WaIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M20.5 3.5A11 11 0 0 0 2.1 17.3L1 23l5.9-1.1A11 11 0 1 0 20.5 3.5zm-8.5 17a9.1 9.1 0 0 1-4.6-1.3l-.33-.2-3.5.66.67-3.4-.22-.35A9.1 9.1 0 1 1 12 20.5zm5.3-6.8c-.3-.15-1.76-.87-2.03-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47a8.9 8.9 0 0 1-1.65-2.05c-.17-.3 0-.46.13-.6.13-.14.3-.35.44-.53.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.5s1.08 2.9 1.23 3.1c.15.2 2.12 3.24 5.14 4.54.72.31 1.28.5 1.72.64.72.23 1.38.2 1.9.12.58-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 19c1.5-3.5 4-5 7-5s5.5 1.5 7 5" />
    </svg>
  );
}

export function BrandLogo({ logoUrl }) {
  if (logoUrl) {
    return <img className="sf-logo-img" src={logoUrl} alt="Lema Sports" />;
  }
  return (
    <span className="sf-logo-fallback" aria-hidden>
      <span className="sf-logo-lema">LEMA</span>
      <span className="sf-logo-sports">SPORTS</span>
    </span>
  );
}

function WaFab({ href }) {
  if (!href) return null;
  return (
    <a className="sf-wa-fixed" href={href} target="_blank" rel="noreferrer" aria-label="WhatsApp">
      <svg width="30" height="30" viewBox="0 0 32 32" fill="currentColor" aria-hidden>
        <path d="M16.02 3C9.4 3 4.04 8.3 4.04 14.86c0 2.1.56 4.15 1.62 5.95L4 29l8.4-1.6a12.1 12.1 0 0 0 3.62.55c6.62 0 11.98-5.3 11.98-11.86S22.64 3 16.02 3zm0 21.7c-1.2 0-2.38-.32-3.4-.92l-.24-.14-4.98.95.98-4.8-.16-.25a9.7 9.7 0 0 1-1.5-5.18c0-5.4 4.44-9.78 9.9-9.78s9.9 4.38 9.9 9.78-4.44 9.78-9.9 9.78zm5.44-7.32c-.3-.15-1.76-.86-2.03-.96-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48a9 9 0 0 1-1.66-2.06c-.17-.3-.02-.46.13-.61.13-.13.3-.35.44-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.08-.8.37-.27.3-1.06 1.03-1.06 2.5 0 1.48 1.08 2.9 1.23 3.1.15.2 2.13 3.25 5.16 4.56.72.31 1.28.5 1.72.64.72.23 1.38.2 1.9.12.58-.08 1.76-.72 2.01-1.42.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z" />
      </svg>
    </a>
  );
}

export default function ShopChrome({
  theme,
  setTheme,
  settings,
  user,
  home,
  active,
  products = [],
  onPickProduct,
  children,
}) {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [infoModal, setInfoModal] = useState(null);
  const [query, setQuery] = useState("");
  const s = settings || {};

  useEffect(() => {
    if (!infoModal) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setInfoModal(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [infoModal]);

  const hits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return (products || [])
      .filter((p) => `${p.name} ${p.description || ""}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [products, query]);

  function closeSearch() {
    setSearchOpen(false);
    setQuery("");
  }

  return (
    <div className={home ? "storefront" : "shop-page"}>
      <header className="sf-header">
        <div className="sf-utility">
          <div className="sf-utility-spacer" />
          {s.instagram && (
            <a className="sf-utility-ig" href={s.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
              <IgIcon />
            </a>
          )}
        </div>

        <div className="sf-topbar">
          <button className="sf-menu-btn" aria-label="Menú" onClick={() => setOpen((v) => !v)}>
            ☰
          </button>

          <Link className="sf-logo" to="/" aria-label="Lema Sports">
            <BrandLogo logoUrl={s.logo_url} />
          </Link>

          <nav className={`sf-nav ${open ? "open" : ""}`}>
            {home
              ? HOME_TABS.map((t) =>
                  INFO_MODALS.has(t.id) ? (
                    <button
                      key={t.id}
                      type="button"
                      className={active === t.id || infoModal === t.id ? "active" : ""}
                      onClick={() => {
                        setOpen(false);
                        setInfoModal(t.id);
                      }}
                    >
                      {t.label}
                    </button>
                  ) : (
                    <a
                      key={t.id}
                      className={active === t.id ? "active" : ""}
                      href={`#${t.id}`}
                      onClick={() => setOpen(false)}
                    >
                      {t.label}
                    </a>
                  )
                )
              : (
                <Link to="/" onClick={() => setOpen(false)}>
                  Tienda
                </Link>
              )}
            <Link className="sf-nav-mobile-only" to={user ? "/app" : "/login"} onClick={() => setOpen(false)}>
              {user ? "Panel" : "Ingresar"}
            </Link>
          </nav>

          <div className="sf-actions">
            {searchOpen && (
              <input
                className="sf-search"
                type="search"
                placeholder="Buscar artículo…"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") closeSearch();
                }}
              />
            )}
            <button
              className="sf-icon"
              type="button"
              aria-label="Buscar"
              onClick={() => setSearchOpen((v) => !v)}
            >
              <SearchIcon />
            </button>
            <Link className="sf-icon sf-panel-link" to={user ? "/app" : "/login"} aria-label={user ? "Panel" : "Ingresar"}>
              <UserIcon />
            </Link>
            {!home && (
              <button
                className="sf-icon"
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label="Cambiar tema"
              >
                {theme === "dark" ? "☀" : "☾"}
              </button>
            )}
          </div>
        </div>

        {searchOpen && query.trim() && (
          <div className="sf-search-panel" role="listbox">
            {hits.length === 0 && <p className="sf-search-empty">Sin resultados</p>}
            {hits.map((p) => (
              <button
                key={p.id}
                type="button"
                className="sf-search-hit"
                onClick={() => {
                  onPickProduct?.(p);
                  closeSearch();
                }}
              >
                <strong>{p.name}</strong>
                <span>{p.description}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      {children}

      {home && infoModal && (
        <div className="sf-somos" role="dialog" aria-modal="true" aria-labelledby="sf-info-title">
          <button className="sf-somos-backdrop" type="button" aria-label="Cerrar" onClick={() => setInfoModal(null)} />
          <article className="sf-somos-card">
            <header className="sf-somos-head">
              <h2 id="sf-info-title">{INFO_TITLES[infoModal] || "Somos"}</h2>
              <button className="sf-somos-close" type="button" onClick={() => setInfoModal(null)} aria-label="Cerrar">
                ×
              </button>
            </header>
            <div className="sf-somos-body">
              {infoModal === "cuidado" ? (
                <CareGuide text={s.footer_care} />
              ) : infoModal === "indumentaria" ? (
                <ul className="sf-info-list">
                  {INDUMENTARIA_ITEMS.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <>
                  {SOMOS_TEXT.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  <p className="sf-somos-sign">LEMA SPORTS. Vestimos tu pasión, potenciamos tu identidad.</p>
                </>
              )}
            </div>
          </article>
        </div>
      )}

      {home && <WaFab href={s.whatsapp} />}

      {home ? (
        <footer className="sf-footer" id="contacto">
          <div className="sf-footer-grid">
            <div>
              <h3>Envíos a todo el país</h3>
              <p>
                {s.footer_left ||
                  s.tagline ||
                  "Fabricamos indumentaria deportiva personalizada para clubes, escuelas y equipos. Consultá por WhatsApp y armamos tu presupuesto."}
              </p>
            </div>
            <div>
              <h3>Contacto</h3>
              <p>{s.address || "Posadas, Misiones"}</p>
              <p>{s.phone}</p>
              <p>{s.email}</p>
              <p>{s.hours}</p>
              {s.footer_right && <p>{s.footer_right}</p>}
            </div>
            <div>
              <h3>Importante</h3>
              <a
                className="sf-care-link"
                href="#cuidado"
                onClick={(e) => {
                  e.preventDefault();
                  setInfoModal("cuidado");
                }}
              >
                Cuidado de tus prendas
              </a>
              <h3 className="sf-follow">Seguinos</h3>
              <div className="sf-footer-social">
                {s.instagram && (
                  <a href={s.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
                    <IgIcon />
                  </a>
                )}
                {s.facebook && (
                  <a href={s.facebook} target="_blank" rel="noreferrer" aria-label="Facebook">
                    <FbIcon />
                  </a>
                )}
                {s.whatsapp && (
                  <a href={s.whatsapp} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                    <WaIcon />
                  </a>
                )}
              </div>
            </div>
          </div>
        </footer>
      ) : (
        <footer className="fixed-footer">
          <div>
            <strong>{s.footer_brand || s.storeName || "Lema Sport"}</strong>
            {s.footer_left ? ` · ${s.footer_left}` : s.address ? ` · ${s.address}` : ""}
          </div>
          <div>{s.footer_right || [s.phone, s.email].filter(Boolean).join(" · ")}</div>
        </footer>
      )}
    </div>
  );
}
