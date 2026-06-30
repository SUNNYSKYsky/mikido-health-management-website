// Cloudflare Turnstile 服务端校验（未配置 secret 时跳过，仍保留限流/蜜罐）
export async function verifyTurnstile(token: string | undefined, ip?: string): Promise<boolean> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
  if (!secret) return true; // 未配置：不阻断，但函数仍执行限流/蜜罐
  if (!token) return false;
  const form = new FormData(); form.set("secret", secret); form.set("response", token); if (ip) form.set("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method:"POST", body: form });
  const j = await r.json().catch(() => ({ success:false }));
  return !!j.success;
}
