const { newPublicToken } = require("./mp");
const { prisma } = require("./db");
const { DEFAULT_CATEGORIES, PREVIOUS_DEFAULT_IDS, LEGACY_MAP, parseCategories, serializeCategories } = require("./categories");
const { publicFileUrl, storedFilename } = require("./media");
const {
  clampHeroInterval,
  parseHeroSlides,
  serializeHeroSlides,
  publicHeroSlides,
  firstHeroUrl,
} = require("./hero");

const defaultSettings = {
  storeName: "Lema Sport",
  tagline: "Indumentaria y personalización deportiva",
  phone: "+54 9 11 5555-0101",
  email: "contacto@lemasport.com",
  address: "Av. del Deporte 1230, Buenos Aires",
  hours: "Lun a Sáb 9:00 – 19:00",
  instagram: "https://instagram.com/lemasport",
  facebook: "https://facebook.com/lemasport",
  whatsapp: "https://wa.me/5491155550101",
  tiktok: "https://www.tiktok.com/@lemasport",
  footer_brand: "Lema Sport",
  footer_left: "Av. del Deporte 1230, Buenos Aires",
  footer_right: "+54 9 11 5555-0101 · contacto@lemasport.com",
  logo_url: "",
  hero_url: "",
  hero_slides: "[]",
  hero_interval_seconds: "10",
  fabric_url: "",
  hero_kicker: "Envíos gratis a todo el país",
  hero_line1: "Entrená",
  hero_line2: "Ganá",
  hero_line3: "Superá tus límites",
  planilla_url: "",
  talles_url: "",
  footer_care: [
    "En LEMA SPORTS queremos que disfrutes de tu indumentaria por mucho más tiempo. Para conservar la calidad de los tejidos, la intensidad de los colores y el buen estado de los estampados, escudos y apliques termotransferibles, te recomendamos seguir estos consejos.",
    "Lavado",
    "Lavá las prendas a mano o en lavarropas con un programa delicado, utilizando agua fría o a una temperatura máxima de 30 °C.",
    "Colocá las prendas del revés antes de lavarlas para proteger los estampados y apliques.",
    "Utilizá jabón neutro o detergente suave. Evitá el uso de lavandina, blanqueadores y productos abrasivos.",
    "No retuerzas ni estrujes las prendas para eliminar el exceso de agua.",
    "Evitá dejarlas en remojo durante períodos prolongados.",
    "Secado",
    "Dejá secar las prendas de manera natural, preferentemente del revés, a la sombra y en un ambiente ventilado.",
    "Evitá la exposición prolongada al sol para preservar la intensidad de los colores.",
    "No utilices secadora, ya que las altas temperaturas pueden deteriorar los tejidos, escudos y estampados.",
    "Planchado",
    "Recomendamos evitar el planchado de las prendas deportivas de poliéster.",
    "Si fuera necesario, realizalo del revés y a temperatura mínima.",
    "Nunca apliques calor directamente sobre escudos, vinilos, estampas o apliques termotransferibles.",
    "Cuidados adicionales",
    "Evitá el contacto con superficies rugosas, abrojos, cierres metálicos y elementos que puedan dañar o enganchar la tela.",
    "No guardes las prendas húmedas ni transpiradas.",
    "Respetá las indicaciones de cuidado específicas de cada producto.",
    "Un buen cuidado prolonga la vida útil de tu indumentaria y conserva su calidad, comodidad y apariencia original.",
    "LEMA SPORTS | Calidad que te acompaña en cada desafío.",
  ].join("\n"),
  clients: "",
  club_logos: "[]",
  categories: serializeCategories(DEFAULT_CATEGORIES),
};

const DEFAULT_CLIENTS = [
  { id: "c1", name: "Brujas Voley", place: "Posadas, Misiones", image_url: "" },
  { id: "c2", name: "Club de Amigos", place: "Posadas, Misiones", image_url: "" },
  { id: "c3", name: "Club Atlético", place: "Posadas, Misiones", image_url: "" },
  { id: "c4", name: "Real Zafra", place: "Sáenz Peña, Chaco", image_url: "" },
];

function parseClients(raw) {
  let list = raw;
  if (typeof raw === "string") {
    try {
      list = raw ? JSON.parse(raw) : DEFAULT_CLIENTS;
    } catch {
      list = DEFAULT_CLIENTS;
    }
  }
  if (!Array.isArray(list) || list.length === 0) return DEFAULT_CLIENTS.map((c) => ({ ...c }));
  return list.map((c, i) => ({
    id: String(c.id || `c${i + 1}`),
    name: String(c.name || "Cliente"),
    place: String(c.place || ""),
    image_url: String(c.image_url || ""),
  }));
}

