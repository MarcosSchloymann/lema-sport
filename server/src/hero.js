const { publicFileUrl, storedFilename } = require("./media");

const MAX_HERO_SLIDES = 12;

function clampHeroInterval(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 10;
  return Math.min(120, Math.max(3, Math.round(n)));
}

function cleanSlide(item) {
  const row = item && typeof item === "object" ? item : {};
  return {
    desktop: storedFilename(row.desktop || row.desktop_url || ""),
    mobile: storedFilename(row.mobile || row.mobile_url || ""),
  };
}

function parseHeroSlides(raw, legacyHeroUrl = "") {
  let list = raw;
  if (typeof raw === "string") {
    try {
      list = raw ? JSON.parse(raw) : [];
    } catch {
      list = [];
    }
  }
  const slides = Array.isArray(list) ? list.map(cleanSlide).slice(0, MAX_HERO_SLIDES) : [];
  if (slides.length) return slides;
  const legacy = storedFilename(legacyHeroUrl);
  if (legacy) return [{ desktop: legacy, mobile: "" }];
  return [];
}

function serializeHeroSlides(list) {
  return JSON.stringify(parseHeroSlides(list).slice(0, MAX_HERO_SLIDES));
}

function publicHeroSlides(list) {
  return parseHeroSlides(list).map((slide) => ({
    desktop: publicFileUrl(slide.desktop),
    mobile: publicFileUrl(slide.mobile),
  }));
}

function firstHeroUrl(slides) {
  const first = parseHeroSlides(slides)[0];
  return first?.desktop || first?.mobile || "";
}

module.exports = {
  MAX_HERO_SLIDES,
  clampHeroInterval,
  parseHeroSlides,
  serializeHeroSlides,
  publicHeroSlides,
  firstHeroUrl,
};
