const DEFAULT_CATEGORIES = [
  { id: "camisetas", label: "Camisetas", limit: 0 },
  { id: "shores", label: "Shores", limit: 0 },
  { id: "pantalon", label: "Pantalón", limit: 0 },
  { id: "banderas", label: "Banderas", limit: 0 },
  { id: "algodon", label: "Algodón", limit: 0 },
  { id: "calzas", label: "Calzas", limit: 0 },
];

const PREVIOUS_DEFAULT_IDS = ["disenos", "algodon", "gorras"];

const LEGACY_MAP = {
  principal: "camisetas",
  alternativa: "algodon",
  adicional: "gorras",
  disenos: "camisetas",
};

function slugify(label) {
  return String(label || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || `cat-${Date.now()}`;
}

function parseCategories(raw) {
  let list = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      list = null;
    }
  }
  if (!Array.isArray(list) || list.length === 0) {
    return DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  }
  return list
    .map((c, i) => ({
      id: String(c.id || slugify(c.label) || `cat-${i}`),
      label: String(c.label || c.id || `Categoría ${i + 1}`),
      limit: Math.max(0, Number(c.limit) || 0),
    }))
    .filter((c) => c.id);
}

function serializeCategories(list) {
  return JSON.stringify(parseCategories(list));
}

module.exports = {
  DEFAULT_CATEGORIES,
  PREVIOUS_DEFAULT_IDS,
  LEGACY_MAP,
  slugify,
  parseCategories,
  serializeCategories,
};
