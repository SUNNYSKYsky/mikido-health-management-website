# GitHub Pages 部署指南

1. 在 GitHub 新建仓库，将本展示版全部文件上传（或 push）。
2. 仓库 **Settings → Pages**：
   - **Source** 选择 `Deploy from a branch`；
   - **Branch** 选择 `main`（或 `master`），目录选 `/ (root)`；保存。
3. 等待 1–2 分钟，页面顶部出现站点地址：
   `https://YOUR_GITHUB_USERNAME.github.io/YOUR_REPOSITORY_NAME/`
4. 将该地址替换 README 顶部的"在线预览"占位链接。
5. 验证：首页可打开、导航可跳转、CSS/JS/图片正常、联系表单为展示模式（不提交）。

## 注意
- 所有路径均为相对路径，兼容 GitHub Pages 子目录。
- admin/ 与 backend/ 不在官网导航中引用；如不希望公开可在上传前移除（不影响前端展示）。
