# CHANGELOG

## 0.5.0 (2026-12-24)

- 侧栏增加长章目录和旧章号映射预览。原章号与内部处理段分开，旧书由作者选择并确认合并。
- 增加角色视觉档案、别名筛选、多角色归属确认、按章换装差异和冲突提醒。
- 支持名场面直编、同框顺序和镜头选择。全书计划可按章多选、调整单幕预算、批量生成本地草稿，逐项核对提交。
- 回改页可恢复同一提示词包的两版图片、对照审稿并分别保存局部修改词。
- 修复旧章号勾选反馈延迟、被忽略的多人描写重新进入提示词、计划变化后误用旧包等问题。重新打开草稿时核对参考图的绑定与内容。
- 升级不会自动合并旧章号。确认调整会先备份原始章节和设定，随后需要重新编译旧包并重新准备相关计划。

## 0.4.8 (2026-12-20)

- 重抽前、逐章调用模型前和提交设定时核对版本，省略上限时沿用已有设定范围。面板和工具按范围返回设定，作者可单独查看完整档案。
- 正文变动后校验旧引文并重新定位，待复核项目不参与编译。支持同一正文补抽、纯标题改动、变体状态继承及超限提示。
- 提示词包增加所选参考图绑定与内容校验。取消或换绑后须重新编译。工作流在上传前检查所有变量。
- 新建连接使用独立编号。编辑已有连接须显式选择。模型工具不能覆盖含凭据的配置。目标模型、端点或工作流变化后不复用旧任务。
- ComfyUI 可以按原远端编号取回结果。受理状态不明时提示核实，重新生成需要显式选择。面板显示本次发送范围和参考图，慢轮询不再覆盖未完成的请求。
- 修正左右分栏标题区、空读图结果、锁定项漏检总评、缺项统计及图片结构校验。
- 旧作品与资产保留。0.4.7 及更早的提示词包需要重新编译。旧任务缺少原目标快照，保留历史供人工核对。
- 验证范围为离线测试和模拟服务。真实 DSH 宿主、GUI、真实模型和付费服务仍待验证。

### 已知问题

- 长章仍按约 3,000 字符分段编号，使用章节上限前请核对实际范围。
- 任务列表仍会扫描全部历史文件。损坏的任务或提示词包记录可能阻断同一作品的操作。
- 首次导入或多图保存遇到磁盘异常可能留下部分文件。图片校验只检查容器结构和类型。
- 原文引文仍需作者核对。已发出的请求无法保证撤回，任务恢复取决于原服务是否保留结果。

## 0.4.7 (2026-12-20)

- 保存前校验凭据引用，列表隐藏历史值。旧配置含误填值时，侧栏可清除。若曾粘贴真实密钥，请在服务商处更换。
- 编译、导出、提交、读图与回改统一检查作品、设定版本和章节范围。旧包保留，升级后须重新编译。
- 新作品区分默认章数与作者设置的上限。旧作品沿用原上限，可用 maxChapterIndex 显式提高。重抽保留作者否决和锁定范围。
- 增量写入按作品串行，冲突前复核版本，写入失败或中断后通过恢复记录还原。
- 生图支持本地停止、跨作品的同 provider 请求间隔及 ComfyUI 多参考图绑定。外部任务仍有可能在远端执行。
- 修复侧栏风格丢失和切换作品后残留旧包。版本标识来自实际加载的包。
- 验证限离线模拟，真实宿主、GUI、付费接口仍待实测。

## 0.4.6 (2026-11-30)

- README 增加「和其他小说工具的区别」段与选型页链接；首屏未改。
- 无运行时代码变更；47 项测试不变。

## 0.4.5 (2026-11-30)

- README 的「共同作者」「喜欢它？」「许可证」全部改为内嵌 Markdown 链接，确保 MiyueWinter / GitHub / Issue / PR / LICENSE 可点击。
- npm badge 更新为 0.4.5；47 项测试不变。

## 0.4.4 (2026-11-30)

- **修复 npm 安装缺补丁**：`package.json.files` 加入 `cordis.patch.yml`，`npm pack` 确认 tarball 包含该文件；市场 PR 复核项。
- `package.json` 增加 `contributors`：MiyueWinter（文案、测试、设计与开发）。
- README npm badge / 共同作者版本更新到 0.4.4。
- Node 测试 47 项。

## 0.4.3 (2026-11-28)

