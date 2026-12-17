import { NavLink, Outlet } from "react-router-dom";

export default function AppShell({ user, onLogout, theme, setTheme }) {
  return (
    <div className="app-layout">
      <aside className="sidenav">
        <div className="brand" style={{ margin: "6px 8px 16px" }}>
          <span className="mark">LS</span>
          <div>
            <div>Lema Sport</div>
            <small style={{ color: "var(--muted)" }}>{user?.name}</small>
          </div>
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
