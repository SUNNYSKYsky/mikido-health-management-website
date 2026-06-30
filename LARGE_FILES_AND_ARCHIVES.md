# 大文件与图片优化说明

## miki-founder（创始人照片）
- **原图保留**：`assets/images/miki-founder.jpg`（约 24MB，完整素材，未删除）。
- **GitHub Pages 使用优化版**：`site/assets/images/miki-founder-web.jpg`（约 49KB，900px 宽，清晰、未明显损坏画面）。
- **site/ 内已移除 24MB 原图**，仅保留 web 优化版；`site/founder.html`、`site/about.html` 等已改为引用 web 版。
- 优化原因：避免 GitHub Pages 在线官网加载 24MB 大图，提升打开速度；原素材仍完整保留于仓库根 `assets/`。

## 其余说明
- 已排除：历史 ZIP、备份目录、原始素材库、Word/PPT 原件、重复根目录图片、node_modules、.git 历史。
- 如需进一步优化：可对其余图片统一转 WebP 并补 width/height、对非首屏图片 lazy-load。