- **修复插件页 locale 元数据报错**：重写 `locale/en.json` / `locale/zh-CN.json` 为单行合法 JSON，并新增 `test/locale.test.mjs` 防回归。
- 发布准备：README 增加 npm/MIT/GitHub stars badge、共同作者、喜欢它、许可证段；市场简介草稿落盘，待作者确认。
- 最终代码审查（DSH 自查 + Codex 审查）修复项见 `docs/最终代码审查-2026-11-28.md`。
- **Codex 审查修复**：并发提交用 `withLock` 防重复 job；`submitting` 取消改标 `stopped-local`；OpenAI 图片重定向逐跳校验；ComfyUI provider 测试不再依赖 workflow。
- **安全/边界**：Host 工具移除 `credentialRef`（凭据只能界面设置）；模型路径导入限制在工作区；图片流式限长 + 签名校验；IPv6/重定向 SSRF 拦截。
- **任务/封面**：ComfyUI 失败状态解析；封面安全区/色带统一、长标题省略、版本徽标 0.4.3；变体反向区间拒绝；旧 pack 按 source contentHash 拒绝。
- Node 测试 47 项。

## 0.4.2 (2026-11-28)

最终代码审查修复：

- 变体锚点改用新 `anchorId`，避免与基础锚点重复。
- 失败/取消/本地停止的旧 job 不再阻塞同 pack/provider 的新提交；成功/运行中的仍幂等。
- `image_submit_job` 增加 `stale-pack` 校验：pack 的 canon revision 与当前不一致时拒绝提交。
- OpenAI 返回的图片 URL 只允许 https + 公网主机，拒绝 localhost/私网（降低 SSRF）。
- 旧代码/错误文案中的“视觉圣经”统一改为“视觉设定”。
- `appendJobEvent` 支持 patch（重试 attempts）；`findJobByKey` 跳过失败终态。
- `image_cancel_job` 不再固定用 mock adapter：按真实 provider 请求取消；无法确认时标 `stopped-local`。
- Node 测试 39 项；0.4 模拟验收 3/3。

## 0.4.1 (2026-11-28)

- **429 自动重试**：provider `maxAttempts`（1–5）+ `retryDelayMs`；只在 HTTP 429 重试，网络超时/5xx 不自动重试，避免重复计费；job 事件记录 `retry`，`attempts` 递增。
- **最小提交间隔**：provider `minIntervalMs`；同一 provider 连续提交时等待，最多等 10s。
- **任务 UI**：provider 表单增加最大尝试/重试间隔/最小间隔；任务列表显示尝试次数。
- Host 工具仍 36 个；Node 测试 36 项。

## 0.4.0 (2026-11-28)

- **OpenAI 兼容参考图/编辑**：`/v1/images/edits` multipart；provider 能力 `edit + referenceImages`；参考图来自资产库；只支持 1 张（更多在后续）。
- **任务重试**：`image_retry_job` 把 failed/cancelled/stopped-local 任务按原 pack/provider 重跑为新 job，保留 `retryOf`；成功任务不可重试。
- **provider 连接测试**：`image_test_provider`；ComfyUI `/system_stats`、OpenAI 兼容 `/v1/models`、mock 本地 OK；不出图。
- **任务 UI**：provider “测试连接”、失败任务“重试”、OpenAI “支持参考图/编辑”开关。
- Host 工具 36 个；Node 测试 35 项。
- 不包含：真实网络实测、OpenAI 多参考图/遮罩编辑、模型训练/LoRA。

## 0.3.0 (2026-11-28)

### 0.2 剩余

- **角色设定图任务**：`task=sheet`，三视图 + 表情小图构图；提示词/UI 任务选项同步。
- **封面构图方案**：`image_cover_plan`；平台尺寸、顶部/底部/中部/左右分栏安全区、缩略图检查、多人/书名过长/未核实平台风险。
- **封面工坊**：侧栏「封面」Tab；选底图、平台、版式，本地 Canvas 叠书名/作者名，导出 PNG；安全区虚线预览 + 120px 缩略图。
- **完整角色变体**：`variants[]`（label/fromChapter/toChapter/reason/anchors）；激活时同 kind 的 base 锚点被变体替换；`image_add_variant` / `image_remove_variant`；设定 Tab 可增删。
- 0.2 剩余完成后 Node 测试 23 项。

### 0.3a

- **ProviderProfile**：`image_list_providers` / `image_save_provider`；只存端点/模型/workflow/credentialRef，不存明文 Key。
- **任务状态机**：queued → submitting → running → succeeded/failed/cancelled；cancel-requested、unknown/reconciling 预留。
- **JobStore**：`works/<workId>/jobs/<jobId>.json`，事件追加、idempotencyKey、结果资产 id。
- **Mock adapter**：0.3a 无网络；提交 PromptPack → 生成 fixture PNG → 入资产库；重复提交同一 pack/provider 返回同一 job。
- **连接器骨架**：`ComfyUIAdapter`（/prompt、/history、/view、workflow 占位符绑定/节点校验）与 `OpenAICompatibleAdapter`（b64_json/url、运行时 Key）；0.3 只落骨架与 mock fetch 测试，未接真实网络。
- **增量接口**：`image_incremental_plan` 对比章节 hash，列出新增/修改/删除与受影响 pack；不自动重抽。
- `image_submit_job` / `image_job_status` / `image_list_jobs` / `image_cancel_job`；不接真实 ComfyUI/API（0.3b/0.3c）。
### 0.3b ComfyUI

