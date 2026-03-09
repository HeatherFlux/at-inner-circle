export interface EncryptionKeyRecord {
  $type: "app.innercircle.keys";
  publicKey: string;
  createdAt: string;
}

export interface EpochRecord {
  $type: "app.innercircle.broadcast.epoch";
  generation: number;
  broadcasterPublicKey: string;
  createdAt: string;
}

export interface EncryptedPostRecord {
  $type: "app.innercircle.broadcast.post";
  ciphertext: string;
  nonce: string;
  epochUri: string;
  createdAt: string;
}

export interface SubscriberKeyRecord {
  $type: "app.innercircle.broadcast.subscriberKey";
  subscriberDid: string;
  wrappedKey: string;
  nonce: string;
  epochUri: string;
  createdAt: string;
}

export interface SubscriptionRequestRecord {
  $type: "app.innercircle.subscription.request";
  broadcasterDid: string;
  subscriberPublicKey: string;
  createdAt: string;
}

export interface RecordRef {
  uri: string;
  cid: string;
}

export interface ListRecordsResponse<T> {
  records: Array<{
    uri: string;
    cid: string;
    value: T;
  }>;
  cursor?: string;
}
