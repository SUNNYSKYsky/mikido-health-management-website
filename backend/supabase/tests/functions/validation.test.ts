// 单元测试：表单校验。运行：deno test（需 Deno）。环境缺失则未执行（见报告）。
import { validateLead, isPhone, maskPhone, SERVICE_INTERESTS } from "../../functions/_shared/validation.ts";
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

Deno.test("手机号校验", () => {
  assert(isPhone("13800138000")); assert(!isPhone("12345")); assert(!isPhone("23800138000"));
});
Deno.test("脱敏", () => { assertEquals(maskPhone("13800138000"), "138****8000"); });
Deno.test("姓名长度", () => {
  const r = validateLead({ name:"A", phone:"13800138000", service_interests:["其他"], privacy_consent:true, contact_consent:true, idempotency_key:"abcdefgh12" });
  assert(!r.ok && r.code==="invalid_name");
});
Deno.test("蜜罐", () => {
  const r = validateLead({ name:"张三", phone:"13800138000", service_interests:["其他"], privacy_consent:true, contact_consent:true, honeypot:"x", idempotency_key:"abcdefgh12" });
  assert(!r.ok && r.code==="spam");
});
Deno.test("服务白名单", () => {
  const r = validateLead({ name:"张三", phone:"13800138000", service_interests:["不存在的服务"], privacy_consent:true, contact_consent:true, idempotency_key:"abcdefgh12" });
  assert(!r.ok && r.code==="invalid_interests");
});
Deno.test("未同意隐私", () => {
  const r = validateLead({ name:"张三", phone:"13800138000", service_interests:["其他"], privacy_consent:false, contact_consent:true, idempotency_key:"abcdefgh12" });
  assert(!r.ok && r.code==="need_privacy");
});
Deno.test("超长 message", () => {
  const r = validateLead({ name:"张三", phone:"13800138000", service_interests:["其他"], message:"x".repeat(501), privacy_consent:true, contact_consent:true, idempotency_key:"abcdefgh12" });
  assert(!r.ok && r.code==="invalid_message");
});
Deno.test("合法输入通过", () => {
  const r = validateLead({ name:"张三", phone:"13800138000", service_interests:[SERVICE_INTERESTS[0]], privacy_consent:true, contact_consent:true, idempotency_key:"abcdefgh12" });
  assert(r.ok);
});
