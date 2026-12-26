export default function CategoryNav({ categories }) {
  if (!categories.length) return null;

  return (
    <nav className="sf-variety" aria-label="Categorías de indumentaria">
      <div className="sf-variety-copy">
        <p>
          Contamos <span>con</span>
          <br />
          <span>variedades de</span>
        </p>
        <span className="sf-variety-hint">
          Hacé click <b aria-hidden>»</b>
        </span>
      </div>
      <div className="sf-variety-links">
        {categories.map((c) => (
          <a key={c.id} className="sf-variety-link" href={`#${c.id}`}>
            <span>{c.label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}
