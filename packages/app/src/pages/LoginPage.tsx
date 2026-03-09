import React, { useState } from "react";
import { useAuth } from "../stores/auth";

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "column" as const,
    gap: "32px",
  },
  title: {
    fontSize: "36px",
    fontWeight: 700,
    color: "#7c3aed",
  },
  subtitle: {
    color: "#666",
    fontSize: "14px",
    maxWidth: "400px",
    textAlign: "center" as const,
    lineHeight: 1.6,
  },
  form: {
    display: "flex",
    gap: "8px",
    width: "100%",
    maxWidth: "400px",
  },
  input: {
    flex: 1,
    padding: "12px 16px",
    borderRadius: "8px",
    border: "1px solid #333",
    background: "#111",
    color: "#e0e0e0",
    fontSize: "15px",
    outline: "none",
  },
  button: {
    padding: "12px 24px",
    borderRadius: "8px",
    border: "none",
    background: "#7c3aed",
    color: "white",
    fontSize: "15px",
    fontWeight: 600,
    cursor: "pointer",
  },
  error: {
    color: "#ef4444",
    fontSize: "13px",
  },
};

export default function LoginPage() {
  const [handle, setHandle] = useState("");
  const { login, loading, error } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handle.trim()) return;
    await login(handle.trim());
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Inner Circle</h1>
      <p style={styles.subtitle}>
        Encrypted broadcasts on AT Protocol. Share content only with people you
        trust — key exchange happens face-to-face via QR codes.
      </p>
      <form style={styles.form} onSubmit={handleSubmit}>
        <input
          style={styles.input}
          placeholder="your.handle.bsky.social"
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          disabled={loading}
        />
        <button style={styles.button} type="submit" disabled={loading}>
          {loading ? "..." : "Sign In"}
        </button>
      </form>
      {error && <p style={styles.error}>{error}</p>}
    </div>
  );
}