function parseClubLogos(raw) {
  let list = raw;
  if (typeof raw === "string") {
    try {
      list = raw ? JSON.parse(raw) : [];
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((item, i) => ({
      id: String(item?.id || `logo-${i + 1}`),
      image_url: storedFilename(item?.image_url || item || ""),
    }))
    .filter((item) => item.image_url)
    .slice(0, 40);
}

function serializeClubLogos(list) {
  return JSON.stringify(parseClubLogos(list));
}

function serializeClients(list) {
  return JSON.stringify(
    parseClients(list).map((c) => ({
      ...c,
      image_url: storedFilename(c.image_url),
    }))
  );
}

function parseJson(value, fallback = []) {
  if (value == null || value === "") return fallback;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function mapUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    password_hash: u.passwordHash,
    role: u.role,
  };
}

function mapProduct(p) {
  if (!p) return null;
  return {
    id: p.id,
    name: p.name,
    description: p.description || "",
    price: Number(p.price) || 0,
    category: p.category || "principal",
    image_hint: p.imageHint || "",
    image_url: publicFileUrl(p.imageUrl || ""),
    stock: Number(p.stock) || 0,
    sort_order: Number(p.sortOrder) || 0,
    active: Number(p.active) ? 1 : 0,
  };
}

function mapSupply(s) {
  if (!s) return null;
  const stock_qty = Number(s.stockQty) || 0;
  const used_qty = Number(s.usedQty) || 0;
  return {
    id: s.id,
    name: s.name,
    unit: s.unit,
    stock_qty,
    used_qty,
    remaining: Math.max(0, stock_qty - used_qty),
  };
}

function adeudado(sale) {
  const total = Number(sale.total) || 0;
  const adelantado = Number(sale.adelantado) || 0;
  const cancelado = Number(sale.cancelado) || 0;
  return Math.max(0, total - adelantado - cancelado);
}

function mapSale(s) {
  if (!s) return null;
  const row = {
    id: s.id,
    client_name: s.clientName,
    sale_date: s.saleDate,
    total: Number(s.total) || 0,
    adelantado: Number(s.adelantado) || 0,
    cancelado: Number(s.cancelado) || 0,
    notes: s.notes || "",
    items_json: parseJson(s.itemsJson, []),
  };
  return { ...row, adeudado: adeudado(row) };
}

function mapOrder(o) {
  if (!o) return null;
  return {
    id: o.id,
    client_name: o.clientName,
    order_date: o.orderDate,
    status: o.status || "abierto",
    total: Number(o.total) || 0,
    notes: o.notes || "",
    items_json: parseJson(o.itemsJson, []),
  };
}

function mapQuote(q) {
  if (!q) return null;
  return {
    id: q.id,
    client_name: q.clientName,
    client_email: q.clientEmail || "",
    client_phone: q.clientPhone || "",
    quote_date: q.quoteDate,
    total: Number(q.total) || 0,
    notes: q.notes || "",
    items_json: parseJson(q.itemsJson, []),
    order_id: q.orderId ?? null,
    public_token: q.publicToken || null,
    source: q.source || "panel",
    payment_status: q.paymentStatus || "unpaid",
    mp_preference_id: q.mpPreferenceId || "",
    mp_payment_id: q.mpPaymentId || "",
    mp_init_point: q.mpInitPoint || "",
  };
}

class PrismaStore {
  constructor() {
    this.kind = "postgresql";
  }

  async init() {
    await this.ensureCategories();
    await this.migrateLegacyProductCategories();
    return this;
  }

  async ensureCategories() {
    const row = await prisma.setting.findUnique({ where: { k: "categories" } });
    if (!row || !row.v) {
      await prisma.setting.upsert({
        where: { k: "categories" },
        create: { k: "categories", v: serializeCategories(DEFAULT_CATEGORIES) },
        update: { v: serializeCategories(DEFAULT_CATEGORIES) },
      });
      return;
    }
    const current = parseCategories(row.v);
    const ids = current.map((c) => c.id).sort().join(",");
    const previous = [...PREVIOUS_DEFAULT_IDS].sort().join(",");
    if (ids === previous) {
      await prisma.setting.update({
        where: { k: "categories" },
        data: { v: serializeCategories(DEFAULT_CATEGORIES) },
      });
    }
  }

  async migrateLegacyProductCategories() {
    for (const [from, to] of Object.entries(LEGACY_MAP)) {
      await prisma.product.updateMany({
        where: { category: from },
        data: { category: to },
      });
    }
  }

  async getUserByEmail(email) {
    const u = await prisma.user.findUnique({ where: { email: String(email || "").toLowerCase() } });
    return mapUser(u);
  }

  async getUserById(id) {
    const u = await prisma.user.findUnique({ where: { id: Number(id) } });
    return mapUser(u);
  }

  async getProduct(id) {
    const row = await prisma.product.findUnique({ where: { id: Number(id) } });
    return mapProduct(row);
  }

  async listProducts() {
    const rows = await prisma.product.findMany({
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    });
    return rows.map(mapProduct);
  }

  async upsertProduct(p) {
    const data = {
      name: p.name,
      description: p.description || "",
      price: Number(p.price) || 0,
      category: p.category || "principal",
      imageHint: p.image_hint || "",
      stock: Number(p.stock) || 0,
      sortOrder: Number(p.sort_order) || 0,
      active: p.active === 0 || p.active === "0" || p.active === false ? 0 : 1,
    };
    if (p.image_url !== undefined) data.imageUrl = storedFilename(p.image_url) || "";

    if (p.id) {
      const row = await prisma.product.update({
        where: { id: Number(p.id) },
        data,
      });
      return mapProduct(row);
    }
    const row = await prisma.product.create({ data });
    return mapProduct(row);
  }

  async deleteProduct(id) {
    await prisma.product.delete({ where: { id: Number(id) } });
  }

  async listSupplies() {
    const rows = await prisma.supply.findMany({ orderBy: { id: "asc" } });
    return rows.map(mapSupply);
  }

  async upsertSupply(s) {
    const data = {
      name: s.name,
      unit: s.unit,
      stockQty: Number(s.stock_qty ?? s.stockQty) || 0,
      usedQty: Number(s.used_qty ?? s.usedQty) || 0,
    };
    if (s.id) {
      const row = await prisma.supply.update({ where: { id: Number(s.id) }, data });
      return mapSupply(row);
    }
    const row = await prisma.supply.create({ data });
    return mapSupply(row);
  }

  async useSupply(id, qty) {
    const current = await prisma.supply.findUnique({ where: { id: Number(id) } });
    if (!current) throw new Error("Insumo no encontrado");
    const row = await prisma.supply.update({
      where: { id: Number(id) },
      data: { usedQty: Number(current.usedQty) + Number(qty) },
    });
    return mapSupply(row);
  }

  async listSales() {
    const rows = await prisma.sale.findMany({ orderBy: { saleDate: "desc" } });
    return rows.map(mapSale);
  }

  async upsertSale(s) {
    const data = {
      clientName: s.client_name,
      saleDate: s.sale_date,
      total: Number(s.total) || 0,
      adelantado: Number(s.adelantado) || 0,
      cancelado: Number(s.cancelado) || 0,
      notes: s.notes || "",
      itemsJson: JSON.stringify(s.items_json || []),
    };
    if (s.id) {
      const row = await prisma.sale.update({ where: { id: Number(s.id) }, data });
      return mapSale(row);
    }
    const row = await prisma.sale.create({ data });
    return mapSale(row);
  }

  async deleteSale(id) {
    await prisma.sale.delete({ where: { id: Number(id) } });
  }

  async listOrders() {
    const rows = await prisma.order.findMany({ orderBy: { id: "desc" } });
    return rows.map(mapOrder);
  }

  async upsertOrder(o) {
    const data = {
      clientName: o.client_name,
      orderDate: o.order_date,
      status: o.status || "abierto",
      total: Number(o.total) || 0,
      notes: o.notes || "",
      itemsJson: JSON.stringify(o.items_json || []),
    };
    if (o.id) {
      const row = await prisma.order.update({ where: { id: Number(o.id) }, data });
      return mapOrder(row);
    }
    const row = await prisma.order.create({ data });
    return mapOrder(row);
  }

  async listQuotes() {
    const rows = await prisma.quote.findMany({ orderBy: { id: "desc" } });
    return rows.map(mapQuote);
  }

  async createQuote(q) {
    const row = await prisma.quote.create({
      data: {
        clientName: q.client_name,
        clientEmail: q.client_email || "",
        clientPhone: q.client_phone || "",
        quoteDate: q.quote_date,
        total: Number(q.total) || 0,
        notes: q.notes || "",
        itemsJson: JSON.stringify(q.items_json || []),
        orderId: q.order_id ?? null,
        publicToken: q.public_token || newPublicToken(),
        source: q.source || "panel",
        paymentStatus: q.payment_status || "unpaid",
        mpPreferenceId: q.mp_preference_id || "",
        mpPaymentId: q.mp_payment_id || "",
        mpInitPoint: q.mp_init_point || "",
      },
    });
    return mapQuote(row);
  }

  async getQuote(id) {
    const row = await prisma.quote.findUnique({ where: { id: Number(id) } });
    return mapQuote(row);
  }

  async getQuoteByToken(token) {
    if (!token) return null;
    const row = await prisma.quote.findUnique({ where: { publicToken: String(token) } });
    return mapQuote(row);
  }

  async updateQuote(id, patch) {
    const data = {};
    if (patch.client_name !== undefined) data.clientName = patch.client_name;
    if (patch.client_email !== undefined) data.clientEmail = patch.client_email || "";
    if (patch.client_phone !== undefined) data.clientPhone = patch.client_phone || "";
    if (patch.quote_date !== undefined) data.quoteDate = patch.quote_date;
    if (patch.total !== undefined) data.total = Number(patch.total) || 0;
    if (patch.notes !== undefined) data.notes = patch.notes || "";
    if (patch.items_json !== undefined) data.itemsJson = JSON.stringify(patch.items_json || []);
    if (patch.order_id !== undefined) data.orderId = patch.order_id;
    if (patch.public_token !== undefined) data.publicToken = patch.public_token;
    if (patch.source !== undefined) data.source = patch.source;
    if (patch.payment_status !== undefined) data.paymentStatus = patch.payment_status;
    if (patch.mp_preference_id !== undefined) data.mpPreferenceId = patch.mp_preference_id || "";
    if (patch.mp_payment_id !== undefined) data.mpPaymentId = patch.mp_payment_id || "";
    if (patch.mp_init_point !== undefined) data.mpInitPoint = patch.mp_init_point || "";

    const row = await prisma.quote.update({ where: { id: Number(id) }, data });
    return mapQuote(row);
  }

  async getSettings() {
    const rows = await prisma.setting.findMany();
    const out = { ...defaultSettings };
    for (const r of rows) out[r.k] = r.v;
    out.categories = parseCategories(out.categories);
    out.clients = parseClients(out.clients).map((c) => ({
      ...c,
      image_url: publicFileUrl(c.image_url),
    }));
    out.club_logos = parseClubLogos(out.club_logos).map((logo) => ({
      ...logo,
      image_url: publicFileUrl(logo.image_url),
    }));
    out.logo_url = publicFileUrl(out.logo_url);
    const heroSlides = parseHeroSlides(out.hero_slides, out.hero_url);
    out.hero_slides = publicHeroSlides(heroSlides);
    out.hero_interval_seconds = clampHeroInterval(out.hero_interval_seconds);
    out.hero_url = publicFileUrl(firstHeroUrl(heroSlides) || out.hero_url);
    out.fabric_url = publicFileUrl(out.fabric_url);
    out.planilla_url = publicFileUrl(out.planilla_url);
    out.talles_url = publicFileUrl(out.talles_url);
    return out;
  }

  async updateSettings(partial) {
    const data = { ...(partial || {}) };
    if (data.categories !== undefined) {
      data.categories = serializeCategories(data.categories);
    }
    if (data.clients !== undefined) {
      data.clients = serializeClients(data.clients);
    }
    if (data.club_logos !== undefined) {
      data.club_logos = serializeClubLogos(data.club_logos);
    }
    for (const key of ["logo_url", "hero_url", "fabric_url", "planilla_url", "talles_url"]) {
      if (data[key] !== undefined) data[key] = storedFilename(data[key]);
    }
    if (data.hero_slides !== undefined) {
      data.hero_slides = serializeHeroSlides(data.hero_slides);
      data.hero_url = firstHeroUrl(data.hero_slides);
    }
    if (data.hero_interval_seconds !== undefined) {
      data.hero_interval_seconds = String(clampHeroInterval(data.hero_interval_seconds));
    }
    for (const [k, v] of Object.entries(data)) {
      if (k === "mp_connected") continue;
      await prisma.setting.upsert({
        where: { k },
        create: { k, v: String(v ?? "") },
        update: { v: String(v ?? "") },
      });
    }
    return this.getSettings();
  }

  async stats() {
    const [sales, orders, quotes, products, supplies] = await Promise.all([
      this.listSales(),
      this.listOrders(),
      this.listQuotes(),
      this.listProducts(),
      this.listSupplies(),
    ]);
    return {
      billed: sales.reduce((a, s) => a + Number(s.total), 0),
      collected: sales.reduce((a, s) => a + Number(s.adelantado) + Number(s.cancelado), 0),
      debt: sales.reduce((a, s) => a + Number(s.adeudado), 0),
      salesCount: sales.length,
      openOrders: orders.filter((o) => o.status !== "cerrado").length,
      quotes: quotes.length,
      lowStock: products.filter((p) => p.category !== "adicional" && Number(p.stock) < 10).length,
      lowSupplies: supplies.filter((s) => Number(s.remaining) < 5).length,
    };
  }
}

async function createStore() {
  const store = new PrismaStore();
  await store.init();
  console.log("Base de datos: PostgreSQL (Prisma)");
  return store;
}

module.exports = { createStore, defaultSettings, adeudado, parseClients, serializeClients };
