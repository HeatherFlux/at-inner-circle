import React, { useState, useEffect } from "react";
import { useAuth } from "../stores/auth";
import { listSubscriberKeys, deleteSubscriberKey } from "../lib/atproto/records";
import type { SubscriberKeyRecord } from "../lib/atproto/types";

interface SubscriberEntry {
  uri: string;
  value: SubscriberKeyRecord;
}

const styles = {
  list: {
    display: "flex",
    flexDirection: "column" as const,
    gap: "8px",
  },
  item: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px 16px",
    background: "#111118",
    borderRadius: "8px",
    border: "1px solid #1a1a2e",
  },
  did: {
    fontSize: "14px",
    color: "#a78bfa",
    fontFamily: "monospace",
  },
  revokeBtn: {
    padding: "6px 12px",
    borderRadius: "6px",
    border: "1px solid #dc2626",
    background: "transparent",
    color: "#dc2626",
    fontSize: "12px",
    cursor: "pointer",
  },
  empty: {
    color: "#555",
    fontSize: "14px",
    textAlign: "center" as const,
    padding: "24px",
  },
};

interface Props {
  onRevoke?: (subscriberDid: string) => void;
}

export default function SubscriberList({ onRevoke }: Props) {
  const { agent, did } = useAuth();
  const [subscribers, setSubscribers] = useState<SubscriberEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSubscribers = async () => {
    if (!agent || !did) return;
    try {
      const result = await listSubscriberKeys(agent, did);
      setSubscribers(result.records);
    } catch {
      // Failed to load
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubscribers();
  }, [agent, did]);

  const handleRevoke = async (subscriberDid: string) => {
    if (!agent) return;
    try {
      await deleteSubscriberKey(agent, subscriberDid);
      setSubscribers((prev) =>
        prev.filter((s) => s.value.subscriberDid !== subscriberDid)
      );
      onRevoke?.(subscriberDid);
    } catch {
      // Failed to revoke
    }
  };

  if (loading) return <p style={styles.empty}>Loading subscribers...</p>;
  if (subscribers.length === 0)
    return <p style={styles.empty}>No subscribers yet</p>;

  return (
    <div style={styles.list}>
      {subscribers.map((sub) => (
        <div key={sub.uri} style={styles.item}>
          <span style={styles.did}>{sub.value.subscriberDid}</span>
          <button
            style={styles.revokeBtn}
            onClick={() => handleRevoke(sub.value.subscriberDid)}
          >
            Revoke
          </button>
        </div>
      ))}
    </div>
  );
}
