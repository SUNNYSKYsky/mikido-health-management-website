// 单元测试：加密/解密/搜索摘要（需设置测试用环境变量）。环境缺失则跳过。
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
function setEnv(){ // 32字节 key（base64）
  Deno.env.set("PII_ENC_KEY", btoa(String.fromCharCode(...new Uint8Array(32).map((_,i)=>i+1))));
  Deno.env.set("PII_HMAC_KEY", btoa("0123456789abcdef0123456789abcdef"));
  Deno.env.set("PII_ENC_KEY_VERSION","1");
}
Deno.test("加解密往返", async () => {
  setEnv(); const { encrypt, decrypt } = await import("../../functions/_shared/crypto.ts");
  const c = await encrypt("13800138000"); assert(c && c.length>0);
  assertEquals(await decrypt(c), "13800138000");
});
Deno.test("搜索摘要确定且不可读出原文", async () => {
  setEnv(); const { searchHash } = await import("../../functions/_shared/crypto.ts");
  const a = await searchHash("13800138000"); const b = await searchHash("13800138000");
  assertEquals(a,b); assert(a!.indexOf("138")<0);
});
