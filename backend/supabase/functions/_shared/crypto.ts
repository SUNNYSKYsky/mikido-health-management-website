// 应用层 PII 加密：AES-GCM-256 + 每条独立随机 IV；搜索摘要：HMAC-SHA256（不可反推）
function b64ToBytes(b64: string): Uint8Array { return Uint8Array.from(atob(b64), c => c.charCodeAt(0)); }
function bytesToB64(b: Uint8Array): string { return btoa(String.fromCharCode(...b)); }
function envAny(names: string[]): string {
  for (const name of names) {
    const v = Deno.env.get(name);
    if (v) return v;
  }
  return "";
}

export function piiConfigured(): boolean {
  return !!envAny(["PII_ENCRYPTION_KEY","PII_ENC_KEY"]) && !!envAny(["HMAC_SEARCH_KEY","PII_HMAC_KEY"]);
}
export function keyVersion(): number { return parseInt(Deno.env.get("PII_ENC_KEY_VERSION") ?? "1", 10); }

async function aesKey(): Promise<CryptoKey> {
  const raw = b64ToBytes(envAny(["PII_ENCRYPTION_KEY","PII_ENC_KEY"]));
  if (raw.length !== 32) throw { code: "enc_key_invalid", message: "加密密钥未正确配置" };
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
async function hmacKey(): Promise<CryptoKey> {
  const raw = b64ToBytes(envAny(["HMAC_SEARCH_KEY","PII_HMAC_KEY"]));
  if (raw.length < 16) throw { code: "hmac_key_invalid", message: "搜索密钥未正确配置" };
  return crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

export async function encrypt(plain: string | null | undefined): Promise<string | null> {
  if (plain == null || plain === "") return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await aesKey();
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plain)));
  const out = new Uint8Array(iv.length + ct.length); out.set(iv); out.set(ct, iv.length);
  return bytesToB64(out); // iv||ciphertext，base64
}
export async function decrypt(blob: string | null | undefined): Promise<string | null> {
  if (!blob) return null;
  const all = b64ToBytes(blob); const iv = all.slice(0, 12); const ct = all.slice(12);
  const key = await aesKey();
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
  return new TextDecoder().decode(pt);
}
export async function searchHash(value: string | null | undefined): Promise<string | null> {
  if (value == null || value === "") return null;
  const key = await hmacKey();
  const norm = value.trim().toLowerCase();
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(norm)));
  return bytesToB64(sig);
}
// 通用加盐哈希（IP 短期标识，非可逆）
export async function saltedHash(value: string): Promise<string> {
  const salt = Deno.env.get("IP_HASH_SALT") ?? "";
  const sig = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + "|" + value)));
  return bytesToB64(sig);
}
