import React, { useState } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import "./styles/Admin.css";

const navigation = [
  { to: "/admin/dashboard", label: "Overview", icon: "⌂" },
  { to: "/admin/orders", label: "Orders", icon: "▤" },
  { to: "/admin/products", label: "Products", icon: "▦" },
  { to: "/admin/customers", label: "Customers", icon: "♙" },
  { to: "/admin/vendors", label: "Vendors", icon: "▧" }
];

export default function AdminLayout({ children }) {
  const { user, profile, logoutProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const email = profile?.email || user?.email || "Administrator";
  const page = navigation.find(({ to }) => location.pathname === to)?.label || "Overview";

  const handleLogout = () => {
    logoutProfile();
    navigate("/login", { replace: true });
  };

  return (
    <div className="shop-admin admin-workspace">
      <button className={`admin-sidebar-backdrop ${menuOpen ? "visible" : ""}`} aria-label="Close navigation" onClick={() => setMenuOpen(false)} />
      <aside className={`admin-sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <Link to="/admin/dashboard" className="admin-brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-icon">S</span><span>SHOPSTACK</span>
        </Link>
        <div className="sidebar-heading">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Admin navigation">
          {navigation.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} onClick={() => setMenuOpen(false)} className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
              <span aria-hidden="true">{icon}</span>{label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link to="/store" className="sidebar-link visit-store-link" onClick={() => setMenuOpen(false)}>
            <span aria-hidden="true">↗</span>Visit Store
          </Link>
          <div className="sidebar-admin">
            <div className="admin-avatar">{email.charAt(0).toUpperCase()}</div>
            <div><strong>Administrator</strong><small>{email}</small></div>
          </div>
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <button className="mobile-menu-btn" onClick={() => setMenuOpen((open) => !open)} aria-label="Toggle navigation" aria-expanded={menuOpen}>☰</button>
          <div className="admin-breadcrumb"><span>Workspace</span><b>/</b><strong>{page}</strong></div>
          <div className="admin-top-actions">
            <Link to="/store" className="admin-store-button">↗ <span>Visit store</span></Link>
            <div className="top-profile"><div className="profile-avatar">{email.charAt(0).toUpperCase()}</div><div className="profile-info"><strong>Admin</strong><small>{email}</small></div></div>
            <button type="button" className="admin-logout-button" onClick={handleLogout}><LogOut size={16} /><span>Log out</span></button>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
