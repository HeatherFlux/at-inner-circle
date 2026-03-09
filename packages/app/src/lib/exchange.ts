import { Agent } from "@atproto/api";
import type { KeyPair } from "../stores/crypto-bridge";
import { unwrapEpochKey } from "../stores/crypto-bridge";
import {
  publishEncryptionKey,
  createSubscriptionRequest,
  getMyWrappedKey,
  getEncryptionKey,
} from "./atproto/records";
import type { EpochRecord } from "./atproto/types";

interface ExchangeResult {
  epochKey: string | null;
  status: "complete" | "pending";
}

export async function performKeyExchange(
  agent: Agent,
  myDid: string,
  myKeypair: KeyPair,
  broadcasterDid: string,
  epochUri: string
): Promise<ExchangeResult> {
  // 1. Ensure our encryption key is published
  await publishEncryptionKey(agent, myKeypair.public_key);

  // 2. Write subscription request to our repo
  await createSubscriptionRequest(agent, broadcasterDid, myKeypair.public_key);

  // 3. Check if broadcaster has already wrapped a key for us
  const wrappedKey = await getMyWrappedKey(agent, broadcasterDid, myDid);

  if (wrappedKey && wrappedKey.epochUri === epochUri) {
    // Get broadcaster's public key from the epoch record
    const epochResponse = await agent.com.atproto.repo.getRecord({
      repo: broadcasterDid,
      collection: "app.innercircle.broadcast.epoch",
      rkey: epochUri.split("/").pop()!,
    });
    const epoch = epochResponse.data.value as EpochRecord;

    // Unwrap the epoch key
    const epochKey = await unwrapEpochKey(
      myKeypair.secret_key,
      epoch.broadcasterPublicKey,
      wrappedKey.wrappedKey,
      wrappedKey.nonce
    );

    return { epochKey, status: "complete" };
  }

  // 4. Key not yet available — poll for it
  const epochKey = await pollForWrappedKey(
    agent,
    myDid,
    myKeypair,
    broadcasterDid,
    epochUri,
    5, // max attempts
    3000 // interval ms
  );

  return {
    epochKey,
    status: epochKey ? "complete" : "pending",
  };
}

async function pollForWrappedKey(
  agent: Agent,
  myDid: string,
  myKeypair: KeyPair,
  broadcasterDid: string,
  epochUri: string,
  maxAttempts: number,
  intervalMs: number
): Promise<string | null> {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((resolve) => setTimeout(resolve, intervalMs));

    const wrappedKey = await getMyWrappedKey(agent, broadcasterDid, myDid);
    if (wrappedKey && wrappedKey.epochUri === epochUri) {
      // Get broadcaster's public key
      const epochResponse = await agent.com.atproto.repo.getRecord({
        repo: broadcasterDid,
        collection: "app.innercircle.broadcast.epoch",
        rkey: epochUri.split("/").pop()!,
      });
      const epoch = epochResponse.data.value as EpochRecord;

      return unwrapEpochKey(
        myKeypair.secret_key,
        epoch.broadcasterPublicKey,
        wrappedKey.wrappedKey,
        wrappedKey.nonce
      );
    }
  }

  return null;
}

export async function approveSubscriber(
  agent: Agent,
  myDid: string,
  myKeypair: KeyPair,
  subscriberDid: string,
  epochUri: string,
  epochKey: string
): Promise<void> {
  const { wrapEpochKey } = await import("../stores/crypto-bridge");
  const { publishWrappedKey } = await import("./atproto/records");

  // Get subscriber's encryption public key
  const subKey = await getEncryptionKey(agent, subscriberDid);
  if (!subKey) {
    throw new Error(`Subscriber ${subscriberDid} has no encryption key published`);
  }

  // Wrap epoch key for subscriber
  const wrapped = await wrapEpochKey(
    myKeypair.secret_key,
    subKey.publicKey,
    epochKey
  );

  // Publish wrapped key to our repo
  await publishWrappedKey(
    agent,
    subscriberDid,
    wrapped.wrapped_key,
    wrapped.nonce,
    epochUri
  );
}
