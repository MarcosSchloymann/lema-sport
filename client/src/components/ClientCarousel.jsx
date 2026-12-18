import { useEffect, useRef, useState } from "react";

function Arrow({ dir, onClick, disabled }) {
  return (
    <button
      type="button"
      className={`sf-carousel-btn sf-carousel-btn-${dir}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "prev" ? "Anterior" : "Siguiente"}
    >
      {dir === "prev" ? "‹" : "›"}
    </button>
  );
}

function ClientPhoto({ client }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [client.image_url]);

  if (!client.image_url || failed) return <div className="sf-client-photo" aria-hidden />;
  return (
    <img
      className="sf-client-photo"
      src={client.image_url}
      alt={client.name}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export default function ClientCarousel({ clients }) {
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  function updateEdges() {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < max - 4);
  }

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;
    updateEdges();
    el.addEventListener("scroll", updateEdges, { passive: true });
    const ro = new ResizeObserver(updateEdges);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateEdges);
      ro.disconnect();
    };
  }, [clients.length]);

  function scrollByPage(dir) {
    const el = trackRef.current;
    if (!el) return;
    const amount = Math.max(el.clientWidth * 0.9, 220);
    const max = el.scrollWidth - el.clientWidth;
    const next = Math.max(0, Math.min(max, el.scrollLeft + dir * amount));
    el.scrollTo({ left: next, behavior: "smooth" });
    window.setTimeout(updateEdges, 400);
  }

  return (
    <div className="sf-carousel sf-clients-carousel">
      <Arrow dir="prev" disabled={!canPrev} onClick={() => scrollByPage(-1)} />
      <div className="sf-carousel-track" ref={trackRef} tabIndex={0} role="list">
        {clients.map((c) => (
          <article className="sf-carousel-item sf-client" key={c.id || c.name} role="listitem">
            <ClientPhoto client={c} />
            <h3>{c.name}</h3>
            <p>{c.place}</p>
          </article>
        ))}
      </div>
      <Arrow dir="next" disabled={!canNext} onClick={() => scrollByPage(1)} />
    </div>
  );
}
