import { useEffect, useRef, useState } from "react";
import ProductCard from "./ProductCard.jsx";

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

export default function ProductCarousel({ products, emptyText, onOpen }) {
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
    if (!el) return;
    updateEdges();
    el.addEventListener("scroll", updateEdges, { passive: true });
    const ro = new ResizeObserver(updateEdges);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateEdges);
      ro.disconnect();
    };
  }, [products.length]);

  function scrollByPage(dir) {
    const el = trackRef.current;
    if (!el) return;
    const amount = Math.max(el.clientWidth * 0.75, 220);
    const max = el.scrollWidth - el.clientWidth;
    const next = Math.max(0, Math.min(max, el.scrollLeft + dir * amount));
    el.scrollTo({ left: next, behavior: "smooth" });
    window.setTimeout(updateEdges, 320);
  }

  if (!products.length) {
    return <p className="sf-empty">{emptyText}</p>;
  }

  return (
    <div className="sf-carousel">
      <Arrow dir="prev" disabled={!canPrev} onClick={() => scrollByPage(-1)} />
      <div className="sf-carousel-track" ref={trackRef} tabIndex={0} role="list">
        {products.map((p) => (
          <div className="sf-carousel-item" key={p.id} role="listitem">
            <ProductCard product={p} variant="catalog" onOpen={onOpen} />
          </div>
        ))}
      </div>
      <Arrow dir="next" disabled={!canNext} onClick={() => scrollByPage(1)} />
    </div>
  );
}
