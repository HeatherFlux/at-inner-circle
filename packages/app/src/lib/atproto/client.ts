import { BrowserOAuthClient } from "@atproto/oauth-client-browser";
import { Agent } from "@atproto/api";

let oauthClient: BrowserOAuthClient | null = null;

function getClientId(): string {
  if (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
  ) {
    const redirectUri = `http://localhost:${window.location.port}/oauth/callback`;
    return `http://localhost?redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent("atproto transition:generic")}`;
  }
  return `${window.location.origin}/client-metadata.json`;
}

export async function getOAuthClient(): Promise<BrowserOAuthClient> {
  if (oauthClient) return oauthClient;

  oauthClient = await BrowserOAuthClient.load({
    clientId: getClientId(),
    handleResolver: "https://bsky.social",
  });

  return oauthClient;
}

export async function login(handle: string): Promise<void> {
  const client = await getOAuthClient();
  await client.signIn(handle, {
    signal: new AbortController().signal,
  });
}

export async function restoreSession(): Promise<{
  agent: Agent;
  did: string;
} | null> {
  const client = await getOAuthClient();
  const result = await client.init();

  if (result?.session) {
    const agent = new Agent(result.session);
    return { agent, did: result.session.did };
  }
  return null;
}

export async function handleOAuthCallback(): Promise<{
  agent: Agent;
  did: string;
}> {
  const client = await getOAuthClient();
  const params = new URLSearchParams(window.location.search);
  const result = await client.callback(params);
  const agent = new Agent(result.session);
  return { agent, did: result.session.did };
}

export async function logout(): Promise<void> {
  oauthClient = null;
  // Clear stored session data
  const keys = Object.keys(localStorage);
  for (const key of keys) {
    if (key.startsWith("atproto-oauth")) {
      localStorage.removeItem(key);
    }
  }
}
