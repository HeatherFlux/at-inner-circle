import React, { useState, useCallback } from "react";
import { useAuth } from "../stores/auth";
import { useKeys } from "../stores/keys";
import SubscriberList from "../components/SubscriberList";
import { rotateEpoch } from "../lib/epochs";

const styles = {
  title: {
    fontSize: "24px",
    fontWeight: 700,
    color: "#e0e0e0",
    marginBottom: "24px",
  },
  section: {
    marginBottom: "32px",
  },
  sectionTitle: {
    fontSize: "16px",
    fontWeight: 600,
    color: "#a78bfa",
    marginBottom: "12px",
  },
  rotateBtn: {
    padding: "10px 20px",
    borderRadius: "8px",
    border: "none",
    background: "#dc2626",
    color: "white",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  info: {
    color: "#666",
    fontSize: "13px",
    lineHeight: 1.6,
    marginBottom: "12px",
  },
  status: {
    fontSize: "13px",
    color: "#22c55e",
    marginLeft: "12px",
  },
};

export default function ManagePage() {
  const { agent, did } = useAuth();
  const { ensureIdentityKeypair, cacheEpochKey } = useKeys();
  const [rotating, setRotating] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handleRotate = useCallback(
    async (excludeDids?: string[]) => {
      if (!agent || !did) return;
      setRotating(true);
      setStatus(null);
      try {
        const keypair = await ensureIdentityKeypair();
        const result = await rotateEpoch(agent, did, keypair, excludeDids);
        cacheEpochKey(result.epochUri, result.epochKey);
        setStatus(
          `Rotated to epoch generation ${result.generation}. ${result.subscribersWrapped} subscriber(s) re-wrapped.`
        );
      } catch (err) {
        setStatus(
          `Error: ${err instanceof Error ? err.message : "rotation failed"}`
        );
      } finally {
        setRotating(false);
      }
    },
    [agent, did, ensureIdentityKeypair, cacheEpochKey]
  );

  const handleRevoke = useCallback(
    (subscriberDid: string) => {
      // Rotation with exclusion
      handleRotate([subscriberDid]);
    },
    [handleRotate]
  );

  return (
    <div>
      <h2 style={styles.title}>Manage Subscribers</h2>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Current Subscribers</h3>
        <p style={styles.info}>
          These users have been granted access to your encrypted posts. Revoking
          a subscriber triggers an epoch rotation — they'll keep access to old
          posts but can't read new ones.
        </p>
        <SubscriberList onRevoke={handleRevoke} />
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Key Rotation</h3>
        <p style={styles.info}>
          Manually rotate your epoch key. All current subscribers will be
          re-wrapped with the new key. Use this if you suspect key compromise.
        </p>
        <div style={{ display: "flex", alignItems: "center" }}>
          <button
            style={{ ...styles.rotateBtn, opacity: rotating ? 0.5 : 1 }}
            onClick={() => handleRotate()}
            disabled={rotating}
          >
            {rotating ? "Rotating..." : "Rotate Epoch Key"}
          </button>
          {status && <span style={styles.status}>{status}</span>}
        </div>
      </div>
    </div>
  );
}
