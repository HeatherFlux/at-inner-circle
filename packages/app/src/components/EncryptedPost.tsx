import React, { useState, useEffect } from "react";
import { decryptPostContent } from "../stores/crypto-bridge";
import { useKeys } from "../stores/keys";
import type { EncryptedPostRecord } from "../lib/atproto/types";

interface Props {
  post: EncryptedPostRecord;
  uri: string;
  broadcasterDid: string;
}

const styles = {
  card: {
    background: "#111118",
    border: "1px solid #1a1a2e",
    borderRadius: "12px",
    padding: "16px",
    marginBottom: "12px",
  },
  locked: {
    color: "#555",
    fontStyle: "italic" as const,
    fontSize: "13px",
  },
  content: {
    color: "#e0e0e0",
    fontSize: "15px",
    lineHeight: 1.6,
    whiteSpace: "pre-wrap" as const,
  },
  meta: {
    display: "flex",
    justifyContent: "space-between",
    marginTop: "12px",
    fontSize: "12px",
    color: "#555",
  },
  error: {
    color: "#ef4444",
    fontSize: "13px",
  },
};

export default function EncryptedPost({ post, uri, broadcasterDid }: Props) {
  const { getEpochKey } = useKeys();
  const [plaintext, setPlaintext] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const epochKey = getEpochKey(post.epochUri);
    if (!epochKey) {
      setError("Missing epoch key — you may not have access to this epoch");
      return;
    }

    decryptPostContent(epochKey, post.ciphertext, post.nonce)
      .then(setPlaintext)
      .catch(() => setError("Decryption failed"));
  }, [post, getEpochKey]);

  const time = new Date(post.createdAt).toLocaleString();

  return (
    <div style={styles.card}>
      {error ? (
        <p style={styles.locked}>{error}</p>
      ) : plaintext === null ? (
        <p style={styles.locked}>Decrypting...</p>
      ) : (
        <p style={styles.content}>{plaintext}</p>
      )}
      <div style={styles.meta}>
        <span>{broadcasterDid.slice(0, 24)}...</span>
        <span>{time}</span>
      </div>
    </div>
  );
}
