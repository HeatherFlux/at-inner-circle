use base64::{engine::general_purpose::STANDARD as B64, Engine};
use rand_core::OsRng;
use wasm_bindgen::prelude::*;
use x25519_dalek::{PublicKey, StaticSecret};

use crate::error::CryptoError;

#[wasm_bindgen]
pub fn generate_identity_keypair() -> Result<JsValue, CryptoError> {
    let secret = StaticSecret::random_from_rng(OsRng);
    let public = PublicKey::from(&secret);

    let result = serde_json::json!({
        "secret_key": B64.encode(secret.to_bytes()),
        "public_key": B64.encode(public.to_bytes()),
    });

    serde_json::to_string(&result)
        .map(|s| JsValue::from_str(&s))
        .map_err(|e| CryptoError::SerializationError(e.to_string()))
}

#[wasm_bindgen]
pub fn generate_epoch_content_key() -> String {
    let mut key = [0u8; 32];
    getrandom::getrandom(&mut key).expect("getrandom failed");
    B64.encode(key)
}
