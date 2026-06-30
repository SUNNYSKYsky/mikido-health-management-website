# 上传 GitHub 指引

1. （可选）先运行上传前安全扫描：`scripts/verify-before-github-upload.ps1`（应为 0 风险再上传）。
2. 在 GitHub 新建仓库（建议 Public 以启用 Pages）。
3. 本地：
   ```bash
   git init
   git add .
   git commit -m "美希堂官网作品集展示版"
   git branch -M main
   git remote add origin https://github.com/你的用户名/你的仓库.git
   git push -u origin main
   ```
   > 本机已执行 `git init`，但**未** push、未配置 remote、未读取你的 GitHub 凭据。
4. Settings → Pages 启用（见 docs/GITHUB_PAGES_DEPLOYMENT_GUIDE.md）。
5. 替换 README 顶部在线预览占位链接。

## 大图提醒
- 上传前建议压缩 assets/images/miki-founder.jpg（见 LARGE_FILES_AND_ARCHIVES.md）。
