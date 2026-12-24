# dsh-novel-image 详情

## 0.5.0 使用与兼容说明

- 首次读取旧作品不自动改写数据。0.5.0 沿用 0.4.8 的 `boundaryVersion=2`。从 0.4.7 或更早版本升级时，请重新编译并按新包重新导入首稿。确认调整旧章号后也需要重新编译，旧图片和旧记录仍在原目录。
- 普通设定读取会隐藏范围外及无法核实的引文。面板的“查看完整档案”供作者核对原始内容，可能含后文。重抽省略章节上限会沿用当前范围，显式提高上限只能到已导入的章节。旧引文能唯一匹配时更新章号，无法核对的项目不参与提示词。作者仍需检查同句重复、语义变化和人为改写。
- `image_incremental_plan` 的 `contentAffectedPacks` 表示变更落在包的章节范围内，`affectedPacks` 表示应用后需要重新编译的现行包。规划和应用请使用相同的 `maxChapterIndex` 与 `reextract`。先更新正文、未重抽时，可以按当前范围重新抽取，或再传同一正文并设置 `reextract=true`。
- 面板显示已选连接、模型或工作流、提示词包、章节上限及引用图片。取消、换绑或替换所选图片后，请重新编译。已经开始发送的请求无法保证撤回。自然语言模板的参考图容量为 0，编译时请留意丢弃提示。
- 新建连接与编辑所选连接分开。编辑同一端点时，凭据留空保留原有有效引用。更换端点请重新填写引用或另建连接。模型工具不得覆盖已有凭据配置。
- `image_retry_job` 支持 `recoverOnly=true`。此模式只取回已知 ComfyUI 任务，缺少原编号时拒绝操作。有远端编号时默认执行查询与下载。需要重画时另传 `regenerate=true`，可能再次计费，两项不能同时启用。连接或工作流与原快照不符时，请先核对原服务。旧任务缺少快照时仅供查看。OpenAI 兼容同步请求没有可据此恢复的远端任务编号。
- 图片校验检查容器结构、关键字段和声明类型，未对所有像素做解码。读图需返回明确的 `vision:true`。锁定项缺失或未确认时总评至少为 major。两次审稿只有一侧有结论的项目列入 `unchecked`。

### 已知限制

长章以章节标题划分，内部约 3,000 字符的处理段共用原章号。没有标题的文本视为一章。大量历史任务仍按文件扫描。首次导入及多图结果入库遇到磁盘异常时仍可能留下部分文件。旧引文的原句存在不保证每个模型推断都有充分依据。参考图撤销、去重与中断保护以单 Host 为前提，外部服务的实际执行及计费以其记录为准。

## 定位

DSH 小说插件系列的“视觉设定”层。它不训练模型，也不自动出图；它做三件事：

1. 从正文抽取**有原文依据**的视觉锚点；
2. 把锚点编译成**不同生图工具能直接吃**的提示词包；
3. 把外部首稿**导回来读图对照**，生成修改提示词。

## 0.5.0 插图工作流

- 旧作品继续沿用原来的分段方式。完整可见时可以在「设定」预览旧章号，仅相邻同标题段允许合并。确认会检查预览令牌和设定版本，再保存备份，更新章节、证据、变体和场景的引用。不会补回旧导入已裁掉的文字。旧版切段时丢弃的空白无法推断，合并段之间插入换行。若再次增量导入完整原稿，请先核对差异。
- 单张插图可指定 `sceneId`、`chapterIndex`、顺序排列的 `characterIds` 和 `shot`。镜头可选 `auto`、`wide`、`medium`、`close`、`pov`。章首候选仅供正文中未找到高分场景的章节使用。角色归属记录按章节内容和分句匹配，改稿后可能需要重新确认。
- 同一工作区、作品和设定版本下，计划按场景、人物顺序、镜头、工具、风格及是否包含草稿去重。每项预算为手填的人民币单价。编译不发起生图，单张提交时仍检查目标和参考图。设定变更后过期项仅保留移出入口。参考图被撤回后可调整计划并重新编译。已发往外部的请求无法撤回。
- 对照图必须来自同一提示词包。再次打开时会检查章节范围、当前设定、对应参考图以及首稿文件内容。修改词只保存当前稿的最近一次修改意见，不直接改动原图。两图分别完成读图后可比较审稿结果。
- 恢复旧章号前应关闭相关宿主并复制整部作品目录。备份 JSON 含合并前的 work、canon 和 chapters。先在隔离副本还原 work.json、canon.json 和对应 source 文件，核验哈希及引文后再决定是否替换。备份后新增的记录另行保留。

