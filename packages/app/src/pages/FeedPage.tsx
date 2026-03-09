import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../stores/auth";
import { useSubscriptions } from "../stores/subscriptions";
import { useKeys } from "../stores/keys";
import { listEncryptedPosts } from "../lib/atproto/records";
import EncryptedPost from "../components/EncryptedPost";
import type { EncryptedPostRecord } from "../lib/atproto/types";
import { useJetstream } from "../hooks/useJetstream";

interface FeedItem {
  uri: string;
  cid: string;
  broadcasterDid: string;
  value: EncryptedPostRecord;
}

const styles = {
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "24px",
  },
  title: {
    fontSize: "24px",
    fontWeight: 700,
    color: "#e0e0e0",
  },
  refreshBtn: {
    padding: "8px 16px",
    borderRadius: "8px",
    border: "1px solid #333",
    background: "transparent",
    color: "#888",
    cursor: "pointer",
    fontSize: "13px",
  },
  empty: {
    textAlign: "center" as const,
    color: "#555",
    padding: "48px 0",
    fontSize: "15px",
    lineHeight: 1.6,
  },
  liveIndicator: {
    display: "inline-block",
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    background: "#22c55e",
    marginRight: "8px",
  },
};

export default function FeedPage() {
  const { agent, did } = useAuth();
  const { subscriptions } = useSubscriptions();
  const { getEpochKey } = useKeys();
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Include own DID to see own posts
  const allDids = [
    ...(did ? [did] : []),
    ...subscriptions.map((s) => s.broadcasterDid),
  ];
  const uniqueDids = [...new Set(allDids)];

  const loadFeed = useCallback(async () => {
    if (!agent || uniqueDids.length === 0) return;
    setLoading(true);
    try {
      const results = await Promise.all(
        uniqueDids.map(async (broadcasterDid) => {
          const posts = await listEncryptedPosts(agent, broadcasterDid);
          return posts.records.map((r) => ({
            ...r,
            broadcasterDid,
          }));
        })
      );

      const allPosts = results
        .flat()
        .sort(
          (a, b) =>
            new Date(b.value.createdAt).getTime() -
            new Date(a.value.createdAt).getTime()
        );

      setFeed(allPosts);
    } catch {
      // Failed to load
    } finally {
      setLoading(false);
    }
  }, [agent, uniqueDids.join(",")]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  // Real-time updates via Jetstream
  const broadcasterDids = subscriptions.map((s) => s.broadcasterDid);
  useJetstream({
    wantedCollections: ["app.innercircle.broadcast.post"],
    wantedDids: broadcasterDids.length > 0 ? broadcasterDids : undefined,
    onEvent: useCallback(
      (event: unknown) => {
        const evt = event as {
          kind: string;
          commit?: { operation: string; collection: string };
          did: string;
        };
        if (
          evt.kind === "commit" &&
          evt.commit?.operation === "create" &&
          evt.commit?.collection === "app.innercircle.broadcast.post"
        ) {
          // Reload feed on new post
          loadFeed();
        }
      },
      [loadFeed]
    ),
    enabled: broadcasterDids.length > 0,
  });

  if (uniqueDids.length === 0) {
    return (
      <div>
        <h2 style={styles.title}>Feed</h2>
        <div style={styles.empty}>
          <p>No subscriptions yet.</p>
          <p>Go to the Share tab to scan a broadcaster's QR code.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={styles.header}>
        <h2 style={styles.title}>
          {broadcasterDids.length > 0 && <span style={styles.liveIndicator} />}
          Feed
        </h2>
        <button style={styles.refreshBtn} onClick={loadFeed} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>
      {feed.length === 0 && !loading ? (
        <div style={styles.empty}>No posts yet</div>
      ) : (
        feed.map((item) => (
          <EncryptedPost
            key={item.uri}
            post={item.value}
            uri={item.uri}
            broadcasterDid={item.broadcasterDid}
          />
        ))
      )}
    </div>
  );
}
