# CTA 映射表

> 原则：仅"预约/咨询/联系/获取方案"类 CTA 指向 `contact.html?interest=...`；页面内跳转/服务详情跳转保持原功能，不一刀切。

| 页面 | CTA 文案 | 处理 | 目标 |
|---|---|---|---|
| 各页 | 预约私享咨询 / 预约咨询 / 立即咨询 | 改/确认 | contact.html?interest=对应服务 |
| index | 预约健康陪跑咨询 | 改 | contact.html?interest=健康陪跑计划 |
| exam | 预约体检咨询 | 改 | contact.html?interest=日本高端精密体检 |
| japan-medical | 预约顾问沟通 | 改 | contact.html?interest=再生医疗资源咨询 / 医疗翻译与陪同 |
| huijinghui | 报名/咨询 | 改 | contact.html?interest=慧静汇健康私享活动 |
| golf | 咨询高尔夫服务 | 改 | contact.html?interest=日本高尔夫健康之旅 |
| 各页 | 了解详情 / 了解更多（指向服务页/锚点） | 保持 | 原服务页 / 锚点 |
| news | 文章卡片 | 保持/动态 | article.html?slug=... |

> 说明：本轮后端任务以最小侵入为主，未批量改写既有 CTA 链接；上线前由前端按本表逐页核对落实（见 docs/backend 上线清单）。
