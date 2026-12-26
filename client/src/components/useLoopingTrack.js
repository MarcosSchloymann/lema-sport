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

      if (window.matchMedia("(max-width: 820px)").matches) {
        const items = [...el.querySelectorAll(".sf-carousel-item")];
        if (!items.length) return;
        const trackBox = el.getBoundingClientRect();
        const mid = el.scrollLeft + el.clientWidth / 2;
        let current = 0;
        let best = Infinity;
        items.forEach((item, index) => {
          const box = item.getBoundingClientRect();
          const center = box.left - trackBox.left + el.scrollLeft + box.width / 2;
          const dist = Math.abs(center - mid);
          if (dist < best) {
            best = dist;
            current = index;
          }
        });
        let target = current + dir;
        if (target >= items.length) target = 0;
        if (target < 0) target = items.length - 1;
        const box = items[target].getBoundingClientRect();
        const leftInTrack = box.left - trackBox.left + el.scrollLeft;
        const next = Math.max(0, Math.min(max, leftInTrack - (el.clientWidth - box.width) / 2));
        el.scrollTo({ left: next, behavior: "smooth" });
        return;
      }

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
