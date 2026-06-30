// admin-leads：线索管理。路由白名单；角色校验；高风险操作要求 AAL2；写审计。不接受任意 SQL/表名。
import { corsHeaders, originAllowed } from "../_shared/cors.ts";
import { ok, fail, readJson, cid } from "../_shared/http.ts";
import { getAuthContext, rolesOf, hasAny, serviceClient, audit } from "../_shared/roles.ts";
import { decrypt, searchHash } from "../_shared/crypto.ts";
import { maskPhone } from "../_shared/validation.ts";

const ACTIONS = ["list","get","assign","set_status","set_priority","add_note","export_csv","soft_delete","restore"];
const STATUSES = ["new","assigned","contacted","following_up","appointment_set","closed_won","closed_lost","invalid","spam"];
const PRIORITIES = ["low","normal","high","urgent"];

Deno.serve(async (req) => {
  const ch = corsHeaders(req.headers.get("Origin"));
  const correlation = cid();
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: ch });
  if (req.method !== "POST") return fail(405,"method_not_allowed","方法不允许",ch,correlation);
  if (!originAllowed(req.headers.get("Origin"))) return fail(403,"origin_denied","来源不被允许",ch,correlation);

  const auth = await getAuthContext(req);
  if (!auth) return fail(401,"unauthorized","请先登录",ch,correlation);
  const roles = await rolesOf(auth.userId);
  if (!hasAny(roles,["superadmin","admin","consultant"])) return fail(403,"forbidden","无权限",ch,correlation);

  let body:any; try { body = await readJson(req); } catch(e:any){ return fail(400,e.code??"bad_request",e.message??"请求错误",ch,correlation); }
  const action = String(body.action ?? "");
  if (!ACTIONS.includes(action)) return fail(400,"bad_action","操作不合法",ch,correlation);
  const isAdmin = hasAny(roles,["superadmin","admin"]);
  const isConsultant = hasAny(roles,["consultant"]);
  const aal2 = auth.aal === "aal2";
  const sb = serviceClient();

  const consultantScope = (q:any) => isAdmin ? q : q.eq("assigned_to", auth.userId).is("deleted_at", null);

  try {
    if (action === "list") {
      let q = sb.schema("private").from("leads")
        .select("id,lead_code,created_at,status,priority,assigned_to,city,service_interests,phone_search_hash,deleted_at")
        .order("created_at",{ascending:false}).limit(Math.min(parseInt(body.limit??"50",10)||50,200));
      if (body.status && STATUSES.includes(body.status)) q = q.eq("status", body.status);
      if (isAdmin && body.search_phone) q = q.eq("phone_search_hash", await searchHash(String(body.search_phone)));
      q = consultantScope(q);
      const { data, error } = await q;
      if (error) return fail(500,"internal","查询失败",ch,correlation);
      // 列表默认脱敏：不返回任何密文/明文联系方式
      const items = (data??[]).map((r:any)=>({ id:r.id, lead_code:r.lead_code, created_at:r.created_at,
        status:r.status, priority:r.priority, assigned_to:r.assigned_to, city:r.city,
        service_interests:r.service_interests, phone_masked:"***" }));
      return ok({ items }, ch, correlation);
    }

    if (action === "get") {
      const id = String(body.id ?? ""); if (!id) return fail(400,"bad_id","缺少线索ID",ch,correlation);
      let q = sb.schema("private").from("leads").select("*").eq("id", id);
      q = consultantScope(q);
      const { data } = await q.maybeSingle();
      if (!data) return fail(404,"not_found","线索不存在或无权限",ch,correlation);
      const base:any = { id:data.id, lead_code:data.lead_code, created_at:data.created_at, status:data.status,
        priority:data.priority, assigned_to:data.assigned_to, city:data.city, service_interests:data.service_interests,
        source_page:data.source_page, utm:data.utm, phone_masked:"***" };
      // 完整联系方式：需 AAL2 且具备权限
      if (aal2) {
        base.name = await decrypt(data.name_ciphertext);
        base.phone = await decrypt(data.phone_ciphertext);
        base.wechat = await decrypt(data.wechat_ciphertext);
        base.message = await decrypt(data.message_ciphertext);
        base.preferred_time = await decrypt(data.preferred_time_ciphertext);
        await audit(auth.userId,"lead.view_full","lead",id,{},correlation);
      } else {
        base.phone_masked = data.phone_ciphertext ? "需完成二次验证(MFA)后查看" : "无";
        base.full_contact_locked = true;
      }
      return ok(base, ch, correlation);
    }

    if (action === "add_note") {
      const id=String(body.id??""); const content=String(body.content??"").trim();
      if (!id || content.length<1 || content.length>4000) return fail(400,"bad_note","备注内容不合法",ch,correlation);
      // consultant 仅自己负责线索
      if (isConsultant && !isAdmin) {
        const { data:lead } = await sb.schema("private").from("leads").select("id").eq("id",id).eq("assigned_to",auth.userId).maybeSingle();
        if (!lead) return fail(403,"forbidden","无权操作该线索",ch,correlation);
      }
      const { error } = await sb.schema("private").from("lead_notes").insert({ lead_id:id, author_id:auth.userId, content });
      if (error) return fail(500,"internal","保存失败",ch,correlation);
      await audit(auth.userId,"lead.add_note","lead",id,{},correlation);
      return ok({ saved:true }, ch, correlation);
    }

    if (action === "set_status") {
      const id=String(body.id??""); const status=String(body.status??"");
      if (!STATUSES.includes(status)) return fail(400,"bad_status","状态不合法",ch,correlation);
      if (isConsultant && !isAdmin) {
        const allowed=["contacted","following_up","appointment_set"];
        if (!allowed.includes(status)) return fail(403,"forbidden","顾问不可设置该状态",ch,correlation);
        const { data:lead } = await sb.schema("private").from("leads").select("id").eq("id",id).eq("assigned_to",auth.userId).maybeSingle();
        if (!lead) return fail(403,"forbidden","无权操作该线索",ch,correlation);
      }
      const { error } = await sb.schema("private").from("leads").update({ status }).eq("id",id);
      if (error) return fail(500,"internal","更新失败",ch,correlation);
      await audit(auth.userId,"lead.set_status","lead",id,{ status },correlation);
      return ok({ updated:true }, ch, correlation);
    }

    // 以下仅 admin+
    if (!isAdmin) return fail(403,"forbidden","无权限",ch,correlation);

    if (action === "assign") {
      const id=String(body.id??""); const to=body.assigned_to?String(body.assigned_to):null;
      const { error } = await sb.schema("private").from("leads").update({ assigned_to: to, status: to?"assigned":"new" }).eq("id",id);
      if (error) return fail(500,"internal","分配失败",ch,correlation);
      await audit(auth.userId,"lead.assign","lead",id,{ assigned_to: to },correlation);
      return ok({ assigned:true }, ch, correlation);
    }
    if (action === "set_priority") {
      const id=String(body.id??""); const priority=String(body.priority??"");
      if (!PRIORITIES.includes(priority)) return fail(400,"bad_priority","优先级不合法",ch,correlation);
      const { error } = await sb.schema("private").from("leads").update({ priority }).eq("id",id);
      if (error) return fail(500,"internal","更新失败",ch,correlation);
      await audit(auth.userId,"lead.set_priority","lead",id,{ priority },correlation);
      return ok({ updated:true }, ch, correlation);
    }
    if (action === "soft_delete" || action === "restore") {
      if (!aal2) return fail(403,"need_mfa","该操作需完成二次验证(MFA)",ch,correlation);
      const id=String(body.id??""); const val = action==="soft_delete" ? new Date().toISOString() : null;
      const { error } = await sb.schema("private").from("leads").update({ deleted_at: val }).eq("id",id);
      if (error) return fail(500,"internal","操作失败",ch,correlation);
      await audit(auth.userId,"lead."+action,"lead",id,{},correlation);
      return ok({ done:true }, ch, correlation);
    }
    if (action === "export_csv") {
      if (!aal2) return fail(403,"need_mfa","导出需完成二次验证(MFA)",ch,correlation);
      const { data } = await sb.schema("private").from("leads")
        .select("lead_code,created_at,status,priority,city,service_interests,name_ciphertext,phone_ciphertext,wechat_ciphertext")
        .is("deleted_at",null).order("created_at",{ascending:false}).limit(5000);
      // 字段白名单 + 解密
      const head = ["lead_code","created_at","status","priority","city","service_interests","name","phone","wechat"];
      const rows = [head.join(",")];
      for (const r of (data??[])) {
        const vals = [r.lead_code, r.created_at, r.status, r.priority, r.city ?? "",
          (r.service_interests??[]).join("|"),
          await decrypt(r.name_ciphertext) ?? "", await decrypt(r.phone_ciphertext) ?? "", await decrypt(r.wechat_ciphertext) ?? ""];
        rows.push(vals.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(","));
      }
      await audit(auth.userId,"lead.export_csv","lead",null,{ count:(data??[]).length },correlation);
      return ok({ csv: rows.join("\n"), count:(data??[]).length }, ch, correlation);
    }
    return fail(400,"bad_action","操作不合法",ch,correlation);
  } catch(_e) { return fail(500,"internal","服务异常",ch,correlation); }
});
