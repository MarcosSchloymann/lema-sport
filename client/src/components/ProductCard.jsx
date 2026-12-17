const ICONS = {
  jersey: "👕",
  shorts: "🩳",
  hoodie: "🧥",
  socks: "🧦",
  boots: "⚽",
  bag: "🎒",
  jacket: "🌬️",
  cap: "🧢",
  pads: "🛡️",
  duffel: "👜",
  print: "🖨️",
  team: "🏟️",
  ball: "🏐",
  brace: "🩹",
};

export default function ProductCard({ product, variant = "card", onOpen }) {
  const catalog = variant === "catalog";

  if (catalog) {
    return (
      <button type="button" className="sf-product sf-product-btn" onClick={() => onOpen?.(product)}>
        {product.image_url ? (
          <div className="sf-product-art">
            <img src={product.image_url} alt={product.name} />
          </div>
        ) : (
          <div className="sf-product-art placeholder" aria-hidden>
            {ICONS[product.image_hint] || "🏷️"}
          </div>
        )}
        <h3>{product.name}</h3>
      </button>
    );
  }

  return (
    <article className="card">
      {product.image_url ? (
        <div className="art photo">
          <img src={product.image_url} alt={product.name} />
        </div>
      ) : (
        <div className="art" aria-hidden>
          {ICONS[product.image_hint] || "🏷️"}
        </div>
      )}
      <div className="body">
        <h3>{product.name}</h3>
        <p>{product.description}</p>
      </div>
    </article>
  );
}
