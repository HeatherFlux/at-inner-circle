import { Agent } from "@atproto/api";
import type {
  EncryptionKeyRecord,
  EpochRecord,
  EncryptedPostRecord,
  SubscriberKeyRecord,
  SubscriptionRequestRecord,
  RecordRef,
  ListRecordsResponse,
} from "./types";

function didToRkey(did: string): string {
  return did.split(":").pop()!;
}

function generateTid(): string {
  const now = BigInt(Date.now()) * 1000n;
  const clockId = BigInt(Math.floor(Math.random() * 1024));
  const tid = (now << 10n) | clockId;
  return tid.toString(32).padStart(13, "2");
}

// --- Encryption Key ---

export async function publishEncryptionKey(
  agent: Agent,
  publicKey: string
): Promise<RecordRef> {
  const record: EncryptionKeyRecord = {
    $type: "app.innercircle.keys",
    publicKey,
    createdAt: new Date().toISOString(),
  };

  const response = await agent.com.atproto.repo.putRecord({
    repo: agent.assertDid,
    collection: "app.innercircle.keys",
    rkey: "self",
    record,
  });

  return { uri: response.data.uri, cid: response.data.cid };
}

export async function getEncryptionKey(
  agent: Agent,
  did: string
): Promise<EncryptionKeyRecord | null> {
  try {
    const response = await agent.com.atproto.repo.getRecord({
      repo: did,
      collection: "app.innercircle.keys",
      rkey: "self",
    });
    return response.data.value as EncryptionKeyRecord;
  } catch {
    return null;
  }
}

// --- Epochs ---

export async function createEpoch(
  agent: Agent,
  generation: number,
  broadcasterPublicKey: string
): Promise<RecordRef> {
  const rkey = generateTid();
  const record: EpochRecord = {
    $type: "app.innercircle.broadcast.epoch",
    generation,
    broadcasterPublicKey,
    createdAt: new Date().toISOString(),
  };

  const response = await agent.com.atproto.repo.putRecord({
    repo: agent.assertDid,
    collection: "app.innercircle.broadcast.epoch",
    rkey,
    record,
  });

  return { uri: response.data.uri, cid: response.data.cid };
}

export async function listEpochs(
  agent: Agent,
  did: string
): Promise<ListRecordsResponse<EpochRecord>> {
  const response = await agent.com.atproto.repo.listRecords({
    repo: did,
    collection: "app.innercircle.broadcast.epoch",
    limit: 100,
    reverse: true,
  });

  return {
    records: response.data.records.map((r) => ({
      uri: r.uri,
      cid: r.cid,
      value: r.value as EpochRecord,
    })),
    cursor: response.data.cursor,
  };
}

export async function getLatestEpoch(
  agent: Agent,
  did: string
): Promise<{ uri: string; cid: string; value: EpochRecord } | null> {
  const epochs = await listEpochs(agent, did);
  if (epochs.records.length === 0) return null;

  return epochs.records.reduce((latest, current) =>
    current.value.generation > latest.value.generation ? current : latest
  );
}

// --- Encrypted Posts ---

export async function createEncryptedPost(
  agent: Agent,
  ciphertext: string,
  nonce: string,
  epochUri: string
): Promise<RecordRef> {
  const rkey = generateTid();
  const record: EncryptedPostRecord = {
    $type: "app.innercircle.broadcast.post",
    ciphertext,
    nonce,
    epochUri,
    createdAt: new Date().toISOString(),
  };

  const response = await agent.com.atproto.repo.putRecord({
    repo: agent.assertDid,
    collection: "app.innercircle.broadcast.post",
    rkey,
    record,
  });

  return { uri: response.data.uri, cid: response.data.cid };
}

export async function listEncryptedPosts(
  agent: Agent,
  did: string,
  cursor?: string
): Promise<ListRecordsResponse<EncryptedPostRecord>> {
  const response = await agent.com.atproto.repo.listRecords({
    repo: did,
    collection: "app.innercircle.broadcast.post",
    limit: 50,
    reverse: true,
    cursor,
  });

  return {
    records: response.data.records.map((r) => ({
      uri: r.uri,
      cid: r.cid,
      value: r.value as EncryptedPostRecord,
    })),
    cursor: response.data.cursor,
  };
}

// --- Subscriber Keys ---

export async function publishWrappedKey(
  agent: Agent,
  subscriberDid: string,
  wrappedKey: string,
  nonce: string,
  epochUri: string
): Promise<RecordRef> {
  const rkey = didToRkey(subscriberDid);
  const record: SubscriberKeyRecord = {
    $type: "app.innercircle.broadcast.subscriberKey",
    subscriberDid,
    wrappedKey,
    nonce,
    epochUri,
    createdAt: new Date().toISOString(),
  };

  const response = await agent.com.atproto.repo.putRecord({
    repo: agent.assertDid,
    collection: "app.innercircle.broadcast.subscriberKey",
    rkey,
    record,
  });

  return { uri: response.data.uri, cid: response.data.cid };
}

export async function getMyWrappedKey(
  agent: Agent,
  broadcasterDid: string,
  myDid: string
): Promise<SubscriberKeyRecord | null> {
  try {
    const rkey = didToRkey(myDid);
    const response = await agent.com.atproto.repo.getRecord({
      repo: broadcasterDid,
      collection: "app.innercircle.broadcast.subscriberKey",
      rkey,
    });
    return response.data.value as SubscriberKeyRecord;
  } catch {
    return null;
  }
}

export async function listSubscriberKeys(
  agent: Agent,
  did: string
): Promise<ListRecordsResponse<SubscriberKeyRecord>> {
  const response = await agent.com.atproto.repo.listRecords({
    repo: did,
    collection: "app.innercircle.broadcast.subscriberKey",
    limit: 100,
  });

  return {
    records: response.data.records.map((r) => ({
      uri: r.uri,
      cid: r.cid,
      value: r.value as SubscriberKeyRecord,
    })),
    cursor: response.data.cursor,
  };
}

export async function deleteSubscriberKey(
  agent: Agent,
  subscriberDid: string
): Promise<void> {
  const rkey = didToRkey(subscriberDid);
  await agent.com.atproto.repo.deleteRecord({
    repo: agent.assertDid,
    collection: "app.innercircle.broadcast.subscriberKey",
    rkey,
  });
}

// --- Subscription Requests ---

export async function createSubscriptionRequest(
  agent: Agent,
  broadcasterDid: string,
  subscriberPublicKey: string
): Promise<RecordRef> {
  const rkey = didToRkey(broadcasterDid);
  const record: SubscriptionRequestRecord = {
    $type: "app.innercircle.subscription.request",
    broadcasterDid,
    subscriberPublicKey,
    createdAt: new Date().toISOString(),
  };

  const response = await agent.com.atproto.repo.putRecord({
    repo: agent.assertDid,
    collection: "app.innercircle.subscription.request",
    rkey,
    record,
  });

  return { uri: response.data.uri, cid: response.data.cid };
}

export async function listSubscriptionRequests(
  agent: Agent,
  did: string
): Promise<ListRecordsResponse<SubscriptionRequestRecord>> {
  const response = await agent.com.atproto.repo.listRecords({
    repo: did,
    collection: "app.innercircle.subscription.request",
    limit: 100,
  });

  return {
    records: response.data.records.map((r) => ({
      uri: r.uri,
      cid: r.cid,
      value: r.value as SubscriptionRequestRecord,
    })),
    cursor: response.data.cursor,
  };
}
