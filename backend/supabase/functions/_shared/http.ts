// 统一响应格式 + correlation_id + 请求体大小限制
export const MAX_BODY = 16 * 1024; // 16KB 上限（表单足够）
export function cid(): string { return crypto.randomUUID(); }
export function ok(data: unknown, headers: Record<string,string> = {}, correlation = cid()) {
  return new Response(JSON.stringify({ ok: true, data, correlation_id: correlation }), {
    status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });
}
export function fail(status: number, code: string, message: string, headers: Record<string,string> = {}, correlation = cid()) {
  // 不返回内部数据库错误/堆栈/SQL/密钥
  return new Response(JSON.stringify({ ok: false, error: { code, message }, correlation_id: correlation }), {
    status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });
}
export async function readJson(req: Request): Promise<any> {
  const ct = req.headers.get("content-type") ?? "";
  if (!ct.includes("application/json")) throw { code: "bad_content_type", message: "需要 application/json" };
  const buf = await req.arrayBuffer();
  if (buf.byteLength > MAX_BODY) throw { code: "payload_too_large", message: "请求体过大" };
  try { return JSON.parse(new TextDecoder().decode(buf)); }
  catch { throw { code: "bad_json", message: "请求格式错误" }; }
}
