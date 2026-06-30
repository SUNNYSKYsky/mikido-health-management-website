// 公开表单函数：校验 → 限流 → 加密 → 原子写入（lead+历史+outbox）。前端永不直连 leads。
import { corsHeaders, originAllowed } from "../_shared/cors.ts";
import { ok, fail, readJson, cid } from "../_shared/http.ts";
import { validateLead } from "../_shared/validation.ts";
import { piiConfigured, keyVersion, encrypt, searchHash, saltedHash } from "../_shared/crypto.ts";
import { verifyTurnstile } from "../_shared/turnstile.ts";
import { serviceClient } from "../_shared/roles.ts";

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  const ch = corsHeaders(origin);
  const correlation = cid();
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: ch });
  if (req.method !== "POST") return fail(405, "method_not_allowed", "方法不允许", ch, correlation);
  // 生产禁用 *：要求 Origin 在白名单
  if (!originAllowed(origin)) return fail(403, "origin_denied", "来源不被允许", ch, correlation);

  let body: any;
  try { body = await readJson(req); }
  catch (e:any) { return fail(400, e.code ?? "bad_request", e.message ?? "请求错误", ch, correlation); }

  const v = validateLead(body);
  if (!v.ok) return fail(400, v.code, v.message, ch, correlation);

  // Turnstile（已配置才强制）
  const tsOk = await verifyTurnstile(body.turnstile_token, undefined);
  if (!tsOk) return fail(400, "captcha_failed", "人机校验未通过，请重试", ch, correlation);

  // PII 密钥未配置 → 拒绝写入（不降级明文）
  if (!piiConfigured()) return fail(503, "service_unconfigured", "咨询系统正在配置中，请通过页面联系方式与我们沟通。", ch, correlation);

  const sb = serviceClient();
  try {
    // 限流：手机号 HMAC 10 分钟 3 次；IP 哈希 10 分钟 5 次
    const phoneHash = await searchHash(v.v.phone);
    const ipRaw = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const ipHash = await saltedHash(ipRaw);
    const win = "00:10:00";
    const r1 = await sb.schema("private").rpc("fn_rate_limit_hit", { p_bucket: "phone:"+phoneHash, p_max: 3, p_window: win });
    if (r1.data === false) return fail(429, "rate_limited", "提交过于频繁，请稍后再试", ch, correlation);
    const r2 = await sb.schema("private").rpc("fn_rate_limit_hit", { p_bucket: "ip:"+ipHash, p_max: 5, p_window: win });
    if (r2.data === false) return fail(429, "rate_limited", "提交过于频繁，请稍后再试", ch, correlation);

    // 加密 + 搜索摘要
    const payload = {
      source_page: v.v.source_page, source_channel: v.v.source_channel, landing_page: v.v.landing_page,
      referrer: v.v.referrer, utm: v.v.utm, browser_language: v.v.browser_language, city: v.v.city,
      service_interests: v.v.interests, preferred_contact: v.v.preferred_contact,
      name_ciphertext: await encrypt(v.v.name), phone_ciphertext: await encrypt(v.v.phone),
      wechat_ciphertext: await encrypt(v.v.wechat), message_ciphertext: await encrypt(v.v.message),
      preferred_time_ciphertext: await encrypt(v.v.preferred_time),
      encryption_key_version: keyVersion(),
      name_search_hash: await searchHash(v.v.name), phone_search_hash: phoneHash,
      wechat_search_hash: await searchHash(v.v.wechat),
      privacy_version: v.v.privacy_version, ip_hash: ipHash,
      idempotency_key: v.v.idempotency_key,
      local_test_only: v.v.local_test_only === true,
      needs_quick_contact: false,
    };
    const ins = await sb.schema("private").rpc("fn_create_lead", { p: payload });
    if (ins.error) return fail(500, "internal", "提交失败，请稍后再试", ch, correlation); // 不暴露内部错误
    return ok({ lead_code: ins.data, message: "已收到您的咨询申请" }, ch, correlation);
  } catch (_e) {
    return fail(500, "internal", "提交失败，请稍后再试", ch, correlation);
  }
});
