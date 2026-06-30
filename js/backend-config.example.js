// 浏览器公开配置示例（仅可放公开 Key；复制为 js/backend-config.js 后填写）
// 注意：此文件只能包含 publishable/anon key 与公开站点配置，绝不能放 service_role / secret / 任何密钥。
window.MIKIDO_BACKEND = {
  SUPABASE_URL: "",                 // 例：https://xxxx.supabase.co （由公司提供）
  SUPABASE_PUBLISHABLE_KEY: "",     // anon / publishable key（公开 Key，可入公开包）
  TURNSTILE_SITE_KEY: "",           // 可选：Cloudflare Turnstile 站点 Key（公开）
  FUNCTIONS_BASE: "",               // 例：https://xxxx.supabase.co/functions/v1
  ENABLED: false                    // 未配置时保持 false → 表单优雅降级
};
