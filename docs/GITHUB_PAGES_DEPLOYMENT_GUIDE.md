# GitHub Pages 部署指南（仅部署 site/ 前端）

本仓库通过 GitHub Actions 仅将 `site/` 目录（纯前端官网）发布到 GitHub Pages；
`admin/`、`backend/`、`docs/backend/`、`scripts/` 等仅保留在仓库中，**不进入在线网站**。

## 启用步骤
1. 仓库 **Settings → Pages**。
2. **Source** 选择 **GitHub Actions**（不要选 Deploy from a branch）。
3. 推送到 `main` 分支即自动触发工作流 `Deploy Frontend Portfolio to GitHub Pages`（也可在 Actions 页手动 Run workflow）。
4. 工作流仅上传 `./site` 作为部署产物。

## 查看与更新
- **查看部署**：仓库 **Actions** 标签 → 选最近一次运行 → 完成后在 `deploy` 步骤或 Settings→Pages 顶部看到网址：
  `https://YOUR_GITHUB_USERNAME.github.io/mikido-health-management-website/`
- **更新网站**：修改 `site/` 内文件 → 提交并推送到 `main` → 自动重新部署。
- **回滚**：在 Actions 中 re-run 之前成功的工作流，或 `git revert` 后再推送。

## 注意
- 在线网站只包含 `site/` 的前端页面，不含后台入口、数据库或密钥。
- 全部资源相对路径，兼容 Pages 子目录。