- provider kind `comfyui` 接入任务服务：workflow 模板保存/读取（`image_save_workflow` / `image_list_workflows`），提交 `/prompt`、轮询 `/history`、下载 `/view`。
- workflow 占位符绑定（positive/negative/width/height/seed）与节点校验；空 negative 合法。
- 参考图：支持 `/upload/image` 上传 + workflow `{{ref_image}}` 绑定；无占位符或 provider 能力不足时明确拒绝（`reference-unsupported`）。

### 0.3c OpenAI 兼容

- provider kind `openai-compatible`：`/v1/images/generations`，支持 b64_json/url；Key 通过 `credentialRef=env:NAME` 读取，不落盘。
- 端点只允许 https 或显式 localhost；下载限 20MB。

### 0.3d 任务 UI

- 侧栏新增「任务」Tab：提交当前提示词包、provider 选择/登记、任务列表、取消/刷新、错误与结果资产提示。

### 0.3e 增量

- `image_incremental_plan`（只读计划）+ `image_apply_incremental`（确认更新章节/source，可选 reextract）。
- 重抽合并保留 locked/confirmed 锚点与角色变体；旧资产/pack 不删除。

- Host 工具 34 个；Node 测试 33 项。
- 不包含：真实 ComfyUI/API 实测、ComfyUI 参考图上传、模型训练/LoRA、自动批量整本插图。

## 0.2.1 (2026-11-28)

- **风格学习（推理时）**：`image_analyze_style` 用视觉模型分析封面/人物设计图，提取媒介、配色、构图、标题区、排版、光影、正负向前缀，存成风格档案；`image_compile_prompt` 接 `styleId` 套用。不训练模型。
- **三种导入入口**：侧栏「资产」支持选文件、选文件夹（最多 20 张）、联网搜索（返回参考链接，不自动下载版权图）。
- **侧栏底色**：20 种底色选择，localStorage 记忆。
- **提示词 Tab**：新增“套用风格档案”选择；资产卡片可“学这张的风格”。
- Host 工具新增 `image_analyze_style`、`image_list_styles`、`image_search_references`（共 21 个）。
- Node 测试 16 项（新增风格档案提取/套用）。
- 不包含：自动生图、模型微调/LoRA、封面本地叠字。

## 0.2.0 (2026-11-28)

- **侧栏显示名**：由“视觉圣经”改为“视觉设定”，Tab 改为“设定”；内部 canon/领域名不变。
- **资产库**：导入约稿图/参考图/风格图；绑定角色、用途（正脸/全身/服装/画风/场景）、许可/备注；可设为/取消角色参考图。
- **参考图计划**：编译提示词包时按 profile 能力（如 SD 2–4 张、MJ 3 张）生成 `referencePlan` 槽位；超限丢弃并在 warnings 说明；粘贴块/Markdown 显示参考图。
- **回改历史与对比**：列出审稿历史；v1→v2 按锚点分类 `resolved / persisting / introduced / unchanged`，用于判断修改是否真的收敛。
- **Host 工具**新增：`image_import_asset`、`image_list_assets`、`image_set_asset_reference`、`image_list_critiques`、`image_compare_critiques`；右栏新增「资产」Tab。
- Node 测试 15 项（新增资产/参考图、审稿对比）；0.1 的 13/13 模拟验收继续作为回归基线。
- 不包含：自动生图 API、封面本地叠字、完整角色变体编辑器、LoRA 训练。

## 0.1.0 (2026-11-28)

- 首个可用版本：视觉设定抽取（确定性规则 + 可选 LLM 补充）、引文校验、锁定/改写/否决、章节备注、剧透边界。
- 提示词编译：自然语言（中/英）、SD/Danbooru 标签、Midjourney、ComfyUI JSON 草稿、通用手工包；粘贴块/Markdown/JSON 导出。
- 封面 brief：平台预设、标题安全区、缩略图检查；平台预设带核实状态。
- 首稿导入 + 读图回改：视觉模型对照 canon，输出 keep/fix/add 与 edit/regenerate 修改提示词；无视觉模型时明确报错。
- Host 工具 13 个；Node 测试 13 项；`npm run acceptance` 模拟验收 13/13（3 章 + 2 角色 + 三类提示词 + 首稿回改，不接自动生图）。
- 不包含：自动生图 API、资产库、封面叠字、v1/v2 对比链、LoRA 训练。





