use wasm_bindgen_test::*;

wasm_bindgen_test_configure!(run_in_browser);

use at_inner_circle_crypto::*;

#[wasm_bindgen_test]
fn test_smoke() {
    let result = crypto_smoke_test();
    assert_eq!(result, "at-inner-circle crypto initialized");
}

#[wasm_bindgen_test]
fn test_generate_keypair() {
    let result = generate_identity_keypair().unwrap();
    let json: serde_json::Value =
        serde_json::from_str(&result.as_string().unwrap()).unwrap();
    assert!(json["secret_key"].is_string());
    assert!(json["public_key"].is_string());
}

#[wasm_bindgen_test]
fn test_generate_epoch_key() {
    let key = generate_epoch_content_key();
    let decoded = base64::engine::general_purpose::STANDARD
        .decode(&key)
        .unwrap();
    assert_eq!(decoded.len(), 32);
}

#[wasm_bindgen_test]
fn test_encrypt_decrypt_roundtrip() {
    let key = generate_epoch_content_key();
    let plaintext = "Hello, Inner Circle!";

    let encrypted = encrypt_post(&key, plaintext).unwrap();
    let enc_json: serde_json::Value =
        serde_json::from_str(&encrypted.as_string().unwrap()).unwrap();

    let ciphertext = enc_json["ciphertext"].as_str().unwrap();
    let nonce = enc_json["nonce"].as_str().unwrap();

    let decrypted = decrypt_post(&key, ciphertext, nonce).unwrap();
    assert_eq!(decrypted, plaintext);
}

#[wasm_bindgen_test]
fn test_wrap_unwrap_roundtrip() {
    let broadcaster_kp = generate_identity_keypair().unwrap();
    let broadcaster: serde_json::Value =
        serde_json::from_str(&broadcaster_kp.as_string().unwrap()).unwrap();

    let subscriber_kp = generate_identity_keypair().unwrap();
    let subscriber: serde_json::Value =
        serde_json::from_str(&subscriber_kp.as_string().unwrap()).unwrap();

    let epoch_key = generate_epoch_content_key();

    let wrapped = wrap_epoch_key(
        broadcaster["secret_key"].as_str().unwrap(),
        subscriber["public_key"].as_str().unwrap(),
        &epoch_key,
    )
    .unwrap();
    let wrap_json: serde_json::Value =
        serde_json::from_str(&wrapped.as_string().unwrap()).unwrap();

    let unwrapped = unwrap_epoch_key(
        subscriber["secret_key"].as_str().unwrap(),
        broadcaster["public_key"].as_str().unwrap(),
        wrap_json["wrapped_key"].as_str().unwrap(),
        wrap_json["nonce"].as_str().unwrap(),
    )
    .unwrap();

    assert_eq!(unwrapped, epoch_key);
}

#[wasm_bindgen_test]
fn test_wrong_key_fails_decrypt() {
    let key1 = generate_epoch_content_key();
    let key2 = generate_epoch_content_key();

    let encrypted = encrypt_post(&key1, "secret message").unwrap();
    let enc_json: serde_json::Value =
        serde_json::from_str(&encrypted.as_string().unwrap()).unwrap();

    let result = decrypt_post(
        &key2,
        enc_json["ciphertext"].as_str().unwrap(),
        enc_json["nonce"].as_str().unwrap(),
    );

    assert!(result.is_err());
}

use base64::Engine;
