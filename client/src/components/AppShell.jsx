import { NavLink, Outlet } from "react-router-dom";
import { BrandLogo } from "./ShopChrome.jsx";

export default function AppShell({ user, onLogout, theme, setTheme, settings }) {
  return (
    <div className="app-layout">
      <aside className="sidenav">
        <div className="panel-brand">
          <div className="panel-logo">
            <BrandLogo logoUrl={settings?.logo_url} />
          </div>
          <small className="panel-user">{user?.name}</small>
        </div>
        <NavLink to="/app" end>
          Dashboard
        </NavLink>
        <NavLink to="/app/ventas">Ventas</NavLink>
        <NavLink to="/app/pedidos">Pedidos</NavLink>
        <NavLink to="/app/presupuestos">Presupuestos</NavLink>
        <NavLink to="/app/stocks">Stocks</NavLink>
        <NavLink to="/app/insumos">Insumos</NavLink>
        <NavLink to="/app/tienda">Footer, redes y pagos</NavLink>
        <NavLink to="/">Ver tienda</NavLink>
        <button className="icon-btn" style={{ marginTop: 12, width: "100%" }} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
          Tema {theme === "dark" ? "claro" : "oscuro"}
        </button>
        <button className="btn ghost" style={{ marginTop: 8, width: "100%" }} onClick={onLogout}>
          Salir
        </button>
      </aside>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
