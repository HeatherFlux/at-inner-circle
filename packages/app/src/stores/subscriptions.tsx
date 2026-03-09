import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useAuth } from "./auth";

const STORAGE_PREFIX = "at-inner-circle";

export interface Subscription {
  broadcasterDid: string;
  broadcasterHandle?: string;
  addedAt: string;
}

interface SubscriptionsState {
  subscriptions: Subscription[];
  addSubscription: (sub: Subscription) => void;
  removeSubscription: (broadcasterDid: string) => void;
}

const SubscriptionsContext = createContext<SubscriptionsState | null>(null);

function storageKey(did: string): string {
  return `${STORAGE_PREFIX}:${did}:subscriptions`;
}

export function SubscriptionsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { did } = useAuth();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);

  useEffect(() => {
    if (!did) return;
    try {
      const stored = localStorage.getItem(storageKey(did));
      if (stored) setSubscriptions(JSON.parse(stored));
    } catch {
      // Corrupted
    }
  }, [did]);

  const persist = useCallback(
    (subs: Subscription[]) => {
      if (did) {
        localStorage.setItem(storageKey(did), JSON.stringify(subs));
      }
    },
    [did]
  );

  const addSubscription = useCallback(
    (sub: Subscription) => {
      setSubscriptions((prev) => {
        if (prev.some((s) => s.broadcasterDid === sub.broadcasterDid))
          return prev;
        const next = [...prev, sub];
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const removeSubscription = useCallback(
    (broadcasterDid: string) => {
      setSubscriptions((prev) => {
        const next = prev.filter((s) => s.broadcasterDid !== broadcasterDid);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  return (
    <SubscriptionsContext.Provider
      value={{ subscriptions, addSubscription, removeSubscription }}
    >
      {children}
    </SubscriptionsContext.Provider>
  );
}

export function useSubscriptions(): SubscriptionsState {
  const ctx = useContext(SubscriptionsContext);
  if (!ctx)
    throw new Error(
      "useSubscriptions must be used within SubscriptionsProvider"
    );
  return ctx;
}
