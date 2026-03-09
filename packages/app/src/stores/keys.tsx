import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useAuth } from "./auth";
import {
  generateIdentityKeypair,
  type KeyPair,
} from "./crypto-bridge";

const STORAGE_PREFIX = "at-inner-circle";

interface EpochKeyCache {
  [epochUri: string]: string; // epochUri -> content key (b64)
}

interface KeysState {
  identityKeypair: KeyPair | null;
  epochKeys: EpochKeyCache;
  loading: boolean;
  ensureIdentityKeypair: () => Promise<KeyPair>;
  cacheEpochKey: (epochUri: string, key: string) => void;
  getEpochKey: (epochUri: string) => string | null;
}

const KeysContext = createContext<KeysState | null>(null);

function storageKey(did: string, suffix: string): string {
  return `${STORAGE_PREFIX}:${did}:${suffix}`;
}

export function KeysProvider({ children }: { children: React.ReactNode }) {
  const { did } = useAuth();
  const [identityKeypair, setIdentityKeypair] = useState<KeyPair | null>(null);
  const [epochKeys, setEpochKeys] = useState<EpochKeyCache>({});
  const [loading, setLoading] = useState(true);

  // Load from localStorage on mount
  useEffect(() => {
    if (!did) return;
    try {
      const stored = localStorage.getItem(storageKey(did, "identity"));
      if (stored) setIdentityKeypair(JSON.parse(stored));

      const storedEpochs = localStorage.getItem(storageKey(did, "epochs"));
      if (storedEpochs) setEpochKeys(JSON.parse(storedEpochs));
    } catch {
      // Corrupted storage, will regenerate
    }
    setLoading(false);
  }, [did]);

  const ensureIdentityKeypair = useCallback(async (): Promise<KeyPair> => {
    if (identityKeypair) return identityKeypair;

    const kp = await generateIdentityKeypair();
    setIdentityKeypair(kp);
    if (did) {
      localStorage.setItem(storageKey(did, "identity"), JSON.stringify(kp));
    }
    return kp;
  }, [identityKeypair, did]);

  const cacheEpochKey = useCallback(
    (epochUri: string, key: string) => {
      setEpochKeys((prev) => {
        const next = { ...prev, [epochUri]: key };
        if (did) {
          localStorage.setItem(storageKey(did, "epochs"), JSON.stringify(next));
        }
        return next;
      });
    },
    [did]
  );

  const getEpochKey = useCallback(
    (epochUri: string): string | null => {
      return epochKeys[epochUri] ?? null;
    },
    [epochKeys]
  );

  return (
    <KeysContext.Provider
      value={{
        identityKeypair,
        epochKeys,
        loading,
        ensureIdentityKeypair,
        cacheEpochKey,
        getEpochKey,
      }}
    >
      {children}
    </KeysContext.Provider>
  );
}

export function useKeys(): KeysState {
  const ctx = useContext(KeysContext);
  if (!ctx) throw new Error("useKeys must be used within KeysProvider");
  return ctx;
}
