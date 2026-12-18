import ProductCard from "./ProductCard.jsx";
import useLoopingTrack from "./useLoopingTrack.js";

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
  const { trackRef, canScroll, scrollByPage } = useLoopingTrack(products.length, 0.75);

  if (!products.length) {
    return <p className="sf-empty">{emptyText}</p>;
  }

  return (
    <div className="sf-carousel">
      <Arrow dir="prev" disabled={!canScroll} onClick={() => scrollByPage(-1)} />
      <div className="sf-carousel-track" ref={trackRef} tabIndex={0} role="list">
        {products.map((p) => (
          <div className="sf-carousel-item" key={p.id} role="listitem">
            <ProductCard product={p} variant="catalog" onOpen={onOpen} />
          </div>
        ))}
      </div>
      <Arrow dir="next" disabled={!canScroll} onClick={() => scrollByPage(1)} />
    </div>
  );
}
