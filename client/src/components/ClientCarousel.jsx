import { useEffect, useState } from "react";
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
  const { trackRef, canScroll, scrollByPage } = useLoopingTrack(clients.length, 0.9);

  return (
    <div className="sf-carousel sf-clients-carousel">
      <Arrow dir="prev" disabled={!canScroll} onClick={() => scrollByPage(-1)} />
      <div className="sf-carousel-track" ref={trackRef} tabIndex={0} role="list">
        {clients.map((c) => (
          <article className="sf-carousel-item sf-client" key={c.id || c.name} role="listitem">
            <ClientPhoto client={c} />
            <h3>{c.name}</h3>
            <p>{c.place}</p>
          </article>
        ))}
      </div>
      <Arrow dir="next" disabled={!canScroll} onClick={() => scrollByPage(1)} />
    </div>
  );
}
