// CORS：严格 Origin 白名单（生产禁用 *）。注意：CORS 不是防刷/防攻击机制。
export function allowedOrigins(): string[] {
  return (Deno.env.get("ALLOWED_ORIGINS") ?? "")
    .split(",").map((s) => s.trim()).filter(Boolean);
}
export function corsHeaders(origin: string | null): Record<string, string> {
  const list = allowedOrigins();
  const allow = origin && list.includes(origin) ? origin : "";
  const h: Record<string, string> = {
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Max-Age": "600",
  };
  if (allow) h["Access-Control-Allow-Origin"] = allow;
  return h;
}
export function originAllowed(origin: string | null): boolean {
  const list = allowedOrigins();
  // 无 Origin（如服务器对服务器）默认拒绝公开函数的跨域写；由各函数决定是否放行同源无 Origin。
  return !!origin && list.includes(origin);
}
