use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use hkdf::Hkdf;
use sha2::Sha256;
use wasm_bindgen::prelude::*;
use x25519_dalek::{PublicKey, StaticSecret};

use crate::error::CryptoError;

const HKDF_INFO: &[u8] = b"at-inner-circle-v1";

fn derive_shared_key(secret_key_b64: &str, public_key_b64: &str) -> Result<[u8; 32], CryptoError> {
    let sk_bytes: [u8; 32] = B64
        .decode(secret_key_b64)
        .map_err(|e| CryptoError::Base64DecodeError(e.to_string()))?
        .try_into()
        .map_err(|_| CryptoError::InvalidKeyLength)?;

    let pk_bytes: [u8; 32] = B64
        .decode(public_key_b64)
        .map_err(|e| CryptoError::Base64DecodeError(e.to_string()))?
        .try_into()
        .map_err(|_| CryptoError::InvalidKeyLength)?;

    let secret = StaticSecret::from(sk_bytes);
    let public = PublicKey::from(pk_bytes);
    let shared_secret = secret.diffie_hellman(&public);

    let hkdf = Hkdf::<Sha256>::new(None, shared_secret.as_bytes());
    let mut derived = [0u8; 32];
    hkdf.expand(HKDF_INFO, &mut derived)
        .map_err(|_| CryptoError::EncryptionFailed)?;

    Ok(derived)
}

#[wasm_bindgen]
pub fn wrap_epoch_key(
    broadcaster_sk_b64: &str,
    subscriber_pk_b64: &str,
    epoch_key_b64: &str,
) -> Result<JsValue, CryptoError> {
    let derived_key = derive_shared_key(broadcaster_sk_b64, subscriber_pk_b64)?;
    let epoch_key_bytes = B64
        .decode(epoch_key_b64)
        .map_err(|e| CryptoError::Base64DecodeError(e.to_string()))?;

    let cipher =
        Aes256Gcm::new_from_slice(&derived_key).map_err(|_| CryptoError::InvalidKeyLength)?;

    let mut nonce_bytes = [0u8; 12];
    getrandom::getrandom(&mut nonce_bytes).expect("getrandom failed");
    let nonce = Nonce::from_slice(&nonce_bytes);

    let wrapped = cipher
        .encrypt(nonce, epoch_key_bytes.as_ref())
        .map_err(|_| CryptoError::EncryptionFailed)?;

    let result = serde_json::json!({
        "wrapped_key": B64.encode(&wrapped),
        "nonce": B64.encode(nonce_bytes),
    });

    serde_json::to_string(&result)
        .map(|s| JsValue::from_str(&s))
        .map_err(|e| CryptoError::SerializationError(e.to_string()))
}

#[wasm_bindgen]
pub fn unwrap_epoch_key(
    subscriber_sk_b64: &str,
    broadcaster_pk_b64: &str,
    wrapped_key_b64: &str,
    nonce_b64: &str,
) -> Result<String, CryptoError> {
    let derived_key = derive_shared_key(subscriber_sk_b64, broadcaster_pk_b64)?;
    let wrapped = B64
        .decode(wrapped_key_b64)
        .map_err(|e| CryptoError::Base64DecodeError(e.to_string()))?;
    let nonce_bytes = B64
        .decode(nonce_b64)
        .map_err(|e| CryptoError::Base64DecodeError(e.to_string()))?;

    let cipher =
        Aes256Gcm::new_from_slice(&derived_key).map_err(|_| CryptoError::InvalidKeyLength)?;
    let nonce = Nonce::from_slice(&nonce_bytes);

    let epoch_key_bytes = cipher
        .decrypt(nonce, wrapped.as_ref())
        .map_err(|_| CryptoError::DecryptionFailed)?;

    Ok(B64.encode(&epoch_key_bytes))
}
