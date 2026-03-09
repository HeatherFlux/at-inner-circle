use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use wasm_bindgen::prelude::*;

use crate::error::CryptoError;

#[wasm_bindgen]
pub fn encrypt_post(epoch_key_b64: &str, plaintext: &str) -> Result<JsValue, CryptoError> {
    let key_bytes = B64
        .decode(epoch_key_b64)
        .map_err(|e| CryptoError::Base64DecodeError(e.to_string()))?;

    let cipher =
        Aes256Gcm::new_from_slice(&key_bytes).map_err(|_| CryptoError::InvalidKeyLength)?;

    let mut nonce_bytes = [0u8; 12];
    getrandom::getrandom(&mut nonce_bytes).expect("getrandom failed");
    let nonce = Nonce::from_slice(&nonce_bytes);

    let ciphertext = cipher
        .encrypt(nonce, plaintext.as_bytes())
        .map_err(|_| CryptoError::EncryptionFailed)?;

    let result = serde_json::json!({
        "ciphertext": B64.encode(&ciphertext),
        "nonce": B64.encode(nonce_bytes),
    });

    serde_json::to_string(&result)
        .map(|s| JsValue::from_str(&s))
        .map_err(|e| CryptoError::SerializationError(e.to_string()))
}

#[wasm_bindgen]
pub fn decrypt_post(
    epoch_key_b64: &str,
    ciphertext_b64: &str,
    nonce_b64: &str,
) -> Result<String, CryptoError> {
    let key_bytes = B64
        .decode(epoch_key_b64)
        .map_err(|e| CryptoError::Base64DecodeError(e.to_string()))?;
    let ciphertext = B64
        .decode(ciphertext_b64)
        .map_err(|e| CryptoError::Base64DecodeError(e.to_string()))?;
    let nonce_bytes = B64
        .decode(nonce_b64)
        .map_err(|e| CryptoError::Base64DecodeError(e.to_string()))?;

    let cipher =
        Aes256Gcm::new_from_slice(&key_bytes).map_err(|_| CryptoError::InvalidKeyLength)?;
    let nonce = Nonce::from_slice(&nonce_bytes);

    let plaintext = cipher
        .decrypt(nonce, ciphertext.as_ref())
        .map_err(|_| CryptoError::DecryptionFailed)?;

    String::from_utf8(plaintext).map_err(|e| CryptoError::SerializationError(e.to_string()))
}
