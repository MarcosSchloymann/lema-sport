require("dotenv").config();
const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const XLSX = require("xlsx");
const mammoth = require("mammoth");
const { createStore } = require("./store");
const { buildQuotePdf } = require("./pdf");
const mp = require("./mp");
const { uploadsDir, MAX_IMAGE_BYTES } = require("./constants");
const { isCloudinaryEnabled, storedFilename } = require("./media");
const { detectImage, saveOptimizedImage, saveDownloadFile, removeUpload } = require("./images");
const { MAX_HERO_SLIDES, parseHeroSlides } = require("./hero");
const { catchAsyncRoutes, errorHandler } = require("./async-routes");

const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || "lema-sport-dev-secret";
const UPLOADS_DIR = uploadsDir;
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024 } });
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (String(file.mimetype || "").startsWith("image/")) cb(null, true);
    else cb(new Error("Solo se aceptan imágenes"));
  },
});

async function productFromRequest(req) {
  const b = req.body || {};
  const p = {
    name: b.name,
    description: b.description || "",
    price: Number(b.price) || 0,
    category: b.category || "disenos",
    stock: Number(b.stock) || 0,
    sort_order: Number(b.sort_order) || 0,
    active: b.active === "0" || b.active === 0 || b.active === false ? 0 : 1,
    image_hint: b.image_hint || "",
  };
  if (req.file) p.image_url = await saveOptimizedImage(req.file.buffer, "product");
  return p;
}

function acceptImage(req, res, next) {
  imageUpload.single("image")(req, res, (err) => {
    if (err) {
      const message = err.code === "LIMIT_FILE_SIZE" ? "La imagen supera los 5 MB" : err.message;
      return res.status(400).json({ error: message });
    }
    next();
  });
}

const fileUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
});

function acceptFile(req, res, next) {
  fileUpload.single("file")(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
}

function sendUploadError(res, err) {
  const status = err.status && err.status < 500 ? err.status : 400;
  res.status(status).json({ error: err.message || "No se pudo guardar el archivo" });
}

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "No autorizado" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Sesión vencida" });
  }
}

function publicUser(u) {
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}

function limitShopProducts(products, settings) {
  const { parseCategories } = require("./categories");
  const cats = parseCategories(settings.categories);
  const grouped = {};
  for (const c of cats) grouped[c.id] = [];
  for (const p of products) {
    const key = grouped[p.category] ? p.category : cats[0]?.id;
    if (!key) continue;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(p);
  }
  const out = [];
  for (const c of cats) {
    const list = grouped[c.id] || [];
    const n = Number(c.limit) || 0;
    out.push(...(n > 0 ? list.slice(0, n) : list));
  }
  return out;
}

function publicSettings(settings) {
  const { mp_access_token, mp_refresh_token, mp_public_key, ...rest } = settings || {};
  return { ...rest, mp_connected: mp.mpConfigured(settings) };
}

function mpStatus(settings) {
  return {
    connected: mp.mpConfigured(settings),
    nickname: settings.mp_nickname || "",
    user_id: settings.mp_user_id || "",
    oauth_available: Boolean(process.env.MP_CLIENT_ID && process.env.MP_CLIENT_SECRET),
    has_env_token: Boolean(process.env.MP_ACCESS_TOKEN),
  };
}

function publicQuoteView(q) {
  if (!q) return null;
  return {
    id: q.id,
    client_name: q.client_name,
    client_email: q.client_email || "",
    quote_date: q.quote_date,
    total: q.total,
    notes: q.notes || "",
    items_json: q.items_json || [],
    payment_status: q.payment_status || "unpaid",
    public_token: q.public_token,
    checkout_url: q.payment_status === "approved" ? null : q.mp_init_point || null,
  };
}

async function applyMpPayment(store, quote, payment) {
  const ext = String(payment.external_reference || "");
  if (ext && ext !== `quote:${quote.id}`) {
    throw new Error("El pago no corresponde a este presupuesto");
  }
  return store.updateQuote(quote.id, {
    payment_status: mp.paymentStatusFromMp(payment.status),
    mp_payment_id: String(payment.id),
  });
}

