// admin-settings：公开网站设置（仅 admin+）。禁止存放密钥/密码/私人手机号/未确认资质。
import { corsHeaders, originAllowed } from "../_shared/cors.ts";
import { ok, fail, readJson, cid } from "../_shared/http.ts";
import { getAuthContext, rolesOf, hasAny, serviceClient, audit } from "../_shared/roles.ts";
const FORBIDDEN_KEYS=[/password/i,/secret/i,/token/i,/api[_-]?key/i,/service[_-]?role/i,/webhook/i];
Deno.serve(async (req)=>{
  const ch=corsHeaders(req.headers.get("Origin")); const correlation=cid();
  if(req.method==="OPTIONS") return new Response(null,{status:204,headers:ch});
  if(!originAllowed(req.headers.get("Origin"))) return fail(403,"origin_denied","来源不被允许",ch,correlation);
  const auth=await getAuthContext(req); if(!auth) return fail(401,"unauthorized","请先登录",ch,correlation);
  const roles=await rolesOf(auth.userId); if(!hasAny(roles,["superadmin","admin"])) return fail(403,"forbidden","无权限",ch,correlation);
  let body:any; try{body=await readJson(req);}catch(e:any){return fail(400,e.code??"bad_request",e.message??"错误",ch,correlation);}
  const sb=serviceClient();
  try{
    if(body.action==="list"){ const {data}=await sb.from("site_settings").select("*").limit(200); return ok({items:data??[]},ch,correlation); }
    if(body.action==="upsert"){
      const key=String(body.key??""); if(!key||key.length>80) return fail(400,"bad_key","键名不合法",ch,correlation);
      if(FORBIDDEN_KEYS.some(re=>re.test(key))) return fail(400,"forbidden_key","该设置不允许存放敏感信息",ch,correlation);
      const { error }=await sb.from("site_settings").upsert({ key, value: body.value??{}, is_public: !!body.is_public,
        updated_by:auth.userId, updated_at:new Date().toISOString() },{ onConflict:"key" });
      if(error) return fail(500,"internal","保存失败",ch,correlation);
      await audit(auth.userId,"settings.upsert","setting",key,{ is_public:!!body.is_public },correlation);
      return ok({ saved:true },ch,correlation);
    }
    return fail(400,"bad_action","操作不合法",ch,correlation);
  }catch(_e){ return fail(500,"internal","服务异常",ch,correlation); }
});
