import crypto from "crypto";

/**
 * AES-256-GCM encryption for secrets at rest (GitHub tokens, webhook secrets,
 * Slack webhook URLs).
 *
 * Lives in the inngest package (which only depends on the database) so it can
 * be shared by both Inngest workflow functions and the API layer without a
 * circular dependency. The API package re-exports these for convenience.
 *
 * Stored format:  v1:<iv_b64>:<authTag_b64>:<ciphertext_b64>
 */

const ALGORITHM = "aes-256-gcm";
const VERSION = "v1";
const IV_LENGTH = 12; // 96-bit nonce recommended for GCM

/**
 * Raised when a stored secret cannot be decrypted with the current key.
 *
 * Node's underlying message for a failed GCM auth-tag check is
 * "Unsupported state or unable to authenticate data", which is meaningless to a
 * user and, worse, was leaking straight into the UI. In practice this always
 * means the ciphertext was written under a different ENCRYPTION_KEY (the key was
 * rotated or regenerated) or the stored value was truncated. The plaintext is
 * unrecoverable, so every call site should treat it as "this secret is gone,
 * ask the user to reconnect" rather than as a transient failure.
 */
export class SecretDecryptionError extends Error {
  readonly cause?: unknown;

  constructor(cause?: unknown) {
    super(
      "Stored secret could not be decrypted. It was encrypted with a different ENCRYPTION_KEY than the one currently configured, so the value is unrecoverable and the secret must be re-entered or reconnected."
    );
    this.name = "SecretDecryptionError";
    this.cause = cause;
  }
}

function getKey(): Buffer {
  const secret = process.env.ENCRYPTION_KEY;
  if (!secret || secret.length < 16) {
    throw new Error(
      "ENCRYPTION_KEY environment variable is required (min 16 chars) for encrypting secrets at rest."
    );
  }
  return crypto.createHash("sha256").update(secret).digest();
}

/** Encrypt a plaintext string. Returns a self-describing token string. */
export function encryptSecret(plaintext: string): string {
  const key = getKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return [
    VERSION,
    iv.toString("base64"),
    authTag.toString("base64"),
    encrypted.toString("base64"),
  ].join(":");
}

/**
 * Decrypt a token string produced by encryptSecret.
 * Falls back to returning the input unchanged if it isn't in the versioned
 * format (supports legacy plaintext rows during migration).
 */
export function decryptSecret(token: string): string {
  if (!token.startsWith(`${VERSION}:`)) {
    return token;
  }

  const parts = token.split(":");
  if (parts.length !== 4) {
    throw new Error("Malformed encrypted secret.");
  }

  const [, ivB64, tagB64, dataB64] = parts;
  const key = getKey();

  try {
    const iv = Buffer.from(ivB64, "base64");
    const authTag = Buffer.from(tagB64, "base64");
    const encrypted = Buffer.from(dataB64, "base64");

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch (err) {
    // Normalized so call sites can distinguish "key rotated / value corrupt"
    // from a genuine bug, and never surface Node's opaque GCM message.
    throw new SecretDecryptionError(err);
  }
}

/** Whether a value appears to already be encrypted by this module. */
export function isEncrypted(value: string | null | undefined): boolean {
  return !!value && value.startsWith(`${VERSION}:`);
}
