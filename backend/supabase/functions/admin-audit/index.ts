// admin-audit：仅 admin+ 查看审计日志（只读）。
import { corsHeaders, originAllowed } from "../_shared/cors.ts";
import { ok, fail, cid } from "../_shared/http.ts";
import { getAuthContext, rolesOf, hasAny, serviceClient } from "../_shared/roles.ts";
Deno.serve(async (req)=>{
  const ch=corsHeaders(req.headers.get("Origin")); const correlation=cid();
  if(req.method==="OPTIONS") return new Response(null,{status:204,headers:ch});
  if(!originAllowed(req.headers.get("Origin"))) return fail(403,"origin_denied","来源不被允许",ch,correlation);
  const auth=await getAuthContext(req); if(!auth) return fail(401,"unauthorized","请先登录",ch,correlation);
  const roles=await rolesOf(auth.userId); if(!hasAny(roles,["superadmin","admin"])) return fail(403,"forbidden","无权限",ch,correlation);
  const sb=serviceClient();
  const { data } = await sb.schema("private").from("audit_logs").select("*").order("created_at",{ascending:false}).limit(200);
  return ok({ items:data??[] }, ch, correlation);
});
