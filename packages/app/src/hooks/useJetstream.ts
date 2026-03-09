import { useEffect, useRef } from "react";
import { JetstreamClient } from "../lib/jetstream";

interface UseJetstreamOptions {
  wantedCollections?: string[];
  wantedDids?: string[];
  onEvent: (event: unknown) => void;
  enabled?: boolean;
}

export function useJetstream({
  wantedCollections,
  wantedDids,
  onEvent,
  enabled = true,
}: UseJetstreamOptions): void {
  const clientRef = useRef<JetstreamClient | null>(null);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!enabled) return;

    const client = new JetstreamClient({
      wantedCollections,
      wantedDids,
      onEvent: (evt) => onEventRef.current(evt),
    });

    client.connect();
    clientRef.current = client;

    return () => {
      client.close();
      clientRef.current = null;
    };
  }, [
    enabled,
    wantedCollections?.join(","),
    wantedDids?.join(","),
  ]);
}
