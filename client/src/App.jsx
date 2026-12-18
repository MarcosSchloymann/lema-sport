import { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { api } from "./api.js";
import { logout, me } from "./auth.js";
import PublicSite from "./pages/PublicSite.jsx";
import QuotePublic from "./pages/QuotePublic.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Ventas from "./pages/Ventas.jsx";
import Pedidos from "./pages/Pedidos.jsx";
import Stocks from "./pages/Stocks.jsx";
import Insumos from "./pages/Insumos.jsx";
import Presupuestos from "./pages/Presupuestos.jsx";
import Tienda from "./pages/Tienda.jsx";
import AppShell from "./components/AppShell.jsx";

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("lema_theme") || "dark");
  const [user, setUser] = useState(undefined);
  const [settings, setSettings] = useState(null);
  const location = useLocation();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("lema_theme", theme);
  }, [theme]);

  useEffect(() => {
    me().then(setUser);
    api("/api/public/settings").then(setSettings).catch(() => setSettings({ storeName: "Lema Sport" }));
  }, []);

  const auth = useMemo(
    () => ({
      user,
      setUser,
      logout: () => {
        logout();
        setUser(null);
      },
    }),
    [user]
  );

  if (user === undefined) {
    return <div className="boot">Cargando Lema Sport…</div>;
  }

  const privateEl = (el) => (user ? el : <Navigate to="/login" replace state={{ from: location.pathname }} />);

  return (
    <Routes>
      <Route path="/" element={<PublicSite theme={theme} setTheme={setTheme} settings={settings} user={user} />} />
      <Route path="/carrito" element={<Navigate to="/" replace />} />
      <Route path="/presupuesto/:token" element={<QuotePublic theme={theme} setTheme={setTheme} settings={settings} user={user} />} />
      <Route path="/login" element={user ? <Navigate to="/app" replace /> : <Login onLogin={setUser} theme={theme} setTheme={setTheme} settings={settings} />} />
      <Route
        path="/app"
        element={privateEl(
          <AppShell user={auth.user} onLogout={auth.logout} theme={theme} setTheme={setTheme} settings={settings} />
        )}
      >
        <Route index element={<Dashboard />} />
        <Route path="ventas" element={<Ventas />} />
        <Route path="pedidos" element={<Pedidos />} />
        <Route path="presupuestos" element={<Presupuestos />} />
        <Route path="stocks" element={<Stocks onSaved={setSettings} />} />
        <Route path="insumos" element={<Insumos />} />
        <Route path="tienda" element={<Tienda onSaved={setSettings} />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
