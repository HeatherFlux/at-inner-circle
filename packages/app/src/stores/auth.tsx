import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { Agent } from "@atproto/api";
import {
  login as oauthLogin,
  restoreSession,
  handleOAuthCallback,
  logout as oauthLogout,
} from "../lib/atproto/client";

interface AuthState {
  agent: Agent | null;
  did: string | null;
  handle: string | null;
  loading: boolean;
  error: string | null;
  login: (handle: string) => Promise<void>;
  processCallback: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [agent, setAgent] = useState<Agent | null>(null);
  const [did, setDid] = useState<string | null>(null);
  const [handle, setHandle] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    restoreSession()
      .then((result) => {
        if (result) {
          setAgent(result.agent);
          setDid(result.did);
          // Resolve handle from DID
          result.agent
            .getProfile({ actor: result.did })
            .then((profile) => setHandle(profile.data.handle))
            .catch(() => setHandle(result.did));
        }
      })
      .catch(() => {
        // No stored session
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (handleInput: string) => {
    setError(null);
    setLoading(true);
    try {
      await oauthLogin(handleInput);
      // Redirect will happen, so we stay loading
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setLoading(false);
    }
  }, []);

  const processCallback = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await handleOAuthCallback();
      setAgent(result.agent);
      setDid(result.did);
      try {
        const profile = await result.agent.getProfile({ actor: result.did });
        setHandle(profile.data.handle);
      } catch {
        setHandle(result.did);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "OAuth callback failed");
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await oauthLogout();
    setAgent(null);
    setDid(null);
    setHandle(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ agent, did, handle, loading, error, login, processCallback, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
