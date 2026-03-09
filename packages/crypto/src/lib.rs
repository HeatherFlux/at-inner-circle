mod encrypt;
mod error;
mod keys;
mod wrap;

pub use encrypt::{decrypt_post, encrypt_post};
pub use error::CryptoError;
pub use keys::{generate_epoch_content_key, generate_identity_keypair};
pub use wrap::{unwrap_epoch_key, wrap_epoch_key};

use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn crypto_smoke_test() -> String {
    "at-inner-circle crypto initialized".to_string()
}
