export default function ClubLogoCarousel({ logos }) {
  const items = (Array.isArray(logos) ? logos : []).filter((logo) => logo?.image_url);
  if (!items.length) return null;

  const loop = items.length === 1 ? [...items, ...items, ...items, ...items] : [...items, ...items];

  return (
    <section className="sf-partners" aria-label="Clubes">
      <div className="sf-partners-track">
        {loop.map((logo, index) => (
          <img
            key={`${logo.id}-${index}`}
            className="sf-partner-logo"
            src={logo.image_url}
            alt=""
            draggable={false}
          />
        ))}
      </div>
    </section>
  );
}
