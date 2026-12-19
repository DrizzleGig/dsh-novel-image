window.__ModuleLoader__.load({
  id: "dsh-novel-image",
  factory(require) {
    const React = require("react");
    const h = React.createElement;

    /* remote contract mirrors lib/remote-contract.js */
    const scalar = (validate) => ({
      parse: (value) => { validate(value); return value; },
      safeParse: (value) => { try { validate(value); return { success: true, data: value }; } catch (error) { return { success: false, error }; } },
    });
    const sid = scalar((value) => { if (typeof value !== "string" || !value) throw new Error("bad sessionId"); });
    const obj = scalar((value) => { if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("bad options"); });
    const res = scalar((value) => { if (!value || typeof value !== "object") throw new Error("bad result"); });
    const codec = (type, schema) => ({ mode: "strict", typeSymbol: type, create: () => schema });
    const param = (name, schema) => ({ name, wire: name, source: "json", codec: codec(name, schema) });
    const invoke = (method, params) => ({
      id: `dsh-novel-image#imagePanel/${method}`,
      namespace: "imagePanel",
      service: "imagePanel",
      method,
      invocation: { kind: "direct" },
      parameters: [param("sessionId", sid), ...params],
      result: codec("ImageResult", res),
    });
    const REMOTE = {
      package: "dsh-novel-image",
      descriptors: [
        invoke("status", []),
        invoke("importText", [param("options", obj)]),
        invoke("getWork", [param("options", obj)]),
        invoke("extractCanon", [param("options", obj)]),
        invoke("getCanon", [param("options", obj)]),
        invoke("updateAnchor", [param("options", obj)]),
        invoke("compile", [param("options", obj)]),
        invoke("exportPack", [param("options", obj)]),
        invoke("importDraft", [param("options", obj)]),
        invoke("critiqueDraft", [param("options", obj)]),
        invoke("reviseDraft", [param("options", obj)]),
        invoke("listAssets", [param("options", obj)]),
        invoke("importAsset", [param("options", obj)]),
        invoke("setAssetReference", [param("options", obj)]),
        invoke("getAssetImage", [param("options", obj)]),
        invoke("listCritiques", [param("options", obj)]),
        invoke("compareCritiques", [param("options", obj)]),
        invoke("analyzeStyle", [param("options", obj)]),
        invoke("listStyles", [param("options", obj)]),
        invoke("searchReferences", [param("options", obj)]),
        invoke("coverPlan", [param("options", obj)]),
        invoke("addVariant", [param("options", obj)]),
        invoke("removeVariant", [param("options", obj)]),
        invoke("listProviders", []),
        invoke("saveProvider", [param("options", obj)]),
        invoke("submitJob", [param("options", obj)]),
        invoke("getJob", [param("options", obj)]),
        invoke("listJobs", [param("options", obj)]),
        invoke("cancelJob", [param("options", obj)]),
        invoke("retryJob", [param("options", obj)]),
        invoke("testProvider", [param("options", obj)]),
        invoke("incrementalPlan", [param("options", obj)]),
        invoke("applyIncremental", [param("options", obj)]),
        invoke("saveWorkflow", [param("options", obj)]),
        invoke("listWorkflows", []),
        invoke("listProfiles", []),
        invoke("platformPresets", []),
      ],
    };

    const TAB_ID = "dsh-novel-image";
    const TAB_KIND = "novel-image";

    const C = {
      bg: "var(--dsw-alias-bg-l0,#f7f6f2)",
      card: "var(--dsw-alias-bg-l1,#ffffff)",
      soft: "var(--dsw-alias-bg-l2,#f1efe9)",
      ink: "var(--dsw-alias-label-primary,#262b27)",
      muted: "var(--dsw-alias-label-secondary,#6b716a)",
      faint: "var(--dsw-alias-label-tertiary,#8d928b)",
      line: "var(--dsw-alias-border-l1,#e5e4de)",
      accent: "var(--dsw-alias-brand-primary,#3f6b55)",
      danger: "var(--dsw-alias-label-danger,#b7655c)",
      ok: "var(--dsw-alias-label-success,#4f8a6d)",
      warn: "var(--dsw-alias-label-warning,#c58a3d)",
      sans: '"Microsoft YaHei","PingFang SC",system-ui,sans-serif',
    };
    const S = {
      root: { padding: 14, background: C.bg, color: C.ink, fontFamily: C.sans, fontSize: 13, height: "100%", overflowY: "auto", boxSizing: "border-box" },
      title: { fontWeight: 700, fontSize: 16, margin: 0 },
      sub: { color: C.muted, fontSize: 11.5, lineHeight: 1.55, margin: "4px 0 10px" },
      card: { background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: 10, marginBottom: 10 },
      label: { color: C.muted, fontSize: 12, margin: "8px 0 4px" },
      input: { width: "100%", boxSizing: "border-box", border: `1px solid ${C.line}`, borderRadius: 8, padding: "6px 8px", fontSize: 12.5, background: C.card, color: C.ink, fontFamily: C.sans },
      area: { width: "100%", boxSizing: "border-box", border: `1px solid ${C.line}`, borderRadius: 8, padding: "6px 8px", fontSize: 12.5, background: C.card, color: C.ink, fontFamily: C.sans, minHeight: 90, resize: "vertical" },
      row: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" },
      primary: { border: 0, background: C.accent, color: "#fff", borderRadius: 8, padding: "6px 10px", fontSize: 12.5, cursor: "pointer", fontFamily: C.sans, minHeight: 30 },
      ghost: { border: `1px solid ${C.line}`, background: C.card, color: C.ink, borderRadius: 8, padding: "5px 9px", fontSize: 12, cursor: "pointer", fontFamily: C.sans, minHeight: 28 },
      tab: (on) => ({ flex: 1, border: `1px solid ${on ? C.accent : C.line}`, background: on ? C.soft : C.card, color: C.ink, borderRadius: 8, padding: "5px 4px", fontSize: 12, cursor: "pointer", fontFamily: C.sans }),
      pre: { whiteSpace: "pre-wrap", wordBreak: "break-word", background: C.soft, border: `1px solid ${C.line}`, borderRadius: 8, padding: 8, fontSize: 12, lineHeight: 1.55, maxHeight: 220, overflow: "auto", margin: "6px 0" },
      chip: (tone) => ({ display: "inline-block", borderRadius: 999, padding: "1px 7px", fontSize: 11, border: `1px solid ${tone}`, color: tone }),
    };
    const KIND = { face: "脸型", hair: "发型", eyes: "眼睛", body: "体型", skin: "肤色", clothing: "服装", prop: "道具", mark: "标志", action: "动作", color: "颜色", other: "其他" };
    const TASK = { cover: "封面", portrait: "立绘", scene: "插图", sheet: "设定图" };
    const TONE = { matched: C.ok, partial: C.warn, missing: C.danger, wrong: C.danger, unclear: C.faint, ok: C.ok, warn: C.warn, bad: C.danger, minor: C.warn, major: C.danger, info: C.faint, pass: C.ok, unusable: C.danger };
    const BG_THEMES = [
      { id: "paper", name: "素纸", bg: "#f7f6f2" },
      { id: "mint", name: "薄荷", bg: "#e8f3ec" },
      { id: "sky", name: "天青", bg: "#e7f1f7" },
      { id: "lavender", name: "薰衣草", bg: "#eeeaf7" },
      { id: "peach", name: "蜜桃", bg: "#f9ece4" },
      { id: "rose", name: "藕粉", bg: "#f8e9ee" },
      { id: "sand", name: "沙金", bg: "#f6f0df" },
      { id: "lemon", name: "柠檬", bg: "#f7f5dc" },
      { id: "sage", name: "鼠尾草", bg: "#edf0e6" },
      { id: "ice", name: "冰蓝", bg: "#e9f3f4" },
      { id: "lilac", name: "丁香", bg: "#f1ebf4" },
      { id: "coral", name: "珊瑚", bg: "#fbeae6" },
      { id: "seafoam", name: "海沫", bg: "#e6f2ee" },
      { id: "wheat", name: "麦田", bg: "#f7f1e2" },
      { id: "cloud", name: "云白", bg: "#f2f3f4" },
      { id: "blush", name: "胭脂", bg: "#fbe9e9" },
      { id: "stone", name: "石灰", bg: "#eceeee" },
      { id: "moss", name: "苔绿", bg: "#ebefe4" },
      { id: "ocean", name: "海盐", bg: "#e8f0f2" },
      { id: "plum", name: "梅子", bg: "#f3e9ef" },
    ];

    function unwrap(value) {
      if (value && typeof value === "object" && value.error) throw new Error(value.message || value.error);
      return value;
    }

    function Panel({ sessionId, remote }) {
      const [tab, setTab] = React.useState("canon");
      const [selected, select] = React.useState(null);
      const preferred = selected?.sessionId === sessionId ? selected.workId : "";
      // Remount all book-local state together. Late callbacks can only update
      // their unmounted book, even when switching from A to B and back to A.
      return h(WorkPanel, {
        key: JSON.stringify([sessionId, preferred]), sessionId, remote, tab, setTab,
        preferred, selectBook: workId => select({ sessionId, workId }),
      });
    }

    function WorkPanel({ sessionId, remote, tab, setTab, preferred, selectBook }) {
      const mounted = React.useRef(true);
      const jobRequest = React.useRef(null);
      React.useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
      }, []);
      const [phase, setPhase] = React.useState("loading");
      const [error, setError] = React.useState("");
      const [notice, setNotice] = React.useState("");
      const [busy, setBusy] = React.useState(false);
      const [data, setData] = React.useState(null);
      const [workId, setWorkId] = React.useState("");
      const [canon, setCanon] = React.useState(null);
      const [importTitle, setImportTitle] = React.useState("");
      const [importText, setImportText] = React.useState("");
      const [importMax, setImportMax] = React.useState("");
      const [importNames, setImportNames] = React.useState("");
      const [task, setTask] = React.useState("cover");
      const [profileId, setProfileId] = React.useState("natural-zh");
      const [platformId, setPlatformId] = React.useState("qidian");
      const [archive, setArchive] = React.useState(null);
      const [includeDraft, setIncludeDraft] = React.useState(true);
      const [compiled, setPack] = React.useState(null);
      const pack = compiled?.workId === workId && compiled?.input?.canonRevision === canon?.revision ? compiled : null;
      const [paste, setPaste] = React.useState("");
      const [draft, setDraft] = React.useState(null);
      const [draftPreview, setDraftPreview] = React.useState("");
      const [critique, setCritique] = React.useState(null);
      const [revision, setRevision] = React.useState(null);
      const [assets, setAssets] = React.useState([]);
      const [assetPreview, setAssetPreview] = React.useState("");
      const [assetCharacter, setAssetCharacter] = React.useState("");
      const [assetKind, setAssetKind] = React.useState("face");
      const [assetNote, setAssetNote] = React.useState("");
      const [critiqueHistory, setCritiqueHistory] = React.useState([]);
      const [comparison, setComparison] = React.useState(null);
      const [styles, setStyles] = React.useState([]);
      const [styleId, setStyleId] = React.useState("");
      const [searchQuery, setSearchQuery] = React.useState("");
      const [searchResults, setSearchResults] = React.useState([]);
      const [bgId, setBgId] = React.useState(() => {
        try { return localStorage.getItem("dsh-novel-image-bg") || "paper"; } catch { return "paper"; }
      });
      const [coverPlan, setCoverPlan] = React.useState(null);
      const [coverImage, setCoverImage] = React.useState("");
      const [coverTitle, setCoverTitle] = React.useState("");
      const [coverAuthor, setCoverAuthor] = React.useState("");
      const [coverLayout, setCoverLayout] = React.useState("top");
      const [coverResult, setCoverResult] = React.useState("");
      const [variantLabel, setVariantLabel] = React.useState("");
      const [variantFrom, setVariantFrom] = React.useState("1");
      const [variantTo, setVariantTo] = React.useState("");
      const [variantReason, setVariantReason] = React.useState("");
      const [providers, setProviders] = React.useState([]);
      const [jobs, setJobs] = React.useState([]);
      const [jobProvider, setJobProvider] = React.useState("mock");
      const [editing, setEditing] = React.useState(null);
      const [regenerateId, setRegenerateId] = React.useState("");
      const [providerLabel, setProviderLabel] = React.useState("");
      const [providerKind, setProviderKind] = React.useState("comfyui");
      const [providerEndpoint, setProviderEndpoint] = React.useState("http://127.0.0.1:8188");
      const [providerModel, setProviderModel] = React.useState("");
      const [providerWorkflow, setProviderWorkflow] = React.useState("");
      const [providerCredential, setProviderCredential] = React.useState("");
      const [providerReferenceImages, setProviderReferenceImages] = React.useState("1");
      const [providerEdit, setProviderEdit] = React.useState(false);
      const [providerMaxAttempts, setProviderMaxAttempts] = React.useState("1");
      const [providerRetryDelay, setProviderRetryDelay] = React.useState("800");
      const [providerMinInterval, setProviderMinInterval] = React.useState("0");
      const [providerTestResult, setProviderTestResult] = React.useState(null);
      const coverCanvas = React.useRef(null);
      const theme = BG_THEMES.find((item) => item.id === bgId) ?? BG_THEMES[0];
      React.useEffect(() => {
        try { localStorage.setItem("dsh-novel-image-bg", bgId); } catch { /* ignore */ }
      }, [bgId]);

      const flash = (message) => { setNotice(message); setTimeout(() => setNotice(""), 2500); };

      const loadCanon = async (id) => {
        if (!id) return;
        try {
          const value = unwrap(await remote.getCanon(sessionId, { workId: id }));
          setArchive(null);
          setCanon(value);
        } catch (e) {
          setError(String(e?.message ?? e));
        }
      };

      const loadAssets = async (id) => {
        if (!id) return;
        try {
          const value = unwrap(await remote.listAssets(sessionId, { workId: id }));
          setAssets(value.assets ?? []);
        } catch (e) {
          setError(String(e?.message ?? e));
        }
      };

      const loadCritiques = async (id) => {
        if (!id) return;
        try {
          const value = unwrap(await remote.listCritiques(sessionId, { workId: id, limit: 12 }));
          setCritiqueHistory(value.critiques ?? []);
        } catch {
          setCritiqueHistory([]);
        }
      };

      const loadStyles = async (id) => {
        if (!id) return;
        try {
          const value = unwrap(await remote.listStyles(sessionId, { workId: id }));
          setStyles(value.styles ?? []);
        } catch {
          setStyles([]);
        }
      };

      const loadProviders = async () => {
        try {
          const value = unwrap(await remote.listProviders(sessionId));
          setProviders(value.providers ?? []);
        } catch {
          setProviders([]);
        }
      };

      // Never supersede a slow but valid response with the next timer tick.
      const loadJobs = (id) => {
        if (!id || jobRequest.current) return jobRequest.current;
        jobRequest.current = Promise.resolve().then(() => remote.listJobs(sessionId, { workId: id }))
          .then(result => { if (mounted.current) setJobs(unwrap(result).jobs ?? []); })
          .catch(error => { if (mounted.current) setError(String(error?.message ?? error)); })
          .finally(() => { jobRequest.current = null; });
        return jobRequest.current;
      };

      const refresh = async () => {
        setError("");
        if (!remote?.status) {
          setError("右栏连接未就绪：请重新打开「图像」面板，或重装插件后再试。");
          setPhase("error");
          return;
        }
        try {
          const value = unwrap(await remote.status(sessionId));
          setData(value);
          const next = preferred || workId || value.works?.[0]?.workId || "";
          setWorkId(next);
          if (next) {
            await loadCanon(next);
            await loadAssets(next);
            await loadCritiques(next);
            await loadStyles(next);
            await loadJobs(next);
          }
          await loadProviders();
          setPhase("ready");
        } catch (e) {
          setError(String(e?.message ?? e));
          setPhase("error");
        }
      };

      React.useEffect(() => { refresh(); }, []);

      const run = async (fn) => {
        setBusy(true);
        setError("");
        try { return await fn(); }
        catch (e) { setError(String(e?.message ?? e)); return null; }
        finally { setBusy(false); }
      };

      const doImport = () => run(async () => {
        if (!importText.trim()) throw new Error("先粘贴正文。");
        const value = unwrap(await remote.importText(sessionId, {
          title: importTitle.trim() || "未命名作品",
          text: importText,
          maxChapterIndex: importMax ? Number(importMax) : undefined,
          characterNames: importNames.split(/[，,、\s]+/).map((item) => item.trim()).filter(Boolean),
        }));
        setImportText("");
        if (mounted.current) selectBook(value.workId);
      });

      const doCompile = () => run(async () => {
        if (!workId) throw new Error("先导入作品。");
        const value = unwrap(await remote.compile(sessionId, {
          workId, task, profileId,
          platformId: task === "cover" ? platformId : undefined,
          chapterIndex: canon?.maxChapterIndex,
          characterIds: canon?.characters?.map((character) => character.characterId) ?? [],
          includeDraft,
          styleId: styleId || undefined,
        }));
        const text = unwrap(await remote.exportPack(sessionId, { workId, packId: value.packId, format: "text" }));
        setPack(value);
        setDraft(null);
        setDraftPreview("");
        setCritique(null);
        setRevision(null);
        setComparison(null);
        setPaste(text.content || "");
        flash("提示词包已生成");
      });

      const doReextract = () => run(async () => {
        const value = unwrap(await remote.extractCanon(sessionId, {
          workId, expectedRevision: canon.revision, characterNames: canon.characters.map(c => c.name),
        }));
        setCanon(value);
        setArchive(null);
        setPack(null);
        flash("已按当前章节范围重新抽取，请检查并编译");
      });

      const doAnchor = (anchorId, patch) => run(async () => {
        const value = unwrap(await remote.updateAnchor(sessionId, {
          workId, anchorId, patch, expectedRevision: canon?.revision,
        }));
        setCanon(value.canon);
        flash("已更新；锁定项不会被重抽覆盖");
      });

      const doAddVariant = (character) => run(async () => {
        if (!variantLabel.trim()) throw new Error("先给变体起个名字（如“受伤”“换装”）。");
        const value = unwrap(await remote.addVariant(sessionId, {
          workId,
          characterId: character.characterId,
          label: variantLabel.trim(),
          fromChapter: Number(variantFrom || 1),
          toChapter: variantTo ? Number(variantTo) : undefined,
          reason: variantReason.trim(),
          expectedRevision: canon?.revision,
        }));
        setCanon(value.canon);
        setVariantLabel("");
        setVariantReason("");
        flash("变体已添加；切换章节编译时会自动生效");
      });

      const doRemoveVariant = (character, variant) => run(async () => {
        const value = unwrap(await remote.removeVariant(sessionId, {
          workId,
          characterId: character.characterId,
          variantId: variant.variantId,
          expectedRevision: canon?.revision,
        }));
        setCanon(value);
        flash("变体已删除");
      });

      const readFile = (file) => new Promise((resolve, reject) => {
        if (!file) return resolve("");
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(reader.error ?? new Error("读取图片失败"));
        reader.readAsDataURL(file);
      });

      const doDraft = (file, dataUrl = draftPreview) => run(async () => {
        if (!file) throw new Error("先选一张首稿图片。");
        if (!pack) throw new Error("先在「提示词」里编译一个包，首稿才有对照目标。");
        const base64 = String(dataUrl).replace(/^data:[^;]+;base64,/, "");
        if (!base64) throw new Error("图片读取失败，请重选。");
        const value = unwrap(await remote.importDraft(sessionId, {
          workId, packId: pack.packId, dataBase64: base64, mime: file.type || "image/png",
        }));
        setDraft(value);
        setCritique(null);
        setRevision(null);
        flash("首稿已导入，可以读图回改");
      });

      const doCritique = () => run(async () => {
        if (!draft) throw new Error("先导入首稿。");
        const value = unwrap(await remote.critiqueDraft(sessionId, { workId, draftId: draft.draftId, packId: pack?.packId }));
        setCritique(value);
        setRevision(null);
        setComparison(null);
        await loadCritiques(workId);
        flash("读图完成；请看 keep/fix");
      });

      const doCompare = () => run(async () => {
        if (!critique) throw new Error("先读图回改。");
        const previous = critiqueHistory.find((item) => item.critiqueId !== critique.critiqueId && (!pack?.packId || item.packId === pack.packId));
        if (!previous) throw new Error("还没有上一版审稿；先导入二稿再读一次图。");
        const value = unwrap(await remote.compareCritiques(sessionId, {
          workId, baseCritiqueId: previous.critiqueId, nextCritiqueId: critique.critiqueId,
        }));
        setComparison(value);
        flash("已对比上一版");
      });

      const doImportAsset = (file, dataUrl) => run(async () => {
        if (!file) throw new Error("先选一张图片。");
        const base64 = String(dataUrl).replace(/^data:[^;]+;base64,/, "");
        if (!base64) throw new Error("图片读取失败，请重选。");
        unwrap(await remote.importAsset(sessionId, {
          workId,
          dataBase64: base64,
          mime: file.type || "image/png",
          characterId: assetCharacter || undefined,
          kind: assetKind,
          note: assetNote,
          source: "user",
        }));
        await loadAssets(workId);
        flash("已加入资产库；可设为参考图");
      });

      const doSetReference = (assetId, reference, asset = null) => run(async () => {
        unwrap(await remote.setAssetReference(sessionId, {
          workId, assetId, reference,
          characterId: asset?.characterId || assetCharacter || undefined,
          kind: asset?.kind || assetKind,
        }));
        setPack(null);
        setPaste("");
        await loadAssets(workId);
        flash(reference ? "已设为角色参考图；重新编译后进入参考图槽位" : "已取消参考图，请重新编译");
      });

      const doAnalyzeStyle = (asset) => run(async () => {
        const value = unwrap(await remote.analyzeStyle(sessionId, {
          workId, assetId: asset.assetId, kind: asset.kind === "full-body" || asset.kind === "face" || asset.kind === "outfit" ? "character" : "cover",
        }));
        await loadStyles(workId);
        setStyleId(value.styleId);
        flash("风格档案已生成；编译时可套用");
      });

      const doSearch = () => run(async () => {
        if (!searchQuery.trim()) throw new Error("先输入搜索词。");
        const value = unwrap(await remote.searchReferences(sessionId, { query: searchQuery.trim(), maxResults: 8 }));
        setSearchResults(value.sources ?? []);
        flash(`找到 ${value.sources?.length ?? 0} 条参考；保存图片后用「选文件」导入`);
      });

      const doImportFolder = (files) => run(async () => {
        const list = Array.from(files ?? []).filter((file) => /^image\//.test(file.type)).slice(0, 20);
        if (!list.length) throw new Error("文件夹里没有图片。");
        let ok = 0;
        for (const file of list) {
          try {
            const dataUrl = await readFile(file);
            await remote.importAsset(sessionId, {
              workId,
              dataBase64: String(dataUrl).replace(/^data:[^;]+;base64,/, ""),
              mime: file.type || "image/png",
              kind: assetKind,
              source: "user",
            });
            ok += 1;
          } catch (error) {
            console.error("[novel-image] folder import", file.name, error);
          }
        }
        await loadAssets(workId);
        flash(`文件夹导入 ${ok}/${list.length} 张；可逐张学风格`);
      });

      const requestCoverPlan = async () => {
        const value = unwrap(await remote.coverPlan(sessionId, {
          workId, platformId, layout: coverLayout,
          title: coverTitle || canon?.cover?.title || "",
          author: coverAuthor || canon?.cover?.author || "",
        }));
        setCoverPlan(value);
        return value;
      };
      const doCoverPlan = () => run(async () => {
        await requestCoverPlan();
        flash("封面构图方案已生成");
      });
      const resetCover = () => { setCoverPlan(null); setCoverResult(""); };
      const changePlatform = event => { setPlatformId(event.target.value); resetCover(); };
      const drawCover = (plan) => {
        if (!coverImage) throw new Error("先选一张底图。");
        const canvas = coverCanvas.current;
        if (!canvas) throw new Error("画布未就绪。");
        const width = plan?.platform?.width || 768;
        const height = plan?.platform?.height || 1024;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        return new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => {
            try {
              ctx.drawImage(image, 0, 0, width, height);
              const title = coverTitle || canon?.cover?.title || "未命名作品";
              const author = coverAuthor || canon?.cover?.author || "";
              const safe = plan.safeArea;
              const layout = coverLayout;
              const bandX = Math.round(width * ((safe?.leftPct ?? (layout === "split" ? 55 : 0)) / 100));
              const bandY = Math.round(height * ((safe?.topPct ?? (layout === "bottom" ? 72 : layout === "center" ? 36 : 0)) / 100));
              const bandW = Math.round(width * (((safe ? (100 - safe.leftPct - safe.rightPct) : layout === "split" ? 45 : 100)) / 100));
              const bandHeight = Math.round(height * (((safe ? safe.bottomPct - safe.topPct : layout === "bottom" ? 28 : layout === "center" ? 28 : 30)) / 100));
              ctx.fillStyle = "rgba(12,16,18,.58)";
              ctx.fillRect(bandX, bandY, bandW, bandHeight);
              ctx.fillStyle = "#fff";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              const fontSize = Math.max(18, Math.round(bandW * 0.075));
              ctx.font = `700 ${fontSize}px "Microsoft YaHei", "Source Han Serif SC", serif`;
              const maxWidth = bandW * 0.86;
              const chars = [...title];
              const lines = [];
              let line = "";
              for (const char of chars) {
                if (ctx.measureText(line + char).width > maxWidth && line) {
                  lines.push(line);
                  line = char;
                } else {
                  line += char;
                }
              }
              if (line) lines.push(line);
              const visibleLines = lines.slice(0, 3);
              if (lines.length > 3 && visibleLines[2]) visibleLines[2] = `${visibleLines[2].slice(0, -1)}…`;
              const lineHeight = fontSize * 1.2;
              const startY = bandY + bandHeight / 2 - ((visibleLines.length - 1) * lineHeight) / 2 - (author ? fontSize * 0.35 : 0);
              visibleLines.forEach((text, index) => ctx.fillText(text, bandX + bandW / 2, startY + index * lineHeight));
              if (author) {
                ctx.font = `400 ${Math.max(12, Math.round(fontSize * 0.4))}px "Microsoft YaHei", sans-serif`;
                ctx.fillText(author, bandX + bandW / 2, bandY + bandHeight - fontSize * 0.55);
              }
              resolve(canvas.toDataURL("image/png"));
            } catch (error) {
              reject(error);
            }
          };
          image.onerror = () => reject(new Error("底图加载失败"));
          image.src = coverImage;
        });
      };

      const doExportCover = () => run(async () => {
        const dataUrl = await drawCover(await requestCoverPlan());
        setCoverResult(dataUrl);
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = `cover-${Date.now()}.png`;
        link.click();
        flash("封面已导出 PNG（叠加标题/作者）");
      });

      const editProvider = provider => {
        setEditing(provider);
        setProviderLabel(provider?.label ?? "");
        setProviderKind(provider?.kind ?? "comfyui");
        setProviderEndpoint(provider?.endpoint ?? "http://127.0.0.1:8188");
        setProviderWorkflow(provider?.workflowId ?? "");
        setProviderModel(provider?.model ?? "");
        setProviderCredential("");
        setProviderEdit(provider?.capabilities?.edit ?? false);
        setProviderReferenceImages(String(provider?.capabilities?.referenceImages ?? 1));
        setProviderMaxAttempts(String(provider?.maxAttempts ?? 1));
        setProviderRetryDelay(String(provider?.retryDelayMs ?? 800));
        setProviderMinInterval(String(provider?.minIntervalMs ?? 0));
      };
      const doSaveProvider = () => run(async () => {
        if (editing?.credentialConfigured && !providerCredential.trim() &&
            (editing.endpoint !== providerEndpoint.trim() || editing.kind !== providerKind)) {
          throw new Error("目标已变化，请重新填写凭据引用或新建连接。");
        }
        if (providerKind === "openai-compatible" && providerCredential.trim() &&
            !/^env:[A-Za-z_][A-Za-z0-9_]*$/.test(providerCredential.trim())) {
          setProviderCredential("");
          throw new Error("请只填写 env:环境变量名，不能直接粘贴密钥。");
        }
        const saved = unwrap(await remote.saveProvider(sessionId, {
          profileId: editing?.profileId, label: providerLabel.trim() || providerKind, kind: providerKind,
          endpoint: providerEndpoint.trim(), model: providerModel.trim(),
          workflowId: providerWorkflow.trim(),
          ...(providerKind === "openai-compatible" && providerCredential.trim() ? { credentialRef: providerCredential.trim() } : {}),
          capabilities: { referenceImages: Number(providerReferenceImages || 0), edit: providerEdit },
          maxAttempts: Number(providerMaxAttempts || 1),
          retryDelayMs: Number(providerRetryDelay || 0),
          minIntervalMs: Number(providerMinInterval || 0),
        }));
        await loadProviders();
        editProvider(null);
        setProviderTestResult(null);
        setJobProvider(saved.profileId);
        flash(`provider 已保存：${saved.profileId}（未测试连接）`);
      });

      const monitorJob = async (submit) => {
        const timer = setInterval(() => {
          if (mounted.current) void loadJobs(workId);
        }, 1000);
        try {
          return unwrap(await submit());
        } finally {
          clearInterval(timer);
          if (mounted.current) {
            await jobRequest.current;
            await loadJobs(workId);
            await loadAssets(workId);
          }
        }
      };

      const doSubmitJob = () => run(async () => {
        if (!pack?.packId) throw new Error("先在提示词 Tab 编译一个提示词包。");
        const current = providers.find(p => p.profileId === jobProvider);
        if (!current || current.targetError) throw new Error("请检查连接并刷新");
        const value = await monitorJob(() => remote.submitJob(sessionId, {
          workId, packId: pack.packId, providerId: jobProvider, expectedTarget: current.targetDigest,
        }));
        if (value.duplicate) return flash("已复用任务 " + value.job.jobId + " · " + value.job.status);
        flash(value.job?.status === "succeeded" ? `任务成功：${value.job.result?.assetIds?.length ?? 0} 张结果已入资产库` : `任务状态：${value.job?.status ?? "unknown"}`);
      });

      const doCancelJob = async (job) => {
        try {
          const value = unwrap(await remote.cancelJob(sessionId, { workId, jobId: job.jobId }));
          await loadJobs(workId);
          flash(value.status === "stopped-local" ? "已在本地停止，远端可能仍在执行" : value.status);
        } catch (e) { setError(String(e?.message ?? e)); }
      };

      const doRetryJob = (job, regenerate = false) => run(async () => {
        setRegenerateId("");
        const value = await monitorJob(() => remote.retryJob(sessionId, {
          workId, jobId: job.jobId, regenerate, recoverOnly: !regenerate,
        }));
        flash((regenerate ? "重新生成 " : "取回结果 ") + value.job.status);
      });

      const doTestProvider = (providerId) => run(async () => {
        const value = unwrap(await remote.testProvider(sessionId, { providerId }));
        setProviderTestResult(value);
        flash(`${value.ok ? "连接成功" : "连接失败"}：${value.detail}`);
      });

      const doRevise = (mode) => run(async () => {
        if (!critique) throw new Error("先读图回改。");
        const value = unwrap(await remote.reviseDraft(sessionId, {
          workId, critiqueId: critique.critiqueId, packId: pack?.packId, mode,
        }));
        setRevision(value);
        flash("修改提示词已生成");
      });

      const copy = async (text) => {
        try { await navigator.clipboard.writeText(text); flash("已复制"); }
        catch { setError("复制失败，请手动选中复制。"); }
      };

      if (phase === "loading") return h("div", { style: S.root }, "加载中…");
      if (phase === "error") return h("div", { style: S.root }, h("div", { style: S.card }, error || "加载失败"), h("button", { style: S.primary, onClick: () => refresh() }, "重试"));

      const works = data?.works ?? [];
      const profiles = data?.profiles ?? [];
      const platforms = data?.platforms ?? [];

      return h("div", { style: { ...S.root, background: theme.bg } },
        h("div", { style: S.row },
          h("h2", { style: S.title }, "视觉设定"),
          h("span", { style: { ...S.chip(C.faint), marginLeft: "auto" } }, data?.version ?? "图像"),
        ),
        h("div", { style: S.sub }, "从正文长出有原文依据的设定；出图仍用外部工具。"),
        h("div", { style: { ...S.row, gap: 4, marginBottom: 8 } },
          h("span", { style: { color: C.muted, fontSize: 11, marginRight: 4 } }, "底色"),
          BG_THEMES.map((item) => h("button", {
            key: item.id,
            title: item.name,
            "aria-label": `底色：${item.name}`,
            onClick: () => setBgId(item.id),
            style: {
              width: 18, height: 18, borderRadius: 999, cursor: "pointer", padding: 0,
              background: item.bg, border: item.id === bgId ? `2px solid ${C.accent}` : `1px solid ${C.line}`,
            },
          })),
        ),
        error ? h("div", { style: { ...S.card, color: C.danger } }, error) : null,
        notice ? h("div", { style: { ...S.card, color: C.ok } }, notice) : null,

        h("div", { style: S.card },
          h("div", { style: S.row },
            h("select", { style: { ...S.input, flex: 1 }, value: workId, onChange: (event) => selectBook(event.target.value) },
              works.length ? works.map((work) => h("option", { key: work.workId, value: work.workId }, `${work.title}（${work.chapterCount}章）`)) : h("option", { value: "" }, "还没有作品"),
            ),
            h("button", { style: S.ghost, onClick: () => refresh() }, "刷新"),
          ),
          h("details", { style: { marginTop: 8 } },
            h("summary", { style: { cursor: "pointer", color: C.muted, fontSize: 12 } }, "导入新作品"),
            h("div", { style: S.label }, "作品名"),
            h("input", { style: S.input, value: importTitle, onChange: (event) => setImportTitle(event.target.value), placeholder: "雨夜" }),
            h("div", { style: S.label }, "正文（TXT/MD 文本）"),
            h("textarea", { style: S.area, value: importText, onChange: (event) => setImportText(event.target.value), placeholder: "粘贴正文…" }),
            h("div", { style: S.row },
              h("input", { style: { ...S.input, flex: 1 }, value: importMax, onChange: (event) => setImportMax(event.target.value), placeholder: "剧透边界：到第 N 章（可空）" }),
              h("input", { style: { ...S.input, flex: 1 }, value: importNames, onChange: (event) => setImportNames(event.target.value), placeholder: "角色名，用逗号分隔" }),
            ),
            h("div", { style: { ...S.row, marginTop: 6 } }, h("button", { style: S.primary, disabled: busy, onClick: doImport }, busy ? "处理中…" : "导入并抽取")),
          ),
        ),

        h("div", { style: { ...S.row, margin: "6px 0 10px" } },
          h("button", { style: S.tab(tab === "canon"), onClick: () => setTab("canon") }, "设定"),
          h("button", { style: S.tab(tab === "prompt"), onClick: () => setTab("prompt") }, "提示词"),
          h("button", { style: S.tab(tab === "critique"), onClick: () => setTab("critique") }, "回改"),
          h("button", { style: S.tab(tab === "assets"), onClick: () => setTab("assets") }, "资产"),
          h("button", { style: S.tab(tab === "cover"), onClick: () => setTab("cover") }, "封面"),
          h("button", { style: S.tab(tab === "jobs"), onClick: () => setTab("jobs") }, "任务"),
        ),

        tab === "canon" ? renderCanon() : null,
        tab === "prompt" ? renderPrompt() : null,
        tab === "critique" ? renderCritique() : null,
        tab === "assets" ? renderAssets() : null,
        tab === "cover" ? renderCover() : null,
        tab === "jobs" ? renderJobs() : null,
      );

      function renderCanon() {
        if (!canon) return h("div", { style: S.card }, "先导入作品。");
        return h("div", null,
          h("div", { style: S.sub }, `revision ${canon.revision} · 剧透边界第 ${canon.maxChapterIndex} 章 · ${canon.style?.genre ?? "通用"} / ${canon.style?.medium ?? ""}`),
          h("div", { style: S.row },
            h("button", { style: S.ghost, disabled: busy, onClick: doReextract }, "按当前范围重新抽取"),
            (canon.hiddenCount || canon.reviewCount) ? h("button", {
              style: S.ghost, disabled: busy, onClick: () => run(async () => {
                if (archive) return setArchive(null);
                setArchive(unwrap(await remote.getCanon(sessionId, { workId, archive: true })));
              }),
            }, archive ? "收起完整档案" : "查看完整档案（可能含后文）") : null,
          ),
          canon.pendingExtraction || canon.reviewCount ? h("div", { style: { color: C.warn } },
            "正文或引文有变化。待复核 " + (canon.reviewCount ?? 0) + " 项，失效引文已排除。") : null,
          archive && archive.revision === canon.revision ? h("div", { style: S.card },
            h("strong", null, "完整档案 · 仅供核对"),
            archive.characters.map(c => h("div", { key: c.characterId },
              h("strong", null, c.name),
              [...c.anchors, ...c.variants.flatMap(v => v.anchors)].map(a =>
                h("div", { key: a.anchorId }, a.value + " · " + a.status,
                  a.evidence.map((e, i) => h("div", { key: i, style: S.sub }, (e.unresolved ? "待复核 " : "") + "第" + e.chapterIndex + "章 " + e.quote)))))),
          ) : null,
          (canon.characters ?? []).map((character) =>
            h("div", { key: character.characterId, style: S.card },
              h("div", { style: { fontWeight: 700, marginBottom: 6 } }, character.name),
              character.anchors?.length ? character.anchors.map((anchor) =>
                h("div", { key: anchor.anchorId, style: { borderTop: `1px solid ${C.line}`, paddingTop: 6, marginTop: 6 } },
                  h("div", { style: S.row },
                    h("span", { style: S.chip(C.muted) }, KIND[anchor.kind] ?? anchor.kind),
                    h("span", { style: { flex: 1, fontSize: 12.5 } }, anchor.value),
                    h("span", { style: S.chip(anchor.status === "locked" ? C.ok : anchor.status === "rejected" ? C.danger : C.faint) }, anchor.status),
                  ),
                  anchor.evidence?.[0] ? h("div", { style: { color: C.muted, fontSize: 11, marginTop: 4, lineHeight: 1.5 } }, `第${anchor.evidence[0].chapterIndex}章 · ${anchor.evidence[0].quote.slice(0, 110)}`) : null,
                  h("div", { style: { ...S.row, marginTop: 5 } },
                    h("button", { style: S.ghost, onClick: () => doAnchor(anchor.anchorId, { status: "confirmed" }) }, "确认"),
                    h("button", { style: S.ghost, onClick: () => doAnchor(anchor.anchorId, { status: "locked" }) }, "锁定"),
                    h("button", { style: S.ghost, onClick: () => doAnchor(anchor.anchorId, { status: "rejected" }) }, "否决"),
                  ),
                ),
              ) : h("div", { style: { color: C.muted, fontSize: 12 } }, "没有锚点；可在「抽取」里补，或手动新增。"),
              h("details", { style: { marginTop: 8 } },
                h("summary", { style: { cursor: "pointer", color: C.muted, fontSize: 12 } }, `章节变体（${character.variants?.length ?? 0}）`),
                (character.variants ?? []).map((variant) => h("div", { key: variant.variantId, style: { ...S.row, marginTop: 6 } },
                  h("span", { style: { flex: 1, fontSize: 12 } }, `${variant.label}（第 ${variant.fromChapter}–${variant.toChapter} 章）`),
                  h("button", { style: S.ghost, onClick: () => doRemoveVariant(character, variant) }, "删除"),
                )),
                h("div", { style: { ...S.row, marginTop: 6 } },
                  h("input", { style: { ...S.input, flex: 1 }, value: variantLabel, onChange: (event) => setVariantLabel(event.target.value), placeholder: "变体名：受伤/换装" }),
                  h("input", { style: { ...S.input, width: 52 }, value: variantFrom, onChange: (event) => setVariantFrom(event.target.value), placeholder: "从" }),
                  h("input", { style: { ...S.input, width: 52 }, value: variantTo, onChange: (event) => setVariantTo(event.target.value), placeholder: "到" }),
                ),
                h("input", { style: { ...S.input, marginTop: 6 }, value: variantReason, onChange: (event) => setVariantReason(event.target.value), placeholder: "原因（可空）" }),
                h("div", { style: { ...S.row, marginTop: 6 } },
                  h("button", { style: S.ghost, disabled: busy, onClick: () => doAddVariant(character) }, "添加变体（复制当前锚点）"),
                ),
              ),
            ),
          ),
          (canon.scenes ?? []).length ? h("div", { style: S.card },
            h("div", { style: { fontWeight: 700, marginBottom: 6 } }, "名场面候选"),
            canon.scenes.slice(0, 6).map((scene) => h("div", { key: scene.sceneId, style: { fontSize: 12, color: C.muted, marginBottom: 6, lineHeight: 1.5 } }, `第${scene.chapterIndex}章 · ${scene.summary}`)),
          ) : null,
        );
      }

      function renderPrompt() {
        return h("div", null,
          h("div", { style: S.card },
            h("div", { style: S.label }, "任务"),
            h("select", { style: S.input, value: task, onChange: (event) => setTask(event.target.value) },
              Object.entries(TASK).map(([id, label]) => h("option", { key: id, value: id }, label)),
            ),
            h("div", { style: S.label }, "目标工具"),
            h("select", { style: S.input, value: profileId, onChange: (event) => setProfileId(event.target.value) },
              profiles.map((profile) => h("option", { key: profile.id, value: profile.id }, profile.label)),
            ),
            h("label", { style: S.row },
              h("input", { type: "checkbox", checked: includeDraft, onChange: event => {
                setIncludeDraft(event.target.checked);
                setPack(null);
              } }), "编译时包含未确认的草稿锚点"),
            h("div", { style: S.label }, "套用风格档案"),
            h("select", { style: S.input, value: styleId, onChange: (event) => setStyleId(event.target.value) },
              h("option", { value: "" }, "不套用"),
              styles.map((style) => h("option", { key: style.styleId, value: style.styleId }, style.name)),
            ),
            task === "cover" ? h("div", null,
              h("div", { style: S.label }, "平台预设"),
              h("select", { style: S.input, value: platformId, onChange: changePlatform },
                platforms.map((platform) => h("option", { key: platform.id, value: platform.id }, `${platform.label}${platform.status === "unverified" ? "（未核实）" : ""}`)),
              ),
            ) : null,
            h("div", { style: { ...S.row, marginTop: 8 } }, h("button", { style: S.primary, disabled: busy, onClick: doCompile }, busy ? "编译中…" : "编译提示词包")),
          ),
          pack ? h("div", { style: S.card },
            h("div", { style: S.row }, h("strong", null, "提示词"), h("button", { style: { ...S.ghost, marginLeft: "auto" }, onClick: () => copy(pack.output.positive) }, "复制主提示词")),
            h("pre", { style: S.pre }, pack.output.positive),
            pack.output.negative ? h("div", null, h("div", { style: S.label }, "负面/避免"), h("pre", { style: S.pre }, pack.output.negative)) : null,
            pack.warnings?.length ? h("div", { style: { color: C.warn, fontSize: 12, lineHeight: 1.5 } }, pack.warnings.join("；")) : null,
            h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 6 } }, pack.output.referencePlan?.slots?.length
              ? `参考图：${pack.output.referencePlan.slots.length} 张（${pack.output.referencePlan.slots.map((slot) => `${slot.role}·${slot.weight}`).join("；")}）`
              : "参考图：无（去「资产」设为参考图后重新编译）"),
            h("div", { style: S.row }, h("button", { style: S.ghost, onClick: () => copy(paste) }, "复制完整带参包")),
            h("details", { style: { marginTop: 8 } }, h("summary", { style: { cursor: "pointer", color: C.muted, fontSize: 12 } }, "完整粘贴块"), h("pre", { style: S.pre }, paste)),
          ) : h("div", { style: S.card, color: C.muted }, "还没有提示词包。"),
        );
      }

      function renderCritique() {
        return h("div", null,
          h("div", { style: S.card },
            h("div", { style: S.sub }, "导入外部 AI 的首稿；插件读图对照视觉设定，输出 keep/fix 和下一版提示词。图会发给当前模型。"),
            h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif", onChange: async (event) => {
              const file = event.target.files?.[0];
              try {
                const dataUrl = await readFile(file);
                setDraftPreview(dataUrl);
                await doDraft(file, dataUrl);
              } catch (error) {
                setError(String(error?.message ?? error));
              }
            } }),
            draftPreview ? h("img", { src: draftPreview, alt: "首稿预览", style: { maxWidth: "100%", borderRadius: 8, marginTop: 8, border: `1px solid ${C.line}` } }) : null,
            h("div", { style: { ...S.row, marginTop: 8 } },
              h("button", { style: S.primary, disabled: busy, onClick: doCritique }, busy ? "读图中…" : "读图回改"),
              h("button", { style: S.ghost, disabled: busy, onClick: () => doRevise("edit") }, "生成 edit 提示词"),
              h("button", { style: S.ghost, disabled: busy, onClick: () => doRevise("regenerate") }, "生成 regenerate 提示词"),
            ),
          ),
          critique ? h("div", { style: S.card },
            h("div", { style: S.row },
              h("strong", null, "审稿结论"),
              h("span", { style: S.chip(TONE[critique.overall] ?? C.faint) }, critique.overall),
              h("button", { style: { ...S.ghost, marginLeft: "auto" }, disabled: busy, onClick: doCompare }, "对比上一版"),
            ),
            h("div", { style: { color: C.muted, fontSize: 12, margin: "4px 0 8px" } }, critique.summary),
            (critique.anchorChecks ?? []).map((check) => h("div", { key: check.anchorId, style: { borderTop: `1px solid ${C.line}`, paddingTop: 5, marginTop: 5 } },
              h("div", { style: S.row },
                h("span", { style: S.chip(TONE[check.status] ?? C.faint) }, check.status),
                h("span", { style: { fontSize: 12.5 } }, `${check.character} · ${KIND[check.kind] ?? check.kind}`),
              ),
              h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 3 } }, `期望：${check.expected}${check.observed ? ` / 看到：${check.observed}` : ""}`),
            )),
            (critique.compositionChecks ?? []).map((check, index) => h("div", { key: `c${index}`, style: { color: C.muted, fontSize: 11.5, marginTop: 5 } }, `构图/${check.kind}：${check.status} ${check.note}`)),
            (critique.styleChecks ?? []).map((check, index) => h("div", { key: `s${index}`, style: { color: C.muted, fontSize: 11.5, marginTop: 4 } }, `风格/${check.kind}：${check.status} ${check.note}`)),
            critique.fix?.length ? h("div", { style: { marginTop: 8, fontSize: 12 } }, `要改：${critique.fix.join("；")}`) : null,
            critique.keep?.length ? h("div", { style: { marginTop: 4, fontSize: 12, color: C.ok } }, `别动：${critique.keep.join("；")}`) : null,
            critique.warnings?.length ? h("div", { style: { marginTop: 6, color: C.warn, fontSize: 11.5 } }, critique.warnings.join("；")) : null,
          ) : null,
          revision ? h("div", { style: S.card },
            h("div", { style: S.row }, h("strong", null, "修改提示词"), h("button", { style: { ...S.ghost, marginLeft: "auto" }, onClick: () => copy(revision.editPrompt) }, "复制 edit")),
            h("div", { style: S.label }, "edit（保留构图）"),
            h("pre", { style: S.pre }, revision.editPrompt),
            h("div", { style: S.label }, "regenerate（重抽）"),
            h("pre", { style: S.pre }, revision.regeneratePrompt),
            revision.warnings?.length ? h("div", { style: { color: C.warn, fontSize: 11.5 } }, revision.warnings.join("；")) : null,
          ) : null,
          comparison ? h("div", { style: S.card },
            h("div", { style: S.row }, h("strong", null, "v1 → v2 对比"), h("span", { style: S.chip(C.faint), marginLeft: "auto" }, `${comparison.summary.resolved} 已解决 / ${comparison.summary.persisting} 还在 / ${comparison.summary.introduced} 新引入 / ${comparison.summary.unchecked ?? 0} 未对照`)),
            h("div", { style: { marginTop: 6, color: C.ok, fontSize: 12 } }, `已解决：${(comparison.resolved ?? []).map((item) => `${item.character}${item.kind}`).join("；") || "无"}`),
            h("div", { style: { marginTop: 4, color: C.warn, fontSize: 12 } }, `还在：${(comparison.persisting ?? []).map((item) => `${item.character}${item.kind}`).join("；") || "无"}`),
            h("div", { style: { marginTop: 4, color: C.danger, fontSize: 12 } }, `新引入：${(comparison.introduced ?? []).map((item) => `${item.character}${item.kind}`).join("；") || "无"}`),
          ) : null,
        );
      }

      function renderAssets() {
        return h("div", null,
          h("div", { style: S.card },
            h("div", { style: S.sub }, "导入约稿图/参考图/风格图，绑定角色与用途；设为参考后，重新编译提示词包会自动生成参考图槽位。"),
            h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif", onChange: async (event) => {
              const file = event.target.files?.[0];
              try {
                const dataUrl = await readFile(file);
                setAssetPreview(dataUrl);
                await doImportAsset(file, dataUrl);
              } catch (error) {
                setError(String(error?.message ?? error));
              }
            } }),
            h("div", { style: { ...S.row, marginTop: 6 } },
              h("label", { style: { ...S.ghost, cursor: "pointer" } },
                "选文件夹",
                h("input", { type: "file", webkitdirectory: "", multiple: true, style: { display: "none" }, onChange: (event) => doImportFolder(event.target.files) }),
              ),
              h("span", { style: { color: C.muted, fontSize: 11 } }, "最多 20 张"),
            ),
            h("div", { style: S.row },
              h("select", { style: { ...S.input, flex: 1 }, value: assetCharacter, onChange: (event) => setAssetCharacter(event.target.value) },
                h("option", { value: "" }, "不绑定角色"),
                (canon?.characters ?? []).map((character) => h("option", { key: character.characterId, value: character.characterId }, character.name)),
              ),
              h("select", { style: { ...S.input, flex: 1 }, value: assetKind, onChange: (event) => setAssetKind(event.target.value) },
                [["face", "正脸"], ["full-body", "全身"], ["outfit", "服装"], ["style", "画风"], ["scene", "场景"], ["other", "其他"]].map(([id, label]) => h("option", { key: id, value: id }, label)),
              ),
            ),
            h("input", { style: { ...S.input, marginTop: 6 }, value: assetNote, onChange: (event) => setAssetNote(event.target.value), placeholder: "来源/许可备注（可空）" }),
            assetPreview ? h("img", { src: assetPreview, alt: "资产预览", style: { maxWidth: "100%", borderRadius: 8, marginTop: 8, border: `1px solid ${C.line}` } }) : null,
          ),
          h("div", { style: S.card },
            h("div", { style: S.label }, "联网找参考"),
            h("div", { style: S.row },
              h("input", { style: { ...S.input, flex: 1 }, value: searchQuery, onChange: (event) => setSearchQuery(event.target.value), placeholder: "如：古风小说封面 设计" }),
              h("button", { style: S.ghost, disabled: busy, onClick: doSearch }, "搜索"),
            ),
            (searchResults ?? []).map((item) => h("div", { key: item.url, style: { borderTop: `1px solid ${C.line}`, paddingTop: 5, marginTop: 5 } },
              h("a", { href: item.url, target: "_blank", rel: "noreferrer", style: { color: C.accent, fontSize: 12.5 } }, item.title || item.url),
              item.snippet ? h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 2 } }, item.snippet.slice(0, 120)) : null,
            )),
            h("div", { style: { color: C.muted, fontSize: 11, marginTop: 6 } }, "找到参考后保存到本地，再用上方「选文件/选文件夹」导入；不自动下载版权图。"),
          ),
          assets.length ? assets.map((asset) => {
            const character = (canon?.characters ?? []).find((item) => item.characterId === asset.characterId);
            return h("div", { key: asset.assetId, style: S.card },
              h("div", { style: S.row },
                h("span", { style: S.chip(C.muted) }, asset.kind),
                h("span", { style: { flex: 1, fontSize: 12.5 } }, `${character?.name ?? "未绑定"} · ${asset.width}×${asset.height}`),
                h("span", { style: S.chip(asset.reference ? C.ok : C.faint) }, asset.reference ? "参考图" : "未设参考"),
              ),
              asset.note ? h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 4 } }, asset.note) : null,
              h("div", { style: { ...S.row, marginTop: 6 } },
                h("button", { style: S.ghost, disabled: busy, onClick: () => doSetReference(asset.assetId, !asset.reference, asset) }, asset.reference ? "取消参考" : "设为参考"),
                h("button", { style: S.ghost, disabled: busy, onClick: () => doAnalyzeStyle(asset) }, "学这张的风格"),
              ),
            );
          }) : h("div", { style: { ...S.card, color: C.muted } }, "还没有资产；先导入一张参考图。"),
          styles.length ? h("div", { style: S.card },
            h("div", { style: { fontWeight: 700, marginBottom: 6 } }, "风格档案"),
            styles.map((style) => h("div", { key: style.styleId, style: { borderTop: `1px solid ${C.line}`, paddingTop: 6, marginTop: 6 } },
              h("div", { style: S.row },
                h("span", { style: { flex: 1, fontSize: 12.5 } }, style.name),
                h("span", { style: S.chip(C.muted) }, style.kind),
                h("button", { style: S.ghost, onClick: () => { setStyleId(style.styleId); setTab("prompt"); } }, "套用"),
              ),
              h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 3 } }, [style.medium, style.composition, style.layoutNotes].filter(Boolean).join(" · ").slice(0, 160)),
            )),
          ) : null,
        );
      }

      function renderJobs() {
        const current = providers.find((provider) => provider.profileId === jobProvider);
        return h("div", null,
          h("div", { style: S.card },
            h("div", { style: S.sub }, "把提示词包提交给你配置的生图后端；结果自动入资产库。真实调用由你显式触发。"),
            h("div", { style: S.label }, "提交到"),
            h("select", { style: S.input, value: jobProvider, onChange: event => { setJobProvider(event.target.value); setProviderTestResult(null); } },
              providers.map((provider) => h("option", { key: provider.profileId, value: provider.profileId }, `${provider.label}（${provider.kind} · ${provider.profileId}）`)),
            ),
            h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 4 } }, current ? `端点：${current.endpoint || "—"}；状态：${current.status}` : "还没有 provider；在下方登记。"),
            current?.targetError ? h("div", { style: { color: C.warn } }, current.targetError) : null,
            current?.invalidCredential ? h("div", { style: { color: C.danger } }, "旧配置含无效凭据。请在下方清除，并更换曾粘贴的密钥。") : null,
            current ? h("div", { style: { ...S.row, marginTop: 4 } }, h("button", { style: S.ghost, disabled: busy, onClick: () => doTestProvider(current.profileId) }, "测试连接"), providerTestResult ? h("span", { style: { color: providerTestResult.ok ? C.ok : C.danger, fontSize: 11.5 } }, providerTestResult.detail) : null) : null,
            h("div", { style: { ...S.row, marginTop: 8 } },
              pack ? h("div", { style: { width: "100%", overflowWrap: "anywhere", fontSize: 12 } },
                h("strong", null, "提交前核对"),
                h("div", null, pack.packId + " · 至第 " + pack.input.maxChapterIndex + " 章"),
                h("div", null, "模型或工作流 · " + (current?.model || current?.workflowId || current?.kind || "未选择")),
                h("div", null, "发送参考图 " + (pack.output.referencePlan?.slots?.length ?? 0) + " 张"),
                (pack.output.referencePlan?.slots ?? []).map(slot => h("div", { key: slot.assetId },
                  slot.assetId + " · " + slot.role + " · " + (canon.characters.find(c => c.characterId === slot.characterId)?.name ?? "通用"))),
                pack.output.referencePlan?.dropped ? h("div", { style: { color: C.warn } }, "模板容量不足，未选入 " + pack.output.referencePlan.dropped + " 张参考图") : null,
              ) : null,
              h("button", { style: S.primary, disabled: busy || !pack || !current || !!current.targetError, onClick: doSubmitJob }, pack ? "提交当前提示词包" : "先编译提示词包"),
              h("button", { style: S.ghost, onClick: () => loadJobs(workId) }, "刷新任务"),
            ),
            h("details", { style: { marginTop: 8 } },
              h("summary", { style: { cursor: "pointer", color: C.muted, fontSize: 12 } }, "登记 / 修改 provider"),
              current?.invalidCredential ? h("button", { style: S.ghost, disabled: busy, onClick: () => run(async () => {
                unwrap(await remote.saveProvider(sessionId, { ...current, credentialRef: "" }));
                await loadProviders();
                flash("已清除旧凭据，其他配置已保留");
              }) }, "清除所选配置的无效凭据") : null,
              h("div", { style: S.row },
                h("strong", null, editing ? "编辑 " + editing.label : "新建连接"),
                editing ? h("button", { style: S.ghost, onClick: () => editProvider(null) }, "取消编辑") : null,
                current && current.kind !== "mock" && current.profileId !== editing?.profileId
                  ? h("button", { style: S.ghost, onClick: () => editProvider(current) }, "编辑所选连接") : null,
              ),
              editing ? h("div", { style: S.sub }, "原端点 " + editing.endpoint + (editing.credentialConfigured ? " · 同端点留空保留原凭据" : "")) : null,
              h("div", { style: S.label }, "名称"),
              h("input", { style: S.input, value: providerLabel, onChange: (event) => setProviderLabel(event.target.value), placeholder: "本地 ComfyUI" }),
              h("div", { style: S.label }, "类型"),
              h("select", { style: S.input, value: providerKind, onChange: (event) => setProviderKind(event.target.value) },
                [["comfyui", "ComfyUI"], ["openai-compatible", "OpenAI 兼容"]].map(([id, label]) => h("option", { key: id, value: id }, label)),
              ),
              h("div", { style: S.label }, "端点"),
              h("input", { style: S.input, value: providerEndpoint, onChange: (event) => setProviderEndpoint(event.target.value), placeholder: "http://127.0.0.1:8188" }),
              h("div", { style: { ...S.row, marginTop: 6 } },
                h("input", { style: { ...S.input, width: 70 }, type: "number", min: 1, max: 5, value: providerMaxAttempts, onChange: (event) => setProviderMaxAttempts(event.target.value), title: "最大尝试次数" }),
                h("input", { style: { ...S.input, width: 90 }, type: "number", min: 0, value: providerRetryDelay, onChange: (event) => setProviderRetryDelay(event.target.value), title: "重试间隔 ms" }),
                h("input", { style: { ...S.input, width: 90 }, type: "number", min: 0, value: providerMinInterval, onChange: (event) => setProviderMinInterval(event.target.value), title: "最小提交间隔 ms" }),
              ),
              h("div", { style: { color: C.muted, fontSize: 10.5, marginTop: 2 } }, "最大尝试 / 重试间隔ms / 最小提交间隔ms（仅 429 自动重试）"),
              providerKind === "comfyui" ? h("div", null,
                h("div", { style: S.label }, "Workflow ID"),
                h("input", { style: S.input, value: providerWorkflow, onChange: (event) => setProviderWorkflow(event.target.value), placeholder: "先用 image_save_workflow 存模板" }),
                h("div", { style: S.label }, "参考图上限（模板依次使用 {{ref_image}}、{{ref_image_2}} 等）"),
                h("input", { style: S.input, type: "number", min: 0, max: 4, value: providerReferenceImages, onChange: (event) => setProviderReferenceImages(event.target.value) }),
              ) : null,
              providerKind === "openai-compatible" ? h("div", null,
                h("div", { style: S.label }, "模型"),
                h("input", { style: S.input, value: providerModel, onChange: (event) => setProviderModel(event.target.value), placeholder: "图像模型名" }),
                h("div", { style: S.label }, "凭据引用"),
                h("input", { style: S.input, value: providerCredential, onChange: (event) => setProviderCredential(event.target.value), placeholder: "env:OPENAI_API_KEY" }),
                h("label", { style: { ...S.row, marginTop: 6, fontSize: 12 } },
                  h("input", { type: "checkbox", checked: providerEdit, onChange: (event) => setProviderEdit(event.target.checked) }),
                  "支持参考图/编辑（/v1/images/edits）",
                ),
              ) : null,
              h("div", { style: { ...S.row, marginTop: 8 } }, h("button", { style: S.ghost, disabled: busy, onClick: doSaveProvider }, "保存 provider")),
              h("div", { style: { color: C.muted, fontSize: 11, marginTop: 4 } }, "不保存明文 Key；OpenAI 兼容只接受 https 或 localhost。"),
            ),
          ),
          jobs.length ? jobs.map((job) => h("div", { key: job.jobId, style: S.card },
            h("div", { style: S.row },
              h("span", { style: S.chip(TONE[job.status] ?? C.faint) }, job.status),
              h("span", { style: { flex: 1, fontSize: 11.5, color: C.muted } }, `${job.providerProfileId} · ${new Date(job.createdAt).toLocaleString()} · 尝试 ${job.attempts ?? 1}`),
              h("button", { style: S.ghost, onClick: () => loadJobs(workId) }, "刷新"),
              (job.interrupted || ["failed", "cancelled", "stopped-local"].includes(job.status)) && job.target?.digest
                ? h("div", { style: S.row },
                  job.remoteId && job.target.kind === "comfyui" ? h("button", {
                    style: S.ghost, disabled: busy, onClick: () => doRetryJob(job),
                  }, "取回已有结果") : null,
                  regenerateId === job.jobId ? h("div", { style: S.row },
                    h("span", { style: { color: C.warn } }, "会重新提交原提示词包，可能再次计费。"),
                    h("button", { style: S.ghost, disabled: busy, onClick: () => doRetryJob(job, true) }, "确认重新生成"),
                    h("button", { style: S.ghost, onClick: () => setRegenerateId("") }, "返回"),
                  ) : h("button", { style: S.ghost, disabled: busy, onClick: () => setRegenerateId(job.jobId) }, "重新生成"),
                ) : null,
              ["succeeded", "failed", "cancelled", "stopped-local"].includes(job.status) ? null : h("button", { style: S.ghost, onClick: () => doCancelJob(job) }, "取消"),
            ),
            job.target ? h("div", { style: S.sub }, [job.target.origin, job.target.model || job.target.workflowId, job.packId, job.remoteId, job.createdAt].filter(Boolean).join(" · ")) :
              h("div", { style: S.sub }, "旧任务缺少原服务信息，请先核对远端结果。"),
            job.interrupted || job.needsReview ? h("div", { style: { color: C.warn } }, "待核实 · 请先查询原服务，避免重复生成。") : null,
            job.status === "stopped-local" ? h("div", { style: { color: C.warn } }, "仅本地停止，远端可能仍在执行，请核实后再重试。") : null,
            job.errorMessage ? h("div", { style: { color: C.danger, fontSize: 11.5, marginTop: 4 } }, `${job.errorCode ?? "error"}：${job.errorMessage}`) : null,
            job.result?.assetIds?.length ? h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 4 } }, `结果资产：${job.result.assetIds.join("、")}（去「资产」查看）`) : null,
          )) : h("div", { style: { ...S.card, color: C.muted } }, "还没有任务。先编译提示词包，再提交到 mock/ComfyUI/API。"),
        );
      }

      function renderCover() {
        const preview = coverResult || coverImage;
        const safe = coverPlan?.safeArea;
        const overlay = safe
          ? {
              top: `${safe.topPct}%`,
              height: `${Math.max(1, safe.bottomPct - safe.topPct)}%`,
              left: `${safe.leftPct}%`,
              width: `${Math.max(1, 100 - safe.leftPct - safe.rightPct)}%`,
            }
          : null;
        return h("div", null,
          h("div", { style: S.card },
            h("div", { style: S.sub }, "封面工坊：选平台/版式，导入底图，本地叠标题与作者名，导出 PNG。只做构图与文字，不生成底图。"),
            h("input", { type: "file", accept: "image/png,image/jpeg,image/webp", onChange: async (event) => {
              const file = event.target.files?.[0];
              try {
                const dataUrl = await readFile(file);
                setCoverImage(dataUrl);
                setCoverResult("");
              } catch (error) {
                setError(String(error?.message ?? error));
              }
            } }),
            h("div", { style: S.label }, "平台"),
            h("select", { style: S.input, value: platformId, onChange: changePlatform },
              platforms.map((platform) => h("option", { key: platform.id, value: platform.id }, `${platform.label}${platform.status === "unverified" ? "（未核实）" : ""}`)),
            ),
            h("div", { style: S.label }, "版式"),
            h("select", { style: S.input, value: coverLayout, onChange: event => { setCoverLayout(event.target.value); resetCover(); } },
              [["top", "顶部标题带"], ["bottom", "底部标题带"], ["center", "中部标题带"], ["split", "左右分栏"]].map(([id, label]) => h("option", { key: id, value: id }, label)),
            ),
            h("div", { style: S.label }, "书名"),
            h("input", { style: S.input, value: coverTitle, onChange: event => { setCoverTitle(event.target.value); resetCover(); }, placeholder: canon?.cover?.title || "书名" }),
            h("div", { style: S.label }, "作者名"),
            h("input", { style: S.input, value: coverAuthor, onChange: event => { setCoverAuthor(event.target.value); resetCover(); }, placeholder: "作者名（可空）" }),
            h("div", { style: { ...S.row, marginTop: 8 } },
              h("button", { style: S.ghost, disabled: busy, onClick: doCoverPlan }, "生成构图方案"),
              h("button", { style: S.primary, disabled: busy, onClick: doExportCover }, "导出叠字 PNG"),
            ),
            h("canvas", { ref: coverCanvas, style: { display: "none" } }),
          ),
          coverPlan ? h("div", { style: S.card },
            h("div", { style: S.row }, h("strong", null, "构图方案"), h("span", { style: S.chip(C.muted), marginLeft: "auto" }, `${coverPlan.platform?.width ?? "?"}×${coverPlan.platform?.height ?? "?"}`)),
            h("div", { style: { color: C.muted, fontSize: 12, marginTop: 4 } }, coverPlan.composition),
            h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 4 } }, `标题：${coverPlan.titlePlacement}；主体：${coverPlan.subjectPlacement}`),
            h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 4 } }, coverPlan.thumbnailCheck),
            coverPlan.risks?.length ? h("div", { style: { color: C.warn, fontSize: 11.5, marginTop: 6 } }, coverPlan.risks.join("；")) : null,
            h("details", { style: { marginTop: 6 } }, h("summary", { style: { cursor: "pointer", color: C.muted, fontSize: 12 } }, "检查清单"), h("ul", { style: { margin: "4px 0 0 16px", padding: 0, color: C.muted, fontSize: 11.5, lineHeight: 1.6 } }, coverPlan.checklist.map((item, index) => h("li", { key: index }, item)))),
          ) : null,
          preview ? h("div", { style: S.card },
            h("div", { style: { position: "relative", maxWidth: 240, border: `1px solid ${C.line}`, borderRadius: 8, overflow: "hidden" } },
              h("img", { src: preview, alt: "封面预览", style: { display: "block", width: "100%" } }),
              overlay ? h("div", { style: { position: "absolute", ...overlay, border: `1px dashed ${C.accent}`, background: "rgba(255,255,255,.08)", boxSizing: "border-box" } }) : null,
            ),
            h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 6 } }, "虚线为标题安全区；导出后可再缩到 120px 检查缩略图。"),
            coverResult ? h("img", { src: coverResult, alt: "缩略图", style: { width: 120, marginTop: 8, borderRadius: 6, border: `1px solid ${C.line}` } }) : null,
          ) : null,
        );
      }
    }

    function OpenButton({ open }) {
      return h("button", { style: { border: 0, background: "transparent", color: "inherit", cursor: "pointer", fontSize: 12 }, title: "打开视觉设定", onClick: open }, "图像");
    }

    return {
      inject: ["slots", "remote"],
      async apply(ctx) {
        let remote = null;
        try {
          const dispose = await ctx.remote.$mount(REMOTE);
          remote = ctx.get("remote.imagePanel") ?? null;
          if (typeof dispose === "function") ctx.effect(() => () => { try { dispose(); } catch { /* gone */ } });
          if (!remote) console.error("[novel-image] remote.imagePanel 未注册");
        } catch (error) {
          console.error("[novel-image] remote mount 失败", error);
        }

        const seat = ctx.inject(["sidebarRightTabs", "sidebarRight"], (scoped) => {
          const tabs = scoped.get("sidebarRightTabs");
          const right = scoped.get("sidebarRight");
          if (!tabs || !right) return;
          scoped.effect(() => tabs.register({
            id: TAB_ID, kind: TAB_KIND, priority: "extension", keepMounted: true, title: () => "图像",
            guide: [{ id: TAB_ID, order: 22, title: () => "图像", description: () => "从正文抽取视觉设定，编译提示词，读图回改" }],
          }), "novel-image: tab type");
          scoped.effect(() => scoped.slots.inject("sidebar.right.pane.tab", () => scoped.slots.register(
            { name: "sidebar.right.pane.tab", key: TAB_ID, inject: (sessionId) => ({ sessionId, remote }) }, Panel)), "novel-image: tab body");
          scoped.effect(() => scoped.slots.inject("conversation.session.header.utilities", () => scoped.slots.register(
            { name: "conversation.session.header.utilities", id: "dsh-novel-image-open", order: 38,
              inject: () => ({ open: () => { try { right.openTab(TAB_KIND); } catch (error) { console.error("[novel-image] openTab", error); } } }) }, OpenButton)), "novel-image: header button");
        });
        ctx.effect(() => () => { try { seat?.(); } catch { /* gone */ } });
      },
    };
  },
});

