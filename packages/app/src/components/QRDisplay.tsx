import React, { useState, useEffect } from "react";
import QRCode from "react-qr-code";
import { useAuth } from "../stores/auth";
import { useKeys } from "../stores/keys";
import {
  getLatestEpoch,
  createEpoch,
  publishEncryptionKey,
} from "../lib/atproto/records";
import { generateEpochContentKey } from "../stores/crypto-bridge";

const styles = {
  container: {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    gap: "16px",
  },
  qrWrapper: {
    padding: "24px",
    background: "white",
    borderRadius: "16px",
  },
  codeText: {
    fontFamily: "monospace",
    fontSize: "11px",
    color: "#666",
    background: "#111118",
    padding: "12px 16px",
    borderRadius: "8px",
    wordBreak: "break-all" as const,
    maxWidth: "400px",
    textAlign: "center" as const,
    cursor: "pointer",
  },
  hint: {
    color: "#555",
    fontSize: "13px",
  },
  error: {
    color: "#ef4444",
    fontSize: "13px",
  },
};

export default function QRDisplay() {
  const { agent, did } = useAuth();
  const { ensureIdentityKeypair, cacheEpochKey } = useKeys();
  const [qrPayload, setQrPayload] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      if (!agent || !did) return;
      try {
        const keypair = await ensureIdentityKeypair();
        await publishEncryptionKey(agent, keypair.public_key);

        let epoch = await getLatestEpoch(agent, did);
        if (!epoch) {
          const epochKey = await generateEpochContentKey();
          const ref = await createEpoch(agent, 1, keypair.public_key);
          epoch = {
            uri: ref.uri,
            cid: ref.cid,
            value: {
              $type: "app.innercircle.broadcast.epoch",
              generation: 1,
              broadcasterPublicKey: keypair.public_key,
              createdAt: new Date().toISOString(),
            },
          };
          cacheEpochKey(epoch.uri, epochKey);
        }

        const payload = JSON.stringify({
          v: 1,
          did,
          epoch: epoch.uri,
        });
        setQrPayload(payload);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to generate QR");
      }
    })();
  }, [agent, did]);

  const handleCopy = () => {
    if (qrPayload) {
      navigator.clipboard.writeText(qrPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (error) return <p style={styles.error}>{error}</p>;
  if (!qrPayload) return <p style={styles.hint}>Generating QR code...</p>;

  return (
    <div style={styles.container}>
      <div style={styles.qrWrapper}>
        <QRCode value={qrPayload} size={256} level="M" />
      </div>
      <p style={styles.hint}>
        Show this QR code to people you want to add to your inner circle
      </p>
      <div style={styles.codeText} onClick={handleCopy}>
        {copied ? "Copied!" : qrPayload}
      </div>
      <p style={styles.hint}>Click the code above to copy (for manual paste)</p>
    </div>
  );
}