## 0.1 工作流

### 1. 导入正文

- 工具：`image_import_text`
- 参数：`dir`（工作区）、`title`、`text`、`maxChapterIndex`（剧透边界）、`characterNames`（建议显式给）。
- 结果：作品 + 初版视觉设定；每条锚点带章节号与原文引文。

### 2. 审阅视觉设定

- 工具：`image_get_canon`
- 每条锚点有 `status`：`draft / confirmed / locked / rejected`。
- 用 `image_update_anchor` 做决定；锁定后重新抽取不会覆盖。
- 章节备注：`fromChapter` / `toChapter`；完整角色变体见 0.2 的 `variants[]`。

### 3. 编译提示词包

- 工具：`image_compile_prompt`
- `task`：`cover / portrait / scene / sheet`
- `profileId`：`natural-zh / natural-en / sd-tags / midjourney / comfyui / generic`
- `platformId`：封面平台预设（`qidian / fanqie / jinjiang / weread / douban / kdp / apple-books`）
- 结果：`positive / negative / parameters / referencePlan / workflowBindings`，以及 `warnings`。
- 0.1 只输出提示词，不发网络请求、不调用生图 API。

### 4. 一键带走

- 工具：`image_export_prompt`
- `format=text`：可直接粘贴的完整包（比例 + 提示词 + 负面 + 参考图说明 + 注意）。
- `format=markdown`：给人看。
- `format=json`：存档/程序用。

### 5. 导入首稿并读图回改

- `image_import_draft`：给 `path` 或 `dataBase64`，可关联 `packId`。
- `image_critique_draft`：当前模型必须支持图片输入；输出：
  - `anchorChecks[]`：每条锁定/确认锚点的 `matched / partial / missing / wrong / unclear`；
  - `compositionChecks[]`：标题安全区、文字乱码、缩略图、多人、正脸、姿态；
  - `styleChecks[]`：媒介、配色、光影、AI 感；
  - `keep / fix / add / unclear`。
- `image_revise_draft`：输出两版修改提示词：
  - `editPrompt`：保留构图，改局部（适合封面/图生图/局部重绘）；
  - `regeneratePrompt`：改完整提示词重抽（适合立绘换姿态/表情）。
- 模型不支持看图：返回 `vision-model-required`，不会编造审稿结论。

## 0.2 新增

- **显示名**：侧栏显示名“视觉设定”，Tab“设定”；内部 `canon` 领域名不变。
- **资产库**：`image_import_asset` / `image_list_assets` / `image_set_asset_reference`；可绑定角色、用途（face/full-body/outfit/style/scene/other）、许可/备注。
- **参考图计划**：`image_compile_prompt` 自动读取已设参考图，按 profile 上限生成 `referencePlan.slots`；超限丢弃并在 `warnings` 说明。粘贴块/Markdown 会列出参考图。
- **回改历史**：`image_list_critiques`；`image_compare_critiques` 按锚点分类 `resolved / persisting / introduced / unchanged`。
- **风格学习**：`image_analyze_style` 让视觉模型分析一张封面/人物设计图，存成风格档案（媒介/配色/构图/标题区/排版/光影/正负向前缀）；`image_compile_prompt` 接 `styleId` 套用。**推理时提取，不训练模型。**
- **三种导入入口**：选文件、选文件夹（最多 20 张）、联网搜索（`image_search_references`，只返回链接，不自动下载）。
- **侧栏底色**：20 种底色，localStorage 记忆。
- 右栏新增「资产」Tab；回改 Tab 增加“对比上一版”。

## 0.3 / 0.4 任务与连接器

