import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;

type Envelope<T> = { value: T; expiresAt: number };

const keyFrom = (secret: string) =>
  Buffer.from(hkdfSync("sha256", secret, "", "aparta-web-session", 32));

export function seal<T>(value: T, secret: string, expiresAt: number): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, keyFrom(secret), iv);
  const envelope: Envelope<T> = { value, expiresAt };
  const sealed = Buffer.concat([
    cipher.update(JSON.stringify(envelope), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString("base64url");
}

export function unseal<T>(
  token: string,
  secret: string,
  now: number,
): T | undefined {
  const bytes = Buffer.from(token, "base64url");
  if (bytes.length <= IV_BYTES + TAG_BYTES) return undefined;
  try {
    const decipher = createDecipheriv(
      ALGORITHM,
      keyFrom(secret),
      bytes.subarray(0, IV_BYTES),
      { authTagLength: TAG_BYTES },
    );
    decipher.setAuthTag(bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    const text = Buffer.concat([
      decipher.update(bytes.subarray(IV_BYTES + TAG_BYTES)),
      decipher.final(),
    ]).toString("utf8");
    const envelope = JSON.parse(text) as Envelope<T>;
    return envelope.expiresAt > now ? envelope.value : undefined;
  } catch {
    return undefined;
  }
}
