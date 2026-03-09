import init, {
  crypto_smoke_test,
  generate_identity_keypair,
  generate_epoch_content_key,
  wrap_epoch_key,
  unwrap_epoch_key,
  encrypt_post,
  decrypt_post,
} from "../../../crypto/pkg/at_inner_circle_crypto";

let initialized = false;

export async function initCrypto(): Promise<string> {
  if (!initialized) {
    await init();
    initialized = true;
  }
  return crypto_smoke_test();
}

export interface KeyPair {
  secret_key: string;
  public_key: string;
}

export interface EncryptedData {
  ciphertext: string;
  nonce: string;
}

export interface WrappedKeyData {
  wrapped_key: string;
  nonce: string;
}

export async function generateIdentityKeypair(): Promise<KeyPair> {
  await initCrypto();
  const json = generate_identity_keypair() as unknown as string;
  return JSON.parse(json);
}

export async function generateEpochContentKey(): Promise<string> {
  await initCrypto();
  return generate_epoch_content_key();
}

export async function wrapEpochKey(
  broadcasterSk: string,
  subscriberPk: string,
  epochKey: string
): Promise<WrappedKeyData> {
  await initCrypto();
  const json = wrap_epoch_key(
    broadcasterSk,
    subscriberPk,
    epochKey
  ) as unknown as string;
  return JSON.parse(json);
}

export async function unwrapEpochKey(
  subscriberSk: string,
  broadcasterPk: string,
  wrappedKey: string,
  nonce: string
): Promise<string> {
  await initCrypto();
  return unwrap_epoch_key(subscriberSk, broadcasterPk, wrappedKey, nonce);
}

export async function encryptPostContent(
  epochKey: string,
  plaintext: string
): Promise<EncryptedData> {
  await initCrypto();
  const json = encrypt_post(epochKey, plaintext) as unknown as string;
  return JSON.parse(json);
}

export async function decryptPostContent(
  epochKey: string,
  ciphertext: string,
  nonce: string
): Promise<string> {
  await initCrypto();
  return decrypt_post(epochKey, ciphertext, nonce);
}
