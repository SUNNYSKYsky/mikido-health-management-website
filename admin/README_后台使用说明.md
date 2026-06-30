> 该后台模块为本地开发与架构展示用途，不包含生产凭据、真实数据库、客户数据或可直接使用的管理员权限。

# 后台使用说明

## 访问
- 路径：`/admin/index.html`（noindex，禁收录）。
- 仅授权账号登录；无公开注册、无默认账号。

## 配置
1. 复制 `admin/config.example.js` 为 `admin/config.js`（已在 .gitignore，不入库、不进公开包除非确认）。
2. 填入 Supabase URL、publishable(anon) key、FUNCTIONS_BASE（仅公开 Key，禁放 service_role）。

## 登录与 MFA
- 邮箱 + 密码登录；admin/superadmin 应在 Supabase 启用 TOTP MFA。
- 已注册 TOTP 的账号登录时需输入动态验证码（达到 AAL2）。
- 高风险操作（导出 CSV、查看完整联系方式、删除/恢复线索、发布内容/素材）要求 AAL2。

## 会话
- 会话存于 sessionStorage；20 分钟提示、30 分钟自动退出；退出清理本地状态。

## 角色
- superadmin / admin / editor / consultant，权限以数据库 user_roles 为准；后端始终二次校验，前端隐藏仅辅助。

## 安全
- 后台不缓存（建议服务器配置 Cache-Control: no-store）；不被 iframe 嵌入；严格 CSP（见 deploy/headers）。
- 列表手机号始终脱敏；完整联系方式仅详情 + AAL2。
