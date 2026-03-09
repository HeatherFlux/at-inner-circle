import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../stores/auth";

const navItems = [
  { to: "/feed", label: "Feed" },
  { to: "/compose", label: "Compose" },
  { to: "/manage", label: "Manage" },
  { to: "/share", label: "Share" },
];

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column" as const,
  },
  nav: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "12px 24px",
    borderBottom: "1px solid #1a1a2e",
    background: "#0d0d15",
  },
  brand: {
    fontSize: "18px",
    fontWeight: 700,
    color: "#7c3aed",
  },
  links: {
    display: "flex",
    gap: "8px",
  },
  link: {
    padding: "8px 16px",
    borderRadius: "8px",
    textDecoration: "none",
    color: "#888",
    fontSize: "14px",
    fontWeight: 500,
    transition: "all 0.2s",
  },
  activeLink: {
    background: "#7c3aed22",
    color: "#a78bfa",
  },
  userArea: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    fontSize: "13px",
    color: "#666",
  },
  logoutBtn: {
    background: "none",
    border: "1px solid #333",
    color: "#888",
    padding: "6px 12px",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "12px",
  },
  main: {
    flex: 1,
    padding: "24px",
    maxWidth: "800px",
    width: "100%",
    margin: "0 auto",
  },
};

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { handle, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div style={styles.container}>
      <nav style={styles.nav}>
        <span style={styles.brand}>Inner Circle</span>
        <div style={styles.links}>
          {navItems.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              style={({ isActive }) => ({
                ...styles.link,
                ...(isActive ? styles.activeLink : {}),
              })}
            >
              {label}
            </NavLink>
          ))}
        </div>
        <div style={styles.userArea}>
          <span>@{handle}</span>
          <button style={styles.logoutBtn} onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </nav>
      <main style={styles.main}>{children}</main>
    </div>
  );
}
