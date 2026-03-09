import React, { useState, useCallback } from "react";
import { Scanner } from "@yudiel/react-qr-scanner";
import { useAuth } from "../stores/auth";
import { performKeyExchange } from "../lib/exchange";
import { useKeys } from "../stores/keys";
import { useSubscriptions } from "../stores/subscriptions";

const styles = {
  container: {
    display: "flex",
    flexDirection: "column" as const,
    gap: "16px",
  },
  scannerWrapper: {
    maxWidth: "400px",
    margin: "0 auto",
    borderRadius: "12px",
    overflow: "hidden",
  },
  divider: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    color: "#555",
    fontSize: "13px",
  },
  line: {
    flex: 1,
    height: "1px",
    background: "#333",
  },
  manualInput: {
    display: "flex",
    gap: "8px",
  },
  input: {
    flex: 1,
    padding: "12px 16px",
    borderRadius: "8px",
    border: "1px solid #333",
    background: "#111118",
    color: "#e0e0e0",
    fontSize: "14px",
    fontFamily: "monospace",
    outline: "none",
  },
  button: {
    padding: "12px 20px",
    borderRadius: "8px",
    border: "none",
    background: "#7c3aed",
    color: "white",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  status: {
    padding: "12px 16px",
    borderRadius: "8px",
    fontSize: "13px",
    lineHeight: 1.6,
  },
  success: {
    background: "#22c55e15",
    border: "1px solid #22c55e33",
    color: "#22c55e",
  },
  error: {
    background: "#ef444415",
    border: "1px solid #ef444433",
    color: "#ef4444",
  },
  info: {
    background: "#3b82f615",
    border: "1px solid #3b82f633",
    color: "#3b82f6",
  },
};

export default function QRScanner() {
  const { agent, did } = useAuth();
  const { ensureIdentityKeypair, cacheEpochKey } = useKeys();
  const { addSubscription } = useSubscriptions();
  const [manualCode, setManualCode] = useState("");
  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const processCode = useCallback(
    async (code: string) => {
      if (!agent || !did || processing) return;
      setProcessing(true);
      setStatusMsg({ type: "info", text: "Processing key exchange..." });

      try {
        const payload = JSON.parse(code);
        if (payload.v !== 1 || !payload.did || !payload.epoch) {
          throw new Error("Invalid QR code format");
        }

        if (payload.did === did) {
          throw new Error("You can't subscribe to yourself");
        }

        const keypair = await ensureIdentityKeypair();
        const result = await performKeyExchange(
          agent,
          did,
          keypair,
          payload.did,
          payload.epoch
        );

        if (result.epochKey) {
          cacheEpochKey(payload.epoch, result.epochKey);
        }

        addSubscription({
          broadcasterDid: payload.did,
          addedAt: new Date().toISOString(),
        });

        setStatusMsg({
          type: "success",
          text: result.epochKey
            ? `Subscribed to ${payload.did}! You can now read their encrypted posts.`
            : `Subscription request sent to ${payload.did}. Waiting for them to approve...`,
        });
      } catch (err) {
        setStatusMsg({
          type: "error",
          text: err instanceof Error ? err.message : "Failed to process code",
        });
      } finally {
        setProcessing(false);
      }
    },
    [agent, did, processing, ensureIdentityKeypair, cacheEpochKey, addSubscription]
  );

  const handleScan = useCallback(
    (results: Array<{ rawValue: string }>) => {
      if (results.length > 0 && results[0].rawValue) {
        processCode(results[0].rawValue);
      }
    },
    [processCode]
  );

  const handleManualSubmit = () => {
    if (manualCode.trim()) {
      processCode(manualCode.trim());
      setManualCode("");
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.scannerWrapper}>
        <Scanner onScan={handleScan} />
      </div>

      <div style={styles.divider}>
        <div style={styles.line} />
        <span>or paste code manually</span>
        <div style={styles.line} />
      </div>

      <div style={styles.manualInput}>
        <input
          style={styles.input}
          placeholder='{"v":1,"did":"...","epoch":"..."}'
          value={manualCode}
          onChange={(e) => setManualCode(e.target.value)}
          disabled={processing}
        />
        <button
          style={{ ...styles.button, opacity: processing ? 0.5 : 1 }}
          onClick={handleManualSubmit}
          disabled={processing || !manualCode.trim()}
        >
          {processing ? "..." : "Subscribe"}
        </button>
      </div>

      {statusMsg && (
        <div
          style={{
            ...styles.status,
            ...(statusMsg.type === "success"
              ? styles.success
              : statusMsg.type === "error"
                ? styles.error
                : styles.info),
          }}
        >
          {statusMsg.text}
        </div>
      )}
    </div>
  );
}
