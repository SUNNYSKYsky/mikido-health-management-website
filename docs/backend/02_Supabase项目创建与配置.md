# 02 Supabase 项目创建与配置
1. 创建 staging 与 production 两个独立 Supabase 项目（勿混用）。
2. 记录各自 Project URL、anon(publishable) key（公开）、service_role key（仅服务端）。
3. Auth：关闭公开注册（enable_signup=false）；开启邮箱确认；启用 TOTP MFA。
4. 在 Edge Function Secrets 配置：SUPABASE_URL/ANON/SERVICE_ROLE、ALLOWED_ORIGINS、IP_HASH_SALT、
   PII_ENC_KEY(32字节base64)、PII_HMAC_KEY、PII_ENC_KEY_VERSION、TURNSTILE_SECRET_KEY(可选)、
   NOTIFICATION_MODE/WEBHOOK(可选)。
5. 生成 PII 密钥示例（务必在安全环境生成并仅存 Secrets）：
   - AES-GCM 256：openssl rand -base64 32
   - HMAC：openssl rand -base64 32
6. 创建 Storage Buckets：assets-quarantine（私有）、public-site-assets（公开读）。
7. `supabase link` 后 `supabase db push` 应用 migrations；`supabase functions deploy` 部署函数。
