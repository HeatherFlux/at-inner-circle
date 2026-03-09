import React, { useState } from "react";
import QRDisplay from "../components/QRDisplay";
import QRScanner from "../components/QRScanner";

const styles = {
  title: {
    fontSize: "24px",
    fontWeight: 700,
    color: "#e0e0e0",
    marginBottom: "8px",
  },
  subtitle: {
    color: "#666",
    fontSize: "14px",
    marginBottom: "24px",
    lineHeight: 1.6,
  },
  tabs: {
    display: "flex",
    gap: "4px",
    marginBottom: "24px",
  },
  tab: {
    padding: "10px 20px",
    borderRadius: "8px",
    border: "1px solid #333",
    background: "transparent",
    color: "#888",
    fontSize: "14px",
    cursor: "pointer",
  },
  activeTab: {
    background: "#7c3aed22",
    borderColor: "#7c3aed",
    color: "#a78bfa",
  },
};

export default function SharePage() {
  const [mode, setMode] = useState<"show" | "scan">("show");

  return (
    <div>
      <h2 style={styles.title}>Key Exchange</h2>
      <p style={styles.subtitle}>
        Share your QR code with people you want to add, or scan theirs to
        subscribe. Key exchange is designed for in-person use at conferences and
        meetups.
      </p>
      <div style={styles.tabs}>
        <button
          style={{ ...styles.tab, ...(mode === "show" ? styles.activeTab : {}) }}
          onClick={() => setMode("show")}
        >
          Show My QR
        </button>
        <button
          style={{ ...styles.tab, ...(mode === "scan" ? styles.activeTab : {}) }}
          onClick={() => setMode("scan")}
        >
          Scan / Enter Code
        </button>
      </div>

      {mode === "show" ? <QRDisplay /> : <QRScanner />}
    </div>
  );
}
