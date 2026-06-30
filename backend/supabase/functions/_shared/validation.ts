// 表单校验 + 服务方向白名单 + 脱敏
export const SERVICE_INTERESTS = [
  "日本高端精密体检","疾病转诊与医疗协调","再生医疗资源咨询","健康陪跑计划",
  "慧静汇健康私享活动","日本高尔夫健康之旅","医疗翻译与陪同","其他",
] as const;

export const PHONE_RE = /^1[3-9]\d{9}$/;            // 中国大陆手机号基础格式
const FORBIDDEN_SENSITIVE_RE = /(病历|检查报告|诊断书|身份证|银行卡|银行账号|护照号|身份证号)/;
export function isPhone(s: unknown): boolean { return typeof s === "string" && PHONE_RE.test(s.trim()); }

export type LeadInput = Record<string, unknown>;
export function validateLead(b: LeadInput): { ok: true; v: any } | { ok: false; code: string; message: string } {
  const name = String(b.name ?? "").trim();
  if (name.length < 2 || name.length > 30) return { ok:false, code:"invalid_name", message:"请填写 2-30 字的姓名" };
  if (!isPhone(b.phone)) return { ok:false, code:"invalid_phone", message:"请填写正确的手机号" };
  const wechat = b.wechat == null ? "" : String(b.wechat).trim();
  if (wechat.length > 50) return { ok:false, code:"invalid_wechat", message:"微信号过长" };
  const city = b.city == null ? "" : String(b.city).trim();
  if (city.length > 50) return { ok:false, code:"invalid_city", message:"城市名过长" };
  const interests = Array.isArray(b.service_interests) ? b.service_interests.map(String) : [];
  if (interests.length === 0) return { ok:false, code:"invalid_interests", message:"请至少选择一个服务方向" };
  for (const it of interests) if (!SERVICE_INTERESTS.includes(it as any))
    return { ok:false, code:"invalid_interests", message:"服务方向不合法" };
  const message = b.message == null ? "" : String(b.message);
  if (message.length > 500) return { ok:false, code:"invalid_message", message:"需求说明最多 500 字" };
  const preferredTime = b.preferred_time==null?"":String(b.preferred_time).slice(0,100);
  if (FORBIDDEN_SENSITIVE_RE.test([name,wechat,city,preferredTime,message].join(" ")))
    return { ok:false, code:"sensitive_data_forbidden", message:"请勿提交病历、检查报告、身份证、银行卡等敏感资料" };
  if (b.privacy_consent !== true) return { ok:false, code:"need_privacy", message:"请同意隐私政策" };
  if (b.contact_consent !== true) return { ok:false, code:"need_contact_consent", message:"请同意工作人员与您联系" };
  if (b.honeypot != null && String(b.honeypot).trim() !== "") return { ok:false, code:"spam", message:"提交失败" };
  const idem = String(b.idempotency_key ?? "");
  if (idem.length < 8 || idem.length > 100) return { ok:false, code:"invalid_idem", message:"提交校验失败，请重试" };
  const pc = b.preferred_contact == null ? null : String(b.preferred_contact);
  if (pc && !["phone","wechat","other"].includes(pc)) return { ok:false, code:"invalid_pc", message:"联系渠道不合法" };
  const localTestOnly = b.local_test_only === true || String(b.source_channel ?? "") === "LOCAL_TEST_ONLY" || String(b.privacy_version ?? "") === "LOCAL_TEST_ONLY";
  return { ok:true, v: { name, phone:String(b.phone).trim(), wechat, city, interests, message,
    preferred_contact: pc, preferred_time: preferredTime,
    source_page:String(b.source_page??"").slice(0,300), landing_page:String(b.landing_page??"").slice(0,300),
    source_channel:String(b.source_channel??"").slice(0,100), referrer:String(b.referrer??"").slice(0,300),
    browser_language:String(b.browser_language??"").slice(0,40),
    utm: (b.utm && typeof b.utm==="object") ? b.utm : {},
    privacy_version:String(b.privacy_version??"v1").slice(0,20), idempotency_key: idem, local_test_only: localTestOnly } };
}

export function maskPhone(p: string): string {
  if (!p || p.length < 7) return "***";
  return p.slice(0,3) + "****" + p.slice(-4);
}
