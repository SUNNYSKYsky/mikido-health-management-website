# 美希堂健康管理集团官网

> 高端健康管理、日本医疗资源咨询、健康陪跑、高尔夫健康之旅与线下私享活动的多页面品牌官网项目。

**🔗 在线预览（GitHub Pages）**：`https://YOUR_GITHUB_USERNAME.github.io/mikido-health-management-website/`
> 上传 GitHub 并在 Settings → Pages 启用后，将上面占位替换为你的真实地址（步骤见 [docs/GITHUB_PAGES_DEPLOYMENT_GUIDE.md](docs/GITHUB_PAGES_DEPLOYMENT_GUIDE.md)）。

---

## 🖥️ 网站预览

![首页 · 桌面端](docs/screenshots/01-home-desktop.png)

| 桌面端 | 手机端 |
|---|---|
| ![首页桌面](docs/screenshots/01-home-desktop.png) | ![首页手机](docs/screenshots/02-home-mobile.png) |

> 更多页面截图见 [docs/SCREENSHOT_INDEX.md](docs/SCREENSHOT_INDEX.md)（核心服务 / 健康管理体系 / 高尔夫健康之旅 / 慧静汇 / 家庭健康生活 / 联系页 / 导航与页脚）。

---

## 👩‍💻 我的职责

- 官网信息架构与多页面规划
- 文案与内容结构、内容层级设计
- 页面视觉设计（深蓝 / 香槟金 / 暖白 高端医疗健康风格）
- HTML / CSS / JavaScript 前端开发
- 响应式适配（桌面 / 平板 / 手机）
- 素材整理与图片处理规划
- AI 辅助开发与人工判断、迭代
- 医疗内容合规处理（资源咨询口径，不做疗效承诺）
- 后台与本地数据架构的探索性规划、外包交接与部署规划（非核心，详见文末折叠说明）

## ✨ 项目亮点

- **完整多页面品牌官网**（14+ 个正式页面，统一视觉系统）
- **高端克制的视觉语言**：深蓝主色 + 香槟金点缀 + 大留白
- **响应式**：≤1024px 抽屉式导航，≤768px 单列，无横向溢出
- **内容合规**：医疗相关统一为"资源咨询 / 资料整理 / 预约协助 / 医生评估后决定"
- **作品集友好**：纯静态、相对路径，可直接 GitHub Pages 在线预览

## 🗂️ 主要页面

首页 index.html · 关于美希堂 about.html · 核心服务 services.html · 健康管理体系 health-system.html · 日本医疗资源与再生医疗咨询 japan-medical.html · 慧静汇 huijinghui.html · 高尔夫健康之旅 golf.html · 家庭健康生活 family-health.html · 联系我们 contact.html · 医疗资讯 news.html · 常见问题 faq.html · 客户案例 cases.html · 日本高端精密体检 exam.html · 创始人 founder.html

## 🧰 技术栈

- **前端**：原生 HTML5 + CSS3（CSS 变量 / Grid / Flex / 响应式断点）+ 原生 JavaScript（无框架）
- **交互**：IntersectionObserver 滚动动效、移动抽屉菜单、FAQ 折叠、图片兜底
- **托管**：静态托管（GitHub Pages / Nginx / OSS+CDN 均可）
- 详见 [TECH_STACK.md](TECH_STACK.md)

## ▶️ 本地预览

```bash
# 任选其一
# 1) 直接双击 index.html
# 2) 本地静态服务器
python -m http.server 8080   # 然后访问 http://localhost:8080/index.html
```

## 📌 当前状态

- ✅ 前端官网完整、可在线预览（本仓库为**展示版**）
- ℹ️ 公开预览为**静态官网展示环境**：不连接真实生产数据库、不包含真实密钥、联系表单为展示模式（不提交、不保存）。
- 后端、Supabase、RLS、TOTP 等仅作为**项目源码与架构能力展示**保留，未连接真实生产数据。

---

## 📚 文档导航

- [PROJECT_CASE_STUDY.md](PROJECT_CASE_STUDY.md) — 项目案例（背景 / 信息架构 / 设计策略 / 成果）
- [FEATURES.md](FEATURES.md) · [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) · [TECH_STACK.md](TECH_STACK.md)
- [LOCAL_DEVELOPMENT_GUIDE.md](LOCAL_DEVELOPMENT_GUIDE.md) · [docs/GITHUB_PAGES_DEPLOYMENT_GUIDE.md](docs/GITHUB_PAGES_DEPLOYMENT_GUIDE.md) · [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
- [AI_ASSISTED_DEVELOPMENT_NOTES.md](AI_ASSISTED_DEVELOPMENT_NOTES.md) · [PROJECT_HANDOVER_NOTES.md](PROJECT_HANDOVER_NOTES.md)
- [SECURITY_REDACTION_LOG.md](SECURITY_REDACTION_LOG.md) · [LARGE_FILES_AND_ARCHIVES.md](LARGE_FILES_AND_ARCHIVES.md) · [README_GITHUB_UPLOAD.md](README_GITHUB_UPLOAD.md)

---

<details>
<summary>后台与技术探索（非核心展示）</summary>

本项目曾进行本地 Supabase 后端架构探索，方向包括管理员登录、角色权限、TOTP、多环境配置与表单线索管理等。当前仅保留为源码与技术规划记录，未连接真实生产环境，未包含真实数据库、真实客户数据、真实账号或密钥，不作为本作品集的主要展示内容，也不代表可直接投入正式业务。概览见 [BACKEND_OVERVIEW.md](BACKEND_OVERVIEW.md)。

</details>
