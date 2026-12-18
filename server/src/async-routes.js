/**
 * Express 4 no captura promesas rechazadas en handlers async: el rechazo queda sin manejar
 * y Node cierra el proceso. Esto deriva esos errores al middleware de errores.
 */
const METHODS = ["get", "post", "put", "patch", "delete"];

function wrap(handler) {
  if (typeof handler !== "function" || handler.length === 4) return handler;
  return function asyncSafe(req, res, next) {
    try {
      const result = handler(req, res, next);
      if (result && typeof result.catch === "function") result.catch(next);
    } catch (err) {
      next(err);
    }
  };
}

function catchAsyncRoutes(app) {
  for (const method of METHODS) {
    const original = app[method].bind(app);
    app[method] = (route, ...handlers) => {
      if (!handlers.length) return original(route);
      return original(route, ...handlers.map((h) => (Array.isArray(h) ? h.map(wrap) : wrap(h))));
    };
  }
  return app;
}

function errorHandler(err, req, res, next) {
  const status = Number(err.status || err.statusCode) || 500;
  if (status >= 500) console.error(`[${req.method} ${req.originalUrl}]`, err);
  if (res.headersSent) return next(err);
  const message = status >= 500 ? "Error interno. Probá de nuevo en unos segundos." : err.message;
  res.status(status).json({ error: message });
}

module.exports = { catchAsyncRoutes, errorHandler };
