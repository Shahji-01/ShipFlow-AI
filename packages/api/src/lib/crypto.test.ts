import { describe, it, expect, beforeEach, afterAll } from "vitest";
import {
  encryptSecret,
  decryptSecret,
  isEncrypted,
  SecretDecryptionError,
} from "./crypto";

const ORIGINAL_KEY = process.env.ENCRYPTION_KEY;

beforeEach(() => {
  process.env.ENCRYPTION_KEY = "key-one-key-one-key-one-key-one";
});

afterAll(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.ENCRYPTION_KEY;
  else process.env.ENCRYPTION_KEY = ORIGINAL_KEY;
});

describe("secret encryption round trip", () => {
  it("decrypts what it encrypted", () => {
    const token = encryptSecret("ghu_secret_token_value");
    expect(isEncrypted(token)).toBe(true);
    expect(token).not.toContain("ghu_secret_token_value");
    expect(decryptSecret(token)).toBe("ghu_secret_token_value");
  });

  it("passes through legacy plaintext values unchanged", () => {
    expect(decryptSecret("plain-legacy-token")).toBe("plain-legacy-token");
  });
});

describe("decryptSecret with a rotated key", () => {
  it("throws SecretDecryptionError instead of Node's opaque GCM message", () => {
    const token = encryptSecret("ghu_secret_token_value");

    // Simulate the key having been regenerated after the secret was stored.
    process.env.ENCRYPTION_KEY = "key-two-key-two-key-two-key-two";

    expect(() => decryptSecret(token)).toThrow(SecretDecryptionError);

    // The raw crypto text used to leak all the way into the UI.
    try {
      decryptSecret(token);
      throw new Error("expected decryptSecret to throw");
    } catch (err) {
      expect(err).toBeInstanceOf(SecretDecryptionError);
      const message = (err as Error).message;
      expect(message).not.toContain("Unsupported state");
      expect(message).toContain("ENCRYPTION_KEY");
    }
  });

  it("throws SecretDecryptionError when the ciphertext is corrupted", () => {
    const token = encryptSecret("ghu_secret_token_value");
    const tampered = `${token.slice(0, -4)}AAAA`;

    expect(() => decryptSecret(tampered)).toThrow(SecretDecryptionError);
  });

  it("still rejects a malformed stored value", () => {
    expect(() => decryptSecret("v1:only:three")).toThrow(
      "Malformed encrypted secret."
    );
  });

  it("requires an encryption key to be configured", () => {
    const token = encryptSecret("value");
    process.env.ENCRYPTION_KEY = "";
    expect(() => decryptSecret(token)).toThrow(/ENCRYPTION_KEY/);
  });
});
