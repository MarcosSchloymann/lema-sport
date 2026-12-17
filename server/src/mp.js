const crypto = require("crypto");

const MP_API = "https://api.mercadopago.com";
const MP_AUTH = "https://auth.mercadopago.com.ar/authorization";

function renderPublicUrl() {
  return String(process.env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "");
}

function appPublicUrl() {
  return String(process.env.APP_PUBLIC_URL || renderPublicUrl() || "http://localhost:5173").replace(/\/$/, "");
}

function apiPublicUrl(req) {
  if (process.env.API_PUBLIC_URL) return String(process.env.API_PUBLIC_URL).replace(/\/$/, "");
  if (renderPublicUrl()) return renderPublicUrl();
  if (req) {
    const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    if (host) return `${proto}://${host}`;
  }
  return "http://localhost:4000";
}

function oauthRedirectUri(req) {
  return `${apiPublicUrl(req)}/api/mp/oauth/callback`;
}

function newPublicToken() {
  return crypto.randomBytes(24).toString("hex");
}

function mpConfigured(settings) {
  return Boolean((settings && settings.mp_access_token) || process.env.MP_ACCESS_TOKEN);
}

function accessToken(settings) {
  return (settings && settings.mp_access_token) || process.env.MP_ACCESS_TOKEN || "";
}

async function mpFetch(path, { token, method = "GET", body } = {}) {
  const res = await fetch(`${MP_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.message || data.error || `Mercado Pago ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}

async function createPreference(settings, { quote, items, payer, req }) {
  const token = accessToken(settings);
  if (!token) throw new Error("Mercado Pago no está vinculado");
  const app = appPublicUrl();
  const quoteUrl = `${app}/presupuesto/${quote.public_token}`;
  const preference = {
    items: items.map((it) => ({
      id: String(it.productId || it.id || ""),
      title: String(it.name || "Artículo").slice(0, 250),
      quantity: Number(it.qty) || 1,
      currency_id: "ARS",
      unit_price: Number(it.price) || 0,
    })),
    payer: {
      name: payer.name || quote.client_name,
      email: payer.email || quote.client_email || undefined,
      phone: payer.phone ? { number: String(payer.phone) } : undefined,
    },
    back_urls: {
      success: `${quoteUrl}?mp=success`,
      failure: `${quoteUrl}?mp=failure`,
      pending: `${quoteUrl}?mp=pending`,
    },
    auto_return: "approved",
    external_reference: `quote:${quote.id}`,
    statement_descriptor: "LEMA SPORT",
    metadata: { quote_id: quote.id, public_token: quote.public_token },
  };
  const notify = `${apiPublicUrl(req)}/api/public/mp/webhook`;
  if (!/localhost|127\.0\.0\.1/i.test(notify)) preference.notification_url = notify;
  return mpFetch("/checkout/preferences", { token, method: "POST", body: preference });
}

async function getPayment(settings, paymentId) {
  return mpFetch(`/v1/payments/${paymentId}`, { token: accessToken(settings) });
}

function oauthStartUrl(req, state) {
  const clientId = process.env.MP_CLIENT_ID;
  if (!clientId) return null;
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    platform_id: "mp",
    redirect_uri: oauthRedirectUri(req),
    state,
  });
  return `${MP_AUTH}?${params.toString()}`;
}

async function exchangeCode(req, code) {
  const res = await fetch(`${MP_API}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.MP_CLIENT_ID,
      client_secret: process.env.MP_CLIENT_SECRET,
      grant_type: "authorization_code",
      code,
      redirect_uri: oauthRedirectUri(req),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.error || "No se pudo vincular Mercado Pago");
  return data;
}

async function fetchUser(token) {
  try {
    return await mpFetch("/users/me", { token });
  } catch {
    return null;
  }
}

function paymentStatusFromMp(status) {
  const s = String(status || "").toLowerCase();
  if (s === "approved") return "approved";
  if (s === "rejected" || s === "cancelled" || s === "canceled") return "rejected";
  if (s === "pending" || s === "in_process" || s === "in_mediation") return "pending";
  return s || "pending";
}

module.exports = {
  appPublicUrl,
  apiPublicUrl,
  newPublicToken,
  mpConfigured,
  accessToken,
  createPreference,
  getPayment,
  oauthStartUrl,
  exchangeCode,
  fetchUser,
  paymentStatusFromMp,
};