async function main() {
  if (process.env.NODE_ENV === "production" && (!JWT_SECRET || JWT_SECRET === "lema-sport-dev-secret")) {
    console.error("JWT_SECRET debe ser una clave propia en producción.");
    process.exit(1);
  }

  const store = await createStore();
  const app = catchAsyncRoutes(express());
  if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
  app.use(cors());
  app.use(express.json({ limit: "8mb" }));
  app.use(
    "/uploads",
    express.static(UPLOADS_DIR, {
      maxAge: "7d",
      fallthrough: false,
      setHeaders(res) {
        res.setHeader("Cache-Control", "public, max-age=604800");
        res.setHeader("X-Content-Type-Options", "nosniff");
      },
    })
  );

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      db: store.kind,
      media: isCloudinaryEnabled() ? "cloudinary" : "disk",
    });
  });

  app.get("/api/public/health", (_req, res) => {
    res.json({ ok: true, service: "lema-sport" });
  });

  async function handleMpWebhook(req, res) {
    try {
      const type = req.query.type || req.query.topic || req.body?.type;
      const paymentId = req.query["data.id"] || req.query.id || req.body?.data?.id;
      if (String(type).includes("payment") && paymentId && String(paymentId) !== "123456") {
        const settings = await store.getSettings();
        if (mp.mpConfigured(settings)) {
          const payment = await mp.getPayment(settings, paymentId);
          const ext = String(payment.external_reference || "");
          const quoteId = ext.startsWith("quote:") ? Number(ext.slice(6)) : 0;
          const quote = quoteId ? await store.getQuote(quoteId) : null;
          if (quote) await applyMpPayment(store, quote, payment);
        }
      }
      res.json({ ok: true });
    } catch (e) {
      res.status(200).json({ ok: false, error: e.message });
    }
  }

  app.get("/api/public/products", async (_req, res) => {
    const settings = await store.getSettings();
    const products = (await store.listProducts()).filter((p) => Number(p.active) !== 0);
    res.json(limitShopProducts(products, settings));
  });

  app.get("/api/public/settings", async (_req, res) => {
    res.json(publicSettings(await store.getSettings()));
  });

  app.post("/api/public/checkout", async (req, res) => {
    try {
      const body = req.body || {};
      const name = String(body.client_name || "").trim();
      const email = String(body.email || "").trim();
      const phone = String(body.phone || "").trim();
      if (!name) return res.status(400).json({ error: "Ingresá tu nombre" });
      const rawItems = Array.isArray(body.items) ? body.items : [];
      if (!rawItems.length) return res.status(400).json({ error: "El carrito está vacío" });

      const catalog = await store.listProducts();
      const byId = new Map(catalog.map((p) => [Number(p.id), p]));
      const items = [];
      for (const line of rawItems) {
        const p = byId.get(Number(line.productId || line.id));
        if (!p || Number(p.active) === 0) {
          return res.status(400).json({ error: "Hay un artículo que ya no está disponible" });
        }
        const qty = Math.max(1, Math.min(99, Number(line.qty) || 1));
        const price = Number(p.price) || 0;
        if (price <= 0) {
          return res.status(400).json({ error: `${p.name} se cotiza aparte y no se puede pagar online` });
        }
        items.push({ productId: p.id, name: p.name, qty, price });
      }
      const total = items.reduce((a, it) => a + it.qty * it.price, 0);
      const settings = await store.getSettings();
      let quote = await store.createQuote({
        client_name: name,
        client_email: email,
        client_phone: phone,
        quote_date: new Date().toISOString().slice(0, 10),
        notes: body.notes || "Pedido desde la tienda",
        items_json: items,
        total,
        source: "tienda",
        payment_status: "unpaid",
      });

      let checkout_url = null;
      let mp_error = null;
      if (mp.mpConfigured(settings)) {
        try {
          const pref = await mp.createPreference(settings, {
            quote,
            items,
            payer: { name, email, phone },
            req,
          });
          quote = await store.updateQuote(quote.id, {
            mp_preference_id: pref.id,
            mp_init_point: pref.init_point || pref.sandbox_init_point,
            payment_status: "pending",
          });
          checkout_url = quote.mp_init_point;
        } catch (e) {
          mp_error = e.message;
        }
      }
      res.json({
        quote: publicQuoteView(quote),
        checkout_url,
        mp_error,
        mp_connected: mp.mpConfigured(settings),
      });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/public/quotes/:token", async (req, res) => {
    const quote = await store.getQuoteByToken(req.params.token);
    if (!quote) return res.status(404).json({ error: "Presupuesto no encontrado" });
    res.json(publicQuoteView(quote));
  });

  app.get("/api/public/quotes/:token/pdf", async (req, res) => {
    const quote = await store.getQuoteByToken(req.params.token);
    if (!quote) return res.status(404).json({ error: "Presupuesto no encontrado" });
    const settings = publicSettings(await store.getSettings());
    buildQuotePdf(res, quote, settings);
  });

  app.post("/api/public/quotes/:token/pay", async (req, res) => {
    try {
      const quote = await store.getQuoteByToken(req.params.token);
      if (!quote) return res.status(404).json({ error: "Presupuesto no encontrado" });
      if (quote.payment_status === "approved") {
        return res.json({ quote: publicQuoteView(quote), checkout_url: null });
      }
      const settings = await store.getSettings();
      if (!mp.mpConfigured(settings)) {
        return res.status(400).json({ error: "Mercado Pago todavía no está vinculado" });
      }
      const pref = await mp.createPreference(settings, {
        quote,
        items: quote.items_json || [],
        payer: { name: quote.client_name, email: quote.client_email, phone: quote.client_phone },
        req,
      });
      const updated = await store.updateQuote(quote.id, {
        mp_preference_id: pref.id,
        mp_init_point: pref.init_point || pref.sandbox_init_point,
        payment_status: "pending",
      });
      res.json({ quote: publicQuoteView(updated), checkout_url: updated.mp_init_point });
    } catch (e) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/public/quotes/:token/sync", async (req, res) => {
    try {
      const quote = await store.getQuoteByToken(req.params.token);
      if (!quote) return res.status(404).json({ error: "Presupuesto no encontrado" });
      const paymentId = req.body?.payment_id || req.query.payment_id;
      if (!paymentId) return res.json(publicQuoteView(quote));
      const settings = await store.getSettings();
      const payment = await mp.getPayment(settings, paymentId);
      const updated = await applyMpPayment(store, quote, payment);
      res.json(publicQuoteView(updated));
    } catch (e) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/public/mp/webhook", handleMpWebhook);
  app.get("/api/public/mp/webhook", handleMpWebhook);

  app.get("/api/mp/status", auth, async (_req, res) => {
    res.json(mpStatus(await store.getSettings()));
  });

  app.post("/api/mp/connect", auth, async (req, res) => {
    const token = String(req.body?.access_token || "").trim();
    if (!token) return res.status(400).json({ error: "Pegá el Access Token de Mercado Pago" });
    try {
      const user = await mp.fetchUser(token);
      await store.updateSettings({
        mp_access_token: token,
        mp_public_key: String(req.body?.public_key || "").trim(),
        mp_user_id: user ? String(user.id) : "",
        mp_nickname: user ? user.nickname || user.email || String(user.id) : "Cuenta vinculada",
      });
      res.json(mpStatus(await store.getSettings()));
    } catch (e) {
      res.status(400).json({ error: "El Access Token no es válido: " + e.message });
    }
  });

  app.post("/api/mp/disconnect", auth, async (_req, res) => {
    await store.updateSettings({
      mp_access_token: "",
      mp_refresh_token: "",
      mp_public_key: "",
      mp_user_id: "",
      mp_nickname: "",
    });
    res.json(mpStatus(await store.getSettings()));
  });

  app.get("/api/mp/oauth/start", auth, (req, res) => {
    const url = mp.oauthStartUrl(
      req,
      jwt.sign({ purpose: "mp_oauth", uid: req.user.id }, JWT_SECRET, { expiresIn: "15m" })
    );
    if (!url) {
      return res.status(400).json({
        error: "Configurá MP_CLIENT_ID y MP_CLIENT_SECRET en server/.env para vincular con OAuth",
      });
    }
    res.json({ url });
  });

  app.get("/api/mp/oauth/callback", async (req, res) => {
    const appUrl = mp.appPublicUrl();
    try {
      const payload = jwt.verify(String(req.query.state || ""), JWT_SECRET);
      if (payload.purpose !== "mp_oauth") throw new Error("Estado inválido");
      const data = await mp.exchangeCode(req, req.query.code);
      const user = await mp.fetchUser(data.access_token);
      await store.updateSettings({
        mp_access_token: data.access_token || "",
        mp_refresh_token: data.refresh_token || "",
        mp_public_key: data.public_key || "",
        mp_user_id: data.user_id ? String(data.user_id) : user ? String(user.id) : "",
        mp_nickname: user ? user.nickname || user.email || "" : "",
      });
      res.redirect(`${appUrl}/app/tienda?mp=ok`);
    } catch (e) {
      res.redirect(`${appUrl}/app/tienda?mp=error&msg=${encodeURIComponent(e.message)}`);
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body || {};
    const user = await store.getUserByEmail(email || "");
    if (!user || !bcrypt.compareSync(String(password || ""), user.password_hash)) {
      return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
    }
    const token = jwt.sign(publicUser(user), JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: publicUser(user) });
  });

  app.get("/api/auth/me", auth, async (req, res) => {
    const user = await store.getUserById(req.user.id);
    if (!user) return res.status(401).json({ error: "No autorizado" });
    res.json(publicUser(user));
  });

  app.get("/api/dashboard", auth, async (_req, res) => {
    res.json(await store.stats());
  });

  app.get("/api/products", auth, async (_req, res) => {
    res.json(await store.listProducts());
  });
  app.post("/api/products", auth, acceptImage, async (req, res) => {
    try {
      res.json(await store.upsertProduct(await productFromRequest(req)));
    } catch (e) {
      sendUploadError(res, e);
    }
  });
  app.put("/api/products/:id", auth, acceptImage, async (req, res) => {
    try {
      const prev = await store.getProduct(req.params.id);
      const saved = await store.upsertProduct({ ...(await productFromRequest(req)), id: Number(req.params.id) });
      if (req.file && prev?.image_url) await removeUpload(prev.image_url);
      res.json(saved);
    } catch (e) {
      sendUploadError(res, e);
    }
  });
  app.delete("/api/products/:id", auth, async (req, res) => {
    const prev = await store.getProduct(req.params.id);
    await store.deleteProduct(req.params.id);
    if (prev?.image_url) await removeUpload(prev.image_url);
    res.json({ ok: true });
  });

  app.get("/api/supplies", auth, async (_req, res) => {
    res.json(await store.listSupplies());
  });
  app.post("/api/supplies", auth, async (req, res) => {
    res.json(await store.upsertSupply(req.body || {}));
  });
  app.put("/api/supplies/:id", auth, async (req, res) => {
    res.json(await store.upsertSupply({ ...req.body, id: Number(req.params.id) }));
  });
  app.post("/api/supplies/:id/use", auth, async (req, res) => {
    try {
      res.json(await store.useSupply(req.params.id, Number(req.body?.qty || 0)));
    } catch (e) {
      res.status(404).json({ error: e.message });
    }
  });

  app.get("/api/sales", auth, async (_req, res) => {
    res.json(await store.listSales());
  });
  app.post("/api/sales", auth, async (req, res) => {
    res.json(await store.upsertSale(req.body || {}));
  });
  app.put("/api/sales/:id", auth, async (req, res) => {
    res.json(await store.upsertSale({ ...req.body, id: Number(req.params.id) }));
  });
  app.delete("/api/sales/:id", auth, async (req, res) => {
    await store.deleteSale(req.params.id);
    res.json({ ok: true });
  });

  app.get("/api/orders", auth, async (_req, res) => {
    res.json(await store.listOrders());
  });
  app.post("/api/orders", auth, async (req, res) => {
    res.json(await store.upsertOrder(req.body || {}));
  });
  app.put("/api/orders/:id", auth, async (req, res) => {
    res.json(await store.upsertOrder({ ...req.body, id: Number(req.params.id) }));
  });

  app.get("/api/quotes", auth, async (_req, res) => {
    res.json(await store.listQuotes());
  });
  app.post("/api/quotes", auth, async (req, res) => {
    const body = req.body || {};
    const items = body.items_json || [];
    const total = items.reduce((a, it) => a + Number(it.qty || 0) * Number(it.price || 0), 0);
    const quote = await store.createQuote({
      client_name: body.client_name,
      quote_date: body.quote_date || new Date().toISOString().slice(0, 10),
      notes: body.notes || "",
      items_json: items,
      total: body.total ?? total,
      order_id: body.order_id || null,
    });
    res.json(quote);
  });
  app.post("/api/orders/:id/quote", auth, async (req, res) => {
    const orders = await store.listOrders();
    const order = orders.find((o) => o.id === Number(req.params.id));
    if (!order) return res.status(404).json({ error: "Pedido no encontrado" });
    const items = order.items_json || [];
    const total = items.reduce((a, it) => a + Number(it.qty || 0) * Number(it.price || 0), 0);
    const quote = await store.createQuote({
      client_name: order.client_name,
      quote_date: new Date().toISOString().slice(0, 10),
      notes: order.notes || "",
      items_json: items,
      total,
      order_id: order.id,
    });
    res.json(quote);
  });
  app.get("/api/quotes/:id/pdf", auth, async (req, res) => {
    const quote = await store.getQuote(req.params.id);
    if (!quote) return res.status(404).json({ error: "Presupuesto no encontrado" });
    const settings = await store.getSettings();
    buildQuotePdf(res, quote, settings);
  });

  app.put("/api/settings", auth, async (req, res) => {
    const body = { ...(req.body || {}) };
    delete body.mp_access_token;
    delete body.mp_refresh_token;
    delete body.mp_public_key;
    delete body.mp_connected;
    if (Array.isArray(body.hero_slides) && body.hero_slides.length > MAX_HERO_SLIDES) {
      return res.status(400).json({ error: `Podés cargar hasta ${MAX_HERO_SLIDES} banners` });
    }
    const prev = body.hero_slides !== undefined ? await store.getSettings() : null;
    const saved = await store.updateSettings(body);
    if (prev) {
      const keep = new Set();
      for (const slide of parseHeroSlides(saved.hero_slides, saved.hero_url)) {
        if (slide.desktop) keep.add(storedFilename(slide.desktop));
        if (slide.mobile) keep.add(storedFilename(slide.mobile));
      }
      for (const slide of parseHeroSlides(prev.hero_slides, prev.hero_url)) {
        for (const name of [slide.desktop, slide.mobile]) {
          const file = storedFilename(name);
          if (file && !keep.has(file)) await removeUpload(file);
        }
      }
    }
    res.json(publicSettings(saved));
  });

  app.post("/api/settings/logo", auth, acceptImage, async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "Imagen del logo requerida" });
    try {
      const prev = (await store.getSettings()).logo_url;
      const logo_url = await saveOptimizedImage(req.file.buffer, "logo");
      const saved = await store.updateSettings({ logo_url });
      if (prev) await removeUpload(prev);
      res.json(publicSettings(saved));
    } catch (e) {
      sendUploadError(res, e);
    }
  });

  app.delete("/api/settings/logo", auth, async (_req, res) => {
    const prev = (await store.getSettings()).logo_url;
    const saved = await store.updateSettings({ logo_url: "" });
    if (prev) await removeUpload(prev);
    res.json(publicSettings(saved));
  });

  app.post("/api/settings/hero", auth, acceptImage, async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "Imagen del hero requerida" });
    try {
      const settings = await store.getSettings();
      const slides = parseHeroSlides(settings.hero_slides, settings.hero_url);
      const prev = slides[0]?.desktop || settings.hero_url;
      const filename = await saveOptimizedImage(req.file.buffer, "hero");
      if (!slides.length) slides.push({ desktop: filename, mobile: "" });
      else slides[0] = { ...slides[0], desktop: filename };
      const saved = await store.updateSettings({ hero_slides: slides });
      if (prev) await removeUpload(prev);
      res.json(publicSettings(saved));
    } catch (e) {
      sendUploadError(res, e);
    }
  });

  app.delete("/api/settings/hero", auth, async (_req, res) => {
    const settings = await store.getSettings();
    const slides = parseHeroSlides(settings.hero_slides, settings.hero_url);
    const prev = slides[0]?.desktop || settings.hero_url;
    if (slides[0]) slides[0] = { ...slides[0], desktop: "" };
    const saved = await store.updateSettings({
      hero_slides: slides.filter((slide) => slide.desktop || slide.mobile),
    });
    if (prev) await removeUpload(prev);
    res.json(publicSettings(saved));
  });

  app.post("/api/settings/hero-slides/:index/:slot", auth, acceptImage, async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "Imagen del banner requerida" });
    const index = Number(req.params.index);
    const slot = String(req.params.slot || "");
    if (!Number.isInteger(index) || index < 0 || index >= MAX_HERO_SLIDES) {
      return res.status(400).json({ error: "Banner inválido" });
    }
    if (slot !== "desktop" && slot !== "mobile") {
      return res.status(400).json({ error: "Usá desktop o mobile" });
    }
    try {
      const settings = await store.getSettings();
      const slides = parseHeroSlides(settings.hero_slides, settings.hero_url);
      while (slides.length <= index) slides.push({ desktop: "", mobile: "" });
      const prev = slides[index][slot];
      const filename = await saveOptimizedImage(req.file.buffer, "hero");
      slides[index] = { ...slides[index], [slot]: filename };
      const saved = await store.updateSettings({ hero_slides: slides });
      if (prev) await removeUpload(prev);
      res.json(publicSettings(saved));
    } catch (e) {
      sendUploadError(res, e);
    }
  });

  app.delete("/api/settings/hero-slides/:index/:slot", auth, async (req, res) => {
    const index = Number(req.params.index);
    const slot = String(req.params.slot || "");
    if (!Number.isInteger(index) || index < 0) {
      return res.status(400).json({ error: "Banner inválido" });
    }
    if (slot !== "desktop" && slot !== "mobile") {
      return res.status(400).json({ error: "Usá desktop o mobile" });
    }
    const settings = await store.getSettings();
    const slides = parseHeroSlides(settings.hero_slides, settings.hero_url);
    if (!slides[index]) return res.status(404).json({ error: "Banner no encontrado" });
    const prev = slides[index][slot];
    slides[index] = { ...slides[index], [slot]: "" };
    const saved = await store.updateSettings({ hero_slides: slides });
    if (prev) await removeUpload(prev);
    res.json(publicSettings(saved));
  });

  app.post("/api/settings/fabric", auth, acceptImage, async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "Imagen de la sección telas requerida" });
    try {
      const prev = (await store.getSettings()).fabric_url;
      const fabric_url = await saveOptimizedImage(req.file.buffer, "banner");
      const saved = await store.updateSettings({ fabric_url });
      if (prev) await removeUpload(prev);
      res.json(publicSettings(saved));
    } catch (e) {
      sendUploadError(res, e);
    }
  });

  app.delete("/api/settings/fabric", auth, async (_req, res) => {
    const prev = (await store.getSettings()).fabric_url;
    const saved = await store.updateSettings({ fabric_url: "" });
    if (prev) await removeUpload(prev);
    res.json(publicSettings(saved));
  });

  app.post("/api/settings/file", auth, acceptFile, async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "Archivo requerido" });
    const kind = String(req.body?.kind || "");
    if (kind !== "planilla" && kind !== "talles") {
      return res.status(400).json({ error: "Tipo de archivo inválido" });
    }
    const settings = await store.getSettings();
    const prev = kind === "planilla" ? settings.planilla_url : settings.talles_url;
    const filename = await saveDownloadFile(req.file.buffer, req.file.originalname);
    const patch = kind === "planilla" ? { planilla_url: filename } : { talles_url: filename };
    const saved = await store.updateSettings(patch);
    if (prev) await removeUpload(prev);
    res.json(publicSettings(saved));
  });

  app.delete("/api/settings/file/:kind", auth, async (req, res) => {
    const kind = String(req.params.kind || "");
    if (kind !== "planilla" && kind !== "talles") {
      return res.status(400).json({ error: "Tipo de archivo inválido" });
    }
    const settings = await store.getSettings();
    const prev = kind === "planilla" ? settings.planilla_url : settings.talles_url;
    const patch = kind === "planilla" ? { planilla_url: "" } : { talles_url: "" };
    const saved = await store.updateSettings(patch);
    if (prev) await removeUpload(prev);
    res.json(publicSettings(saved));
  });

  app.post("/api/settings/club-logos", auth, acceptImage, async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "Imagen del logo requerida" });
    try {
      if (detectImage(req.file.buffer) !== "png") {
        return res.status(400).json({ error: "El logo tiene que ser PNG sin fondo" });
      }
      const settings = await store.getSettings();
      const logos = Array.isArray(settings.club_logos) ? settings.club_logos : [];
      if (logos.length >= 40) return res.status(400).json({ error: "Podés cargar hasta 40 logos" });
      const filename = await saveOptimizedImage(req.file.buffer, "club");
      const saved = await store.updateSettings({
        club_logos: [...logos, { id: `logo-${Date.now()}`, image_url: filename }],
      });
      res.json(publicSettings(saved));
    } catch (e) {
      sendUploadError(res, e);
    }
  });

  app.delete("/api/settings/club-logos/:id", auth, async (req, res) => {
    const settings = await store.getSettings();
    const logos = Array.isArray(settings.club_logos) ? settings.club_logos : [];
    const current = logos.find((logo) => logo.id === String(req.params.id));
    if (!current) return res.status(404).json({ error: "Logo no encontrado" });
    const saved = await store.updateSettings({
      club_logos: logos.filter((logo) => logo.id !== current.id),
    });
    if (current.image_url) await removeUpload(current.image_url);
    res.json(publicSettings(saved));
  });

  app.post("/api/settings/clients/:id/image", auth, acceptImage, async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "Imagen requerida" });
    try {
      const settings = await store.getSettings();
      const current = (settings.clients || []).find((c) => c.id === String(req.params.id));
      const filename = await saveOptimizedImage(req.file.buffer, "banner");
      const clients = (settings.clients || []).map((c) =>
        c.id === String(req.params.id) ? { ...c, image_url: filename } : c
      );
      const saved = await store.updateSettings({ clients });
      if (current?.image_url) await removeUpload(current.image_url);
      res.json(publicSettings(saved));
    } catch (e) {
      sendUploadError(res, e);
    }
  });

  app.post("/api/import/list", auth, upload.single("file"), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: "Archivo requerido" });
      const ext = path.extname(req.file.originalname || "").toLowerCase();
      const buf = req.file.buffer;
      let items = [];
      let imageDataUrl = null;

      if ([".xlsx", ".xls", ".csv"].includes(ext)) {
        const wb = XLSX.read(buf, { type: "buffer" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
        items = rows
          .map((row) => (Array.isArray(row) ? row.map((c) => String(c).trim()).filter(Boolean).join(" — ") : String(row)))
          .map((t) => t.trim())
          .filter(Boolean);
      } else if ([".docx"].includes(ext)) {
        const result = await mammoth.extractRawText({ buffer: buf });
        items = result.value
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
      } else if ([".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
        const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
        imageDataUrl = `data:${mime};base64,${buf.toString("base64")}`;
      } else if (ext === ".doc") {
        return res.status(400).json({ error: "Usá .docx (Word moderno), Excel, CSV o una imagen." });
      } else {
        return res.status(400).json({ error: "Formato no soportado" });
      }

      res.json({ items, imageDataUrl, filename: req.file.originalname });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  const clientDistDir = path.resolve(__dirname, "../../client/dist");
  const indexFile = path.join(clientDistDir, "index.html");
  if (fs.existsSync(indexFile)) {
    app.use(
      express.static(clientDistDir, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.endsWith(".html")) {
            res.setHeader("Cache-Control", "no-cache");
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          } else {
            res.setHeader("Cache-Control", "public, max-age=3600");
          }
        },
      })
    );
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) {
        next();
        return;
      }
      if (path.extname(req.path)) {
        res.status(404).end();
        return;
      }
      res.sendFile(indexFile);
    });
  }

  if (isCloudinaryEnabled()) {
    console.log("Imágenes: Cloudinary");
  } else if (process.env.NODE_ENV === "production") {
    console.warn("CLOUDINARY_* no está configurado. En Render free las imágenes se pierden al reiniciar.");
  } else {
    console.log("Imágenes: disco local en server/uploads");
  }

  app.use(errorHandler);

  const host = process.env.HOST || "0.0.0.0";
  app.listen(PORT, host, () => {
    console.log(`Lema Sport en http://${host}:${PORT}`);
  });
}

process.on("unhandledRejection", (err) => {
  console.error("Promesa rechazada sin manejar:", err);
});

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
