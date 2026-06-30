// admin-content：资讯/活动管理。editor 或 admin+；发布需 AAL2；写审计。正文仅纯文本/受限 Markdown。
import { corsHeaders, originAllowed } from "../_shared/cors.ts";
import { ok, fail, readJson, cid } from "../_shared/http.ts";
import { getAuthContext, rolesOf, hasAny, serviceClient, audit } from "../_shared/roles.ts";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ACTIONS = ["list","upsert_article","publish_article","upsert_event","publish_event","delete"];
function sanitizeBody(s:string){ // 去除任何 HTML 标签字符，仅留纯文本/markdown 文本
  return String(s??"").replace(/<\/?[^>]*>/g, "").slice(0, 20000);
}
Deno.serve(async (req) => {
  const ch = corsHeaders(req.headers.get("Origin")); const correlation = cid();
  if (req.method==="OPTIONS") return new Response(null,{status:204,headers:ch});
  if (!originAllowed(req.headers.get("Origin"))) return fail(403,"origin_denied","来源不被允许",ch,correlation);
  const auth = await getAuthContext(req); if(!auth) return fail(401,"unauthorized","请先登录",ch,correlation);
  const roles = await rolesOf(auth.userId);
  if (!hasAny(roles,["superadmin","admin","editor"])) return fail(403,"forbidden","无权限",ch,correlation);
  const aal2 = auth.aal==="aal2";
  let body:any; try{ body=await readJson(req);}catch(e:any){return fail(400,e.code??"bad_request",e.message??"错误",ch,correlation);}
  const action=String(body.action??""); if(!ACTIONS.includes(action)) return fail(400,"bad_action","操作不合法",ch,correlation);
  const sb = serviceClient();
  try {
    if (action==="list") {
      const t = body.type==="events" ? "events":"articles";
      const { data } = await sb.from(t).select("*").order("updated_at",{ascending:false}).limit(200);
      return ok({ items:data??[] }, ch, correlation);
    }
    if (action==="upsert_article") {
      const a=body.article??{}; const slug=String(a.slug??"");
      if(!SLUG_RE.test(slug)) return fail(400,"bad_slug","slug 仅小写字母数字与连字符",ch,correlation);
      const row={ slug, title:String(a.title??"").slice(0,200), category:a.category?String(a.category).slice(0,50):null,
        excerpt:a.excerpt?String(a.excerpt).slice(0,500):null, body_format: a.body_format==="markdown"?"markdown":"plain",
        body_text: sanitizeBody(a.body_text), is_pinned: !!a.is_pinned, seo_title:a.seo_title?String(a.seo_title).slice(0,200):null,
        seo_description:a.seo_description?String(a.seo_description).slice(0,300):null, updated_by:auth.userId, updated_at:new Date().toISOString() };
      const { error } = await sb.from("articles").upsert(row,{ onConflict:"slug" });
      if(error) return fail(500,"internal","保存失败",ch,correlation);
      await audit(auth.userId,"article.upsert","article",slug,{},correlation);
      return ok({ saved:true }, ch, correlation);
    }
    if (action==="publish_article") {
      if(!aal2) return fail(403,"need_mfa","发布需完成二次验证(MFA)",ch,correlation);
      const slug=String(body.slug??""); const publish = body.publish!==false;
      const { error } = await sb.from("articles").update({ status: publish?"published":"draft",
        published_at: publish?new Date().toISOString():null, updated_by:auth.userId }).eq("slug",slug);
      if(error) return fail(500,"internal","操作失败",ch,correlation);
      await audit(auth.userId, publish?"article.publish":"article.unpublish","article",slug,{},correlation);
      return ok({ done:true }, ch, correlation);
    }
    if (action==="upsert_event") {
      const e=body.event??{}; const slug=String(e.slug??"");
      if(!SLUG_RE.test(slug)) return fail(400,"bad_slug","slug 不合法",ch,correlation);
      const row:any={ slug, title:String(e.title??"").slice(0,200), event_type:e.event_type?String(e.event_type).slice(0,50):null,
        excerpt:e.excerpt?String(e.excerpt).slice(0,500):null, city:e.city?String(e.city).slice(0,50):null,
        start_at:e.start_at??null, end_at:e.end_at??null, is_public:!!e.is_public, body_format:e.body_format==="markdown"?"markdown":"plain",
        body_text:sanitizeBody(e.body_text), signup_url: (e.signup_url && /^https?:\/\//.test(e.signup_url))?e.signup_url:null,
        is_pinned:!!e.is_pinned, updated_by:auth.userId, updated_at:new Date().toISOString() };
      const { error } = await sb.from("events").upsert(row,{ onConflict:"slug" });
      if(error) return fail(500,"internal","保存失败",ch,correlation);
      await audit(auth.userId,"event.upsert","event",slug,{},correlation);
      return ok({ saved:true }, ch, correlation);
    }
    if (action==="publish_event") {
      if(!aal2) return fail(403,"need_mfa","发布需完成二次验证(MFA)",ch,correlation);
      const slug=String(body.slug??""); const publish=body.publish!==false;
      const { error } = await sb.from("events").update({ status:publish?"published":"draft",
        published_at:publish?new Date().toISOString():null, updated_by:auth.userId }).eq("slug",slug);
      if(error) return fail(500,"internal","操作失败",ch,correlation);
      await audit(auth.userId,publish?"event.publish":"event.unpublish","event",slug,{},correlation);
      return ok({ done:true }, ch, correlation);
    }
    if (action==="delete") {
      if(!hasAny(roles,["superadmin","admin"])) return fail(403,"forbidden","仅管理员可删除",ch,correlation);
      const t = body.type==="events"?"events":"articles"; const slug=String(body.slug??"");
      const { error } = await sb.from(t).update({ status:"archived", updated_by:auth.userId }).eq("slug",slug);
      if(error) return fail(500,"internal","操作失败",ch,correlation);
      await audit(auth.userId,t+".archive",t,slug,{},correlation);
      return ok({ done:true }, ch, correlation);
    }
    return fail(400,"bad_action","操作不合法",ch,correlation);
  } catch(_e){ return fail(500,"internal","服务异常",ch,correlation); }
});
