import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../stores/auth";

export default function OAuthCallbackPage() {
  const { processCallback, error } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    processCallback().then(() => {
      navigate("/feed", { replace: true });
    });
  }, [processCallback, navigate]);

  if (error) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <h2 style={{ color: "#ef4444" }}>Authentication Failed</h2>
        <p style={{ color: "#888", marginTop: "8px" }}>{error}</p>
        <a href="/login" style={{ color: "#7c3aed", marginTop: "16px", display: "inline-block" }}>
          Try Again
        </a>
      </div>
    );
  }

  return (
    <div style={{ padding: "40px", textAlign: "center", color: "#888" }}>
      Completing sign in...
    </div>
  );
}
