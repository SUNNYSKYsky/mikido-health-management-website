// 后台公开配置示例（复制为 admin/config.js 后填写；仅可放公开 Key，禁放 service_role/secret）
window.MIKIDO_ADMIN = {
  SUPABASE_URL: "",                 // 由公司提供
  SUPABASE_PUBLISHABLE_KEY: "",     // anon/publishable（公开 Key）
  FUNCTIONS_BASE: "",               // https://xxxx.supabase.co/functions/v1
  IDLE_WARN_MS: 1200000,            // 20 分钟提示
  IDLE_LOGOUT_MS: 1800000           // 30 分钟强制退出
};
