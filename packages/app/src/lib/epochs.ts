import { Agent } from "@atproto/api";
import type { KeyPair } from "../stores/crypto-bridge";
import {
  generateEpochContentKey,
  wrapEpochKey,
} from "../stores/crypto-bridge";
import {
  createEpoch,
  getLatestEpoch,
  listSubscriberKeys,
  publishWrappedKey,
  getEncryptionKey,
  publishEncryptionKey,
} from "./atproto/records";

interface RotateResult {
  epochUri: string;
  epochKey: string;
  generation: number;
  subscribersWrapped: number;
}

export async function rotateEpoch(
  agent: Agent,
  myDid: string,
  myKeypair: KeyPair,
  excludeDids?: string[]
): Promise<RotateResult> {
  const excludeSet = new Set(excludeDids ?? []);

  // Ensure encryption key is published
  await publishEncryptionKey(agent, myKeypair.public_key);

  // Get current epoch generation
  const currentEpoch = await getLatestEpoch(agent, myDid);
  const newGeneration = currentEpoch
    ? currentEpoch.value.generation + 1
    : 1;

  // Generate new epoch content key
  const newEpochKey = await generateEpochContentKey();

  // Create new epoch record
  const epochRef = await createEpoch(
    agent,
    newGeneration,
    myKeypair.public_key
  );

  // Get current subscribers (from old epoch's subscriber keys)
  const existingKeys = await listSubscriberKeys(agent, myDid);
  const subscriberDids = existingKeys.records
    .map((r) => r.value.subscriberDid)
    .filter((did) => !excludeSet.has(did));

  // Re-wrap new epoch key for each remaining subscriber
  let wrapped = 0;
  for (const subscriberDid of subscriberDids) {
    try {
      const subEncKey = await getEncryptionKey(agent, subscriberDid);
      if (!subEncKey) continue;

      const wrappedKey = await wrapEpochKey(
        myKeypair.secret_key,
        subEncKey.publicKey,
        newEpochKey
      );

      await publishWrappedKey(
        agent,
        subscriberDid,
        wrappedKey.wrapped_key,
        wrappedKey.nonce,
        epochRef.uri
      );

      wrapped++;
    } catch {
      // Skip subscribers we can't wrap for
    }
  }

  return {
    epochUri: epochRef.uri,
    epochKey: newEpochKey,
    generation: newGeneration,
    subscribersWrapped: wrapped,
  };
}
