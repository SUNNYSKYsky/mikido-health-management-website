# 部署指南（通用静态托管）

- 任意静态托管均可：GitHub Pages / Nginx / Netlify / Vercel(静态) / OSS+CDN。
- 上传根目录需包含 index.html、css/、js/、assets/、其余页面。
- 正式业务上线（含后端）需另行配置 Supabase 与密钥，见 backend/ 内文档（非本展示范围）。
- 上线前建议压缩大图（见 LARGE_FILES_AND_ARCHIVES.md）。
