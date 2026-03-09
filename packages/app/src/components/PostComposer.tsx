import React, { useState } from "react";
import { useAuth } from "../stores/auth";
import { useKeys } from "../stores/keys";
import { encryptPostContent, generateEpochContentKey } from "../stores/crypto-bridge";
import {
  createEncryptedPost,
  createEpoch,
  getLatestEpoch,
  publishEncryptionKey,
} from "../lib/atproto/records";

const styles = {
  container: {
    display: "flex",
    flexDirection: "column" as const,
    gap: "12px",
  },
  textarea: {
    width: "100%",
    minHeight: "120px",
    padding: "16px",
    borderRadius: "12px",
    border: "1px solid #1a1a2e",
    background: "#111118",
    color: "#e0e0e0",
    fontSize: "15px",
    lineHeight: 1.6,
    resize: "vertical" as const,
    outline: "none",
    fontFamily: "inherit",
  },
  actions: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  charCount: {
    fontSize: "12px",
    color: "#555",
  },
  button: {
    padding: "10px 24px",
    borderRadius: "8px",
    border: "none",
    background: "#7c3aed",
    color: "white",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  status: {
    fontSize: "13px",
    color: "#22c55e",
  },
  error: {
    fontSize: "13px",
    color: "#ef4444",
  },
};

export default function PostComposer() {
  const { agent, did } = useAuth();
  const { ensureIdentityKeypair, getEpochKey, cacheEpochKey } = useKeys();
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePost = async () => {
    if (!agent || !did || !text.trim()) return;
    setPosting(true);
    setError(null);
    setStatus(null);

    try {
      const keypair = await ensureIdentityKeypair();

      // Ensure encryption key is published
      await publishEncryptionKey(agent, keypair.public_key);

      // Get or create epoch
      let epoch = await getLatestEpoch(agent, did);
      let epochKey = epoch ? getEpochKey(epoch.uri) : null;

      if (!epoch || !epochKey) {
        // Create first epoch
        epochKey = await generateEpochContentKey();
        const generation = epoch ? epoch.value.generation + 1 : 1;
        const epochRef = await createEpoch(
          agent,
          generation,
          keypair.public_key
        );
        epoch = {
          uri: epochRef.uri,
          cid: epochRef.cid,
          value: {
            $type: "app.innercircle.broadcast.epoch",
            generation,
            broadcasterPublicKey: keypair.public_key,
            createdAt: new Date().toISOString(),
          },
        };
        cacheEpochKey(epoch.uri, epochKey);
      }

      // Encrypt and publish
      const encrypted = await encryptPostContent(epochKey, text.trim());
      await createEncryptedPost(
        agent,
        encrypted.ciphertext,
        encrypted.nonce,
        epoch.uri
      );

      setText("");
      setStatus("Post published and encrypted");
      setTimeout(() => setStatus(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post");
    } finally {
      setPosting(false);
    }
  };

  return (
    <div style={styles.container}>
      <textarea
        style={styles.textarea}
        placeholder="Write something for your inner circle..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={posting}
      />
      <div style={styles.actions}>
        <span style={styles.charCount}>{text.length} characters</span>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {status && <span style={styles.status}>{status}</span>}
          {error && <span style={styles.error}>{error}</span>}
          <button
            style={{
              ...styles.button,
              opacity: posting || !text.trim() ? 0.5 : 1,
            }}
            onClick={handlePost}
            disabled={posting || !text.trim()}
          >
            {posting ? "Encrypting..." : "Publish"}
          </button>
        </div>
      </div>
    </div>
  );
}
