// notification-worker：处理 outbox。可插拔通知渠道；默认最小化内容；失败指数退避；不阻塞 lead。
import { ok, fail, cid } from "../_shared/http.ts";
import { getAuthContext, rolesOf, hasAny, serviceClient, audit } from "../_shared/roles.ts";
const MAX_ATTEMPTS=6;
Deno.serve(async (req)=>{
  const correlation=cid();
  // 可由 admin 手动触发或定时调用；要求 admin+（若由 cron 调用，可改为内部密钥校验）
  const auth=await getAuthContext(req); if(!auth) return fail(401,"unauthorized","请先登录",{},correlation);
  const roles=await rolesOf(auth.userId); if(!hasAny(roles,["superadmin","admin"])) return fail(403,"forbidden","无权限",{},correlation);
  const mode=Deno.env.get("NOTIFICATION_MODE")??"disabled";
  const sb=serviceClient();
  const { data:rows } = await sb.schema("private").from("notification_outbox")
    .select("*").in("status",["pending","failed"]).lte("next_attempt_at",new Date().toISOString()).limit(20);
  let sent=0, failed=0;
  for(const r of (rows??[])){
    if(mode==="disabled"){ // 未配置：不发送、不报错、不伪造已通知（保持 pending）
      continue;
    }
    try{
      if(mode==="webhook"){
        const url=Deno.env.get("NOTIFICATION_WEBHOOK_URL"); if(!url) throw new Error("webhook 未配置");
        // 默认最小化：payload 已不含完整 PII（INCLUDE_PII 默认 false）
        const resp=await fetch(url,{ method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ msgtype:"text", text:{ content:`美希堂新咨询 ${r.payload?.lead_code??""}｜${(r.payload?.service_interests??[]).join("/")}｜来源:${r.payload?.source_page??""}` } }) });
        if(!resp.ok) throw new Error("webhook 状态 "+resp.status);
      }
      await sb.schema("private").from("notification_outbox").update({ status:"sent", attempts:r.attempts+1 }).eq("id",r.id); sent++;
    }catch(e:any){
      const attempts=r.attempts+1; const dead=attempts>=MAX_ATTEMPTS;
      const backoffMin=Math.min(60, Math.pow(2,attempts));
      await sb.schema("private").from("notification_outbox").update({
        status: dead?"dead":"failed", attempts, last_error:String(e.message??"send_failed").slice(0,200),
        next_attempt_at:new Date(Date.now()+backoffMin*60000).toISOString() }).eq("id",r.id);
      failed++;
    }
  }
  await audit(auth.userId,"notification.run","outbox",null,{ sent, failed, mode },correlation);
  return ok({ sent, failed, mode }, {}, correlation);
});
