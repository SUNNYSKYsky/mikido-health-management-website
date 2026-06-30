# GitHub 公开仓库安全扫描报告

## 结论
- 真实风险项：**0**（通过）。
- 无 .env / 真实 backend-config.js / admin/config.js / config.local.js；打包排除 node_modules / .git / *.zip。
- 无硬编码真实密钥 / JWT / 本机绝对路径残留。
- 联系表单为展示模式（不调用任何 API/Supabase）。

## 良性说明
- service_role/secret 仅为后端探索源码的环境变量名引用 / Postgres 角色名 / 文档，无密钥值。
- localhost 仅见于本地预览说明文档，属操作指引。

（无待处理项）
