# 静态安全检查清单（由 scripts/security-scan.ps1 自动执行）
- [ ] 无 .env / service_role / 密码 / token / api_key / 私钥
- [ ] 无原始未打码证书进入公开目录
- [ ] 无 backend/ migrations/ tests/ docs/backend/ 进入 deploy/public-site
- [ ] 无 href="#" 空链接（前端）
- [ ] 无 eval / 不可信 innerHTML 注入
- [ ] admin 页面 noindex
