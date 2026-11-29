# dsh-novel-image

[![npm](https://img.shields.io/badge/npm-v0.4.4-orange)](https://www.npmjs.com/package/dsh-novel-image)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/DrizzleGig/dsh-novel-image?style=social)](https://github.com/DrizzleGig/dsh-novel-image)

让小说里的角色和场景，拥有看得见的样子。

写小说时，你可能已经很清楚一个角色长什么样、某个场景是什么氛围，却很难把脑海里的画面准确地交给 AI。生成出来的人物不像原著，服装和细节前后不一致，想改一处又得推倒重来，最后还要自己整理图片、提示词和参考素材。

dsh-novel-image 是给小说作者用的视觉创作工作台：从正文提取角色与场景的视觉线索，整理设定、编写提示词、管理参考图、制作角色设定图和小说封面，并通过读图回改逐步接近你想要的画面。

画面由你决定，AI 负责协助实现。

## 它解决什么

- 通用 AI 封面/人物图“好看但不像这本书”；
- 同一角色换图就变脸、变装、变气质；
- 作者不会写提示词，也不知道该画哪一幕；
- 提示词绑定一个工具，换工具就作废；
- 封面没有标题安全区，缩略图糊、平台尺寸不合；
- 首稿出来“差一点”，却不知道该改哪一句。

## 从正文开始，而不是从通用模板开始

- 从正文抽取角色外貌、服装、标志物、场景与名场面线索；
- 每条设定保留**章节号 + 原文引文**，知道它从哪里来；
- 作者可以**锁定 / 改写 / 否决**，重新抽取不覆盖锁定项；
- 按“看到第 N 章”的剧透边界过滤，不提前泄露后期设定；
- 角色受伤、换装、年龄增长、伪装、身份揭露，用**章节变体**局部覆盖，不复制多份角色卡。

## 一份设定，适配不同生图工具

同一份视觉设定，可以编译成：

- 自然语言中文 / 英文；
- Stable Diffusion / Danbooru 标签；
- Midjourney 参数格式；
- ComfyUI workflow 绑定；
- 通用手工粘贴包。

支持复制主提示词、完整带参包、Markdown 与 JSON，不必为每个工具重写一遍。

## 生成之后，还能继续改

导入外部 AI 生成的首稿后，视觉模型会对照视觉设定逐条检查：

- **Keep**：保留满意的部分；
- **Fix**：修正不合适的部分；
- **Add**：补充缺少的细节。

再选择 **Edit**（保留构图改局部）或 **Regenerate**（改完整提示词重抽）。  
v1→v2 会标出哪些问题已解决、哪些还在、哪些新引入，改完知道有没有变好。

## 建立自己的视觉资产库

- 导入约稿图、参考图、风格图，绑定角色与用途；
- 设为参考图后，编译提示词包自动生成参考图槽位；
- 按工具上限分配参考图，超限会明确 warning；
- 结果图自动进入资产库，可继续设为参考或用于下一轮回改。

## 学习你喜欢的视觉风格

导入封面/人物设计图，视觉模型在推理时提取媒介、配色、构图、标题区、排版、光影与正负向前缀，存成风格档案，编译时套用。

**不训练模型，不修改模型权重**；它只是把参考图变成可复用的提示词工程资产。

## 制作小说封面

- 平台尺寸/比例预设：起点、番茄、晋江、微信读书、豆瓣、KDP、Apple Books；
- 标题安全区、主体位置、缩略图可读性检查；
- 多人、书名过长、平台未核实等风险提示；
- 本地 Canvas 叠书名/作者名，导出 PNG；
- 120px 缩略图预览，发布前先看小图。

## 右栏工作台

DSH 右栏提供 6 个 Tab：

| Tab | 用途 |
|---|---|
| 设定 | 角色/场景视觉锚点、锁定/改写/否决、章节变体 |
| 提示词 | 任务/工具/风格选择，编译与导出提示词包 |
| 回改 | 导入首稿、读图对照、生成修改提示词、v1→v2 对比 |
| 资产 | 导入/管理图片资产，设置参考图，学风格 |
| 封面 | 构图方案、安全区、Canvas 叠字、缩略图 |
| 任务 | 提交生图任务、查看/取消/重试、provider 测试 |

侧栏提供 20 种底色，按自己的工作习惯调整。

## 连接你使用的生图工具

插件不内置生图服务，但可以通过任务连接器接入外部服务：

- **ComfyUI**：`/prompt`、`/history`、`/view`、`/upload/image`，workflow 占位符绑定；
- **OpenAI 兼容**：`/v1/images/generations`，有参考图时走 `/v1/images/edits`；
- **Mock**：离线测试任务链路，不联网。

0.4 版本包含：图片编辑（Edits）支持、任务失败重试、Provider 连通性测试、HTTP 429 重试与最小提交间隔。  
真实 ComfyUI/OpenAI 连接需要你配置端点与凭据（`credentialRef=env:NAME`），插件不保存明文 Key。

## 安装

```bash
npm i dsh-novel-image
```

或在 DSH 的「插件 → 添加插件」选择本目录。装好后在右栏打开「图像」标签。

## 使用边界

- **不训练模型**：风格学习是推理时特征提取，不训练模型、不做 LoRA；
- **不内置生图**：图片生成需要连接外部工具或你显式配置的服务；
- **不自动调用外部 API**：由作者配置并发起任务；
- **只写工作区 `.dsh-novel-image/`**；
- **不读其他 `.dsh-novel-*` 目录**；
- **不写回正文/角色卡**，不回写其他插件的创作数据。

## 验证与当前状态

当前版本包含 **47 项 Node 测试**。

| 阶段 | 模拟验收 |
|---|---|
| 0.1 | 13/13 |
| 0.2 | 5/5 |
| 0.3a | 6/6 |
| 0.3b/c | 4/4 |
| 0.4 | 3/3 |

以上是自动化测试与模拟验收结果，**不代表所有外部服务和图形界面均已完成真实环境验证**。真实 ComfyUI、OpenAI 服务连接及 GUI 实测仍需后续验证，不应理解为已经全量跑通。

## 共同作者

0.4.4 共同作者：<a href="https://github.com/MiyueWinter"><img src="https://github.githubassets.com/favicons/favicon.svg" width="14" height="14" alt="GitHub"> MiyueWinter</a> —— 文案、测试、设计与开发。

## 喜欢它?

如果「dsh-novel-image」帮你把小说里的角色和场景变得更接近你想象的样子，欢迎在 <a href="https://github.com/DrizzleGig/dsh-novel-image"><img src="https://github.githubassets.com/favicons/favicon.svg" width="14" height="14" alt="GitHub"> GitHub</a> 点亮 ⭐，也欢迎 <a href="https://github.com/DrizzleGig/dsh-novel-image/issues">Issue</a> 或 <a href="https://github.com/DrizzleGig/dsh-novel-image/pulls">PR</a>。

## 许可证

MIT License，见 [LICENSE](LICENSE)。

---

> README 与市场简介会由作者再修改后确定；当前版本只保证技术事实与链接准确。
