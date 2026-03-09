use std::fmt;
use wasm_bindgen::prelude::*;

#[derive(Debug)]
pub enum CryptoError {
    InvalidKeyLength,
    EncryptionFailed,
    DecryptionFailed,
    Base64DecodeError(String),
    SerializationError(String),
}

impl fmt::Display for CryptoError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            CryptoError::InvalidKeyLength => write!(f, "Invalid key length"),
            CryptoError::EncryptionFailed => write!(f, "Encryption failed"),
            CryptoError::DecryptionFailed => write!(f, "Decryption failed"),
            CryptoError::Base64DecodeError(e) => write!(f, "Base64 decode error: {}", e),
            CryptoError::SerializationError(e) => write!(f, "Serialization error: {}", e),
        }
    }
}

impl From<CryptoError> for JsValue {
    fn from(err: CryptoError) -> JsValue {
        JsValue::from_str(&err.to_string())
    }
}
