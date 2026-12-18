import { useCallback, useEffect, useRef, useState } from "react";

const EDGE = 4;

/**
 * Lógica compartida de los carruseles con flechas.
 * Al llegar a la última card, "Siguiente" vuelve a la primera;
 * desde la primera, "Anterior" salta a la última.
 */
export default function useLoopingTrack(itemCount, pageRatio = 0.75) {
  const trackRef = useRef(null);
  const [canScroll, setCanScroll] = useState(false);

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScroll(el.scrollWidth - el.clientWidth > EDGE);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [itemCount, update]);

  const scrollByPage = useCallback(
    (dir) => {
      const el = trackRef.current;
      if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= EDGE) return;
      let next;
      if (dir > 0 && el.scrollLeft >= max - EDGE) next = 0;
      else if (dir < 0 && el.scrollLeft <= EDGE) next = max;
      else {
        const amount = Math.max(el.clientWidth * pageRatio, 220);
        next = Math.max(0, Math.min(max, el.scrollLeft + dir * amount));
      }
      el.scrollTo({ left: next, behavior: "smooth" });
    },
    [pageRatio]
  );

  return { trackRef, canScroll, scrollByPage };
}
