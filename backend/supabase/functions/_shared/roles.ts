// 从已验证 JWT 获取用户与角色（admin-* 函数使用 service client 查询 private.user_roles）
import { createClient } from "@supabase/supabase-js";
function envAny(names: string[]): string {
  for (const name of names) {
    const v = Deno.env.get(name);
    if (v) return v;
  }
  return "";
}
function envByPointer(pointerName: string, fallbackNames: string[]): string {
  const actualName = Deno.env.get(pointerName);
  if (actualName) {
    const pointed = Deno.env.get(actualName);
    if (pointed) return pointed;
  }
  return envAny(fallbackNames);
}
export function serviceClient() {
  return createClient(envAny(["SUPABASE_URL","API_URL"])!, envByPointer("LOCAL_SUPABASE_SERVICE_ROLE_KEY_NAME", ["SUPABASE_SERVICE_ROLE_KEY","SERVICE_ROLE_KEY"])!,
    { auth: { persistSession: false } });
}
export async function getAuthContext(req: Request): Promise<{ userId: string; aal: string } | null> {
  const auth = req.headers.get("Authorization") ?? "";
  const jwt = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!jwt) return null;
  const url = envAny(["SUPABASE_URL","API_URL"])!; const anon = envByPointer("LOCAL_SUPABASE_ANON_KEY_NAME", ["SUPABASE_ANON_KEY","ANON_KEY","PUBLISHABLE_KEY"])!;
  const sb = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${jwt}` } }, auth: { persistSession:false } });
  const { data, error } = await sb.auth.getUser();
  if (error || !data?.user) return null;
  // AAL 从 JWT payload 解析
  let aal = "aal1";
  try { aal = JSON.parse(atob(jwt.split(".")[1]))?.aal ?? "aal1"; } catch { /* ignore */ }
  return { userId: data.user.id, aal };
}
export async function rolesOf(userId: string): Promise<string[]> {
  const sb = serviceClient();
  const { data } = await sb.schema("private").from("user_roles").select("role").eq("user_id", userId);
  return (data ?? []).map((r: any) => r.role);
}
export function hasAny(roles: string[], allowed: string[]): boolean { return roles.some(r => allowed.includes(r)); }
export async function audit(actorId: string|null, action: string, entity_type?: string, entity_id?: string, metadata: any = {}, correlation?: string) {
  // 审计：禁止写入完整 PII / 密钥 / Token
  try { await serviceClient().schema("private").from("audit_logs").insert({ actor_id: actorId, action, entity_type, entity_id, metadata, correlation_id: correlation }); } catch { /* 审计失败不阻断主流程 */ }
}
