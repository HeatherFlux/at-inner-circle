import React from "react";
import PostComposer from "../components/PostComposer";

export default function ComposePage() {
  return (
    <div>
      <h2
        style={{
          fontSize: "24px",
          fontWeight: 700,
          color: "#e0e0e0",
          marginBottom: "24px",
        }}
      >
        Compose
      </h2>
      <p
        style={{
          color: "#666",
          fontSize: "14px",
          marginBottom: "16px",
          lineHeight: 1.6,
        }}
      >
        Write a message for your inner circle. It will be encrypted with your
        current epoch key — only subscribers with the key can read it.
      </p>
      <PostComposer />
    </div>
  );
}