- **Provider**：`image_list_providers` / `image_save_provider` / `image_test_provider`；mock、ComfyUI、OpenAI 兼容、manual；只存端点/模型/workflow/credentialRef，不存明文 Key。
- **任务**：`image_submit_job` / `image_job_status` / `image_list_jobs` / `image_cancel_job` / `image_retry_job`；状态机 `queued → submitting → running → succeeded/failed/cancelled`；已有 ComfyUI 远端编号时默认取回原任务。确认重新生成后才会为该结果另建任务。
- **ComfyUI**：workflow 模板（`image_save_workflow` / `image_list_workflows`）、`/prompt`、`/history`、`/view`、`/upload/image` 参考图、`{{positive}}/{{negative}}/{{width}}/{{height}}/{{seed}}/{{ref_image}}` 绑定。
- **OpenAI 兼容**：`/v1/images/generations` 与 `/v1/images/edits`（单参考图）；`credentialRef=env:NAME`；429 自动重试（只 429）。
- **增量**：`image_incremental_plan` / `image_apply_incremental`；重抽保留 locked/confirmed 锚点与变体。
- 真实网络实测后置；0.4 的自动重试只覆盖 429，5xx/超时不自动重试。

## 0.4.7 升级与使用

- 旧提示词包缺少章节边界校验标记。请从当前作品重新编译，再导出、读图或提交。旧包和资产保留。
- 新作品未设章节上限时，增量导入可跟随新增章节。旧版没有记录上限的来源，默认沿用原上限。先用 image_incremental_plan 查看 excludedChapters，确认后在规划和应用时传入相同的 maxChapterIndex。需要新章设定时启用 reextract。单独收窄过的设定范围在未指定新上限时保留。
- 只在凭据引用框填写 env:NAME。发现旧配置误填密钥时，在任务页选择该配置，展开“登记 / 修改 provider”并清除无效凭据。清除后请更换原密钥。程序不会自动扫描或改写旧配置。
- ComfyUI 第 1 张参考图沿用 {{ref_image}}，第 2 至 4 张依次使用 {{ref_image_2}}、{{ref_image_3}}、{{ref_image_4}}。每个槽位要出现在节点 inputs 中。缺少对应槽位时整项任务失败，参考图不上传。
- stopped-local 表示本地停止，不保证外部服务停止或退款。重试前请先检查远端。最小提交间隔在同一 Host 进程内按工作区和 provider 生效，包含 HTTP 429 重试。重启后重新计时。
- 单个 Host 内的面板和工具共享作品写入锁。增量写入期间的 incremental.pending.json 保存变更前的数据，成功后移除。发生中断时，下次访问该作品会尝试恢复。请勿用多个 Host 同时写同一工作区。

## 数据目录

```
.dsh-novel-image/
  works/<workId>/
    work.json               # 作品 + 章节索引
    source/<chapterId>.txt  # 本次导入的章节文本（私有副本）
    canon.json              # 视觉设定（revision）
    packs/<packId>.json     # 提示词包
    storyboard.json         # 当前作品的插图草稿、预算和编译包编号
    backups/numbering_*.json # 调整章号前的正文与设定
    drafts/<draftId>.json   # 首稿元数据、局部修改词，图片单独保存
    critiques/<id>.json     # 读图审稿报告
    revisions/<id>.json     # 修改提示词
    assets/index.json       # 资产索引（0.2）
    assets/<assetId>/...    # 参考图/约稿图（0.2）
    styles/<styleId>.json   # 参考图学习出的风格档案（0.2）
    jobs/<jobId>.json       # 生图任务（0.3）
  workflows/<id>.json     # ComfyUI 模板（0.3）
  profiles/providers/<id>.json # 生图 provider（0.3）
```

`profiles/providers/<providerId>.json` 存 provider profile；旧版本为 0.3a 占位，现含能力/重试/限速字段。

## 边界

- 只写 `.dsh-novel-image/`。
- 不读其他 `.dsh-novel-*` 目录；正文/角色卡需要显式导入。
- 不回写正文、角色卡、读者档案。
- 图片只存本地 + DSH attachment store；调用视觉模型前会提示图片会发给当前模型。
- 不内置越狱/绕过上游安全策略的话术。

## 已知限制

- 确定性抽取只认“句子里出现角色名”的外貌句；代词/跨句描写会漏。
- LLM 补充抽取只读前 6 章，避免一次烧太多 token；更多章节需分批。
- 标签方言是小词表翻译 + 原始中文兜底，不保证 SD 模型一定吃；复杂意象用自然语言包。
- 0.1 的“章节备注”不是完整变体系统；完整 overlay 在 0.2。
- 每次读图处理单张首稿，可对比两次审稿的锚点结论。
- 平台封面规格会变；预设带 `status/lastVerified`，发布前复核。

