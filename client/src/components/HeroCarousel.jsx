import { useEffect, useMemo, useState } from "react";

const SLIDE_MS = 700;

function buildSlides(settings) {
  const fromList = (Array.isArray(settings?.hero_slides) ? settings.hero_slides : [])
    .map((slide) => ({
      desktop: slide.desktop || slide.mobile || "",
      mobile: slide.mobile || slide.desktop || "",
    }))
    .filter((slide) => slide.desktop || slide.mobile);
  if (fromList.length) return fromList;
  if (settings?.hero_url) return [{ desktop: settings.hero_url, mobile: settings.hero_url }];
  return [];
}

export default function HeroCarousel({ settings }) {
  const slides = useMemo(() => buildSlides(settings), [settings]);
  const [index, setIndex] = useState(0);
  const [outgoing, setOutgoing] = useState(null);
  const [entered, setEntered] = useState(true);
  const [ratio, setRatio] = useState("");
  const intervalSeconds = Math.min(120, Math.max(3, Number(settings?.hero_interval_seconds) || 10));
  const key = slides.map((slide) => `${slide.desktop}:${slide.mobile}`).join("|");

  useEffect(() => {
    setIndex(0);
    setOutgoing(null);
    setEntered(true);
    setRatio("");
  }, [key]);

  useEffect(() => {
    function measure() {
      const img = document.querySelectorAll(".sf-hero-slide img")[index];
      if (img?.complete && img.naturalWidth && img.naturalHeight) {
        setRatio(`${img.naturalWidth} / ${img.naturalHeight}`);
      }
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [index, key]);

  function rememberRatio(img) {
    if (img?.naturalWidth && img.naturalHeight) {
      setRatio(`${img.naturalWidth} / ${img.naturalHeight}`);
    }
  }

  useEffect(() => {
    if (slides.length < 2) return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return undefined;
    const timer = window.setInterval(() => {
      setIndex((current) => {
        setOutgoing(current);
        setEntered(false);
        return (current + 1) % slides.length;
      });
    }, intervalSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [slides.length, intervalSeconds, key]);

  useEffect(() => {
    if (outgoing === null) return undefined;
    const enterFrame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setEntered(true));
    });
    const clearOutgoing = window.setTimeout(() => setOutgoing(null), SLIDE_MS);
    return () => {
      window.cancelAnimationFrame(enterFrame);
      window.clearTimeout(clearOutgoing);
    };
  }, [index, outgoing]);

  function slideTransform(slideIndex) {
    if (slideIndex === index) {
      if (outgoing !== null && !entered) return "translate3d(100%, 0, 0)";
      return "translate3d(0, 0, 0)";
    }
    if (slideIndex === outgoing) return "translate3d(-100%, 0, 0)";
    return "translate3d(100%, 0, 0)";
  }

  function slideZ(slideIndex) {
    if (slideIndex === index) return 2;
    if (slideIndex === outgoing) return 1;
    return 0;
  }

  return (
    <div
      className={`sf-hero-media${slides.length ? " has-photo" : ""}`}
      style={ratio ? { aspectRatio: ratio } : undefined}
      aria-hidden
      aria-roledescription={slides.length > 1 ? "carrusel" : undefined}
    >
      {slides.map((slide, slideIndex) => {
        const active = slideIndex === index;
        const leaving = slideIndex === outgoing;
        return (
          <picture
            key={`${slide.desktop}-${slide.mobile}-${slideIndex}`}
            className="sf-hero-slide"
            style={{
              transform: slideTransform(slideIndex),
              transition: active || leaving ? `transform ${SLIDE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)` : "none",
              zIndex: slideZ(slideIndex),
            }}
          >
            {slide.mobile !== slide.desktop && <source media="(min-width: 821px)" srcSet={slide.desktop} />}
            <img
              src={slide.mobile || slide.desktop}
              alt=""
              draggable={false}
              onLoad={(e) => {
                if (slideIndex === index) rememberRatio(e.currentTarget);
              }}
            />
          </picture>
        );
      })}
    </div>
  );
}
