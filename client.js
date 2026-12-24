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
        invoke("chapterMap", [param("options", obj)]),
        invoke("reviewIdentity", [param("options", obj)]),
        invoke("storyboard", [param("options", obj)]),
        invoke("openPack", [param("options", obj)]),
        invoke("versions", [param("options", obj)]),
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
      bg: "var(--dsw-alias-bg-layer-1,#f7f8f9)",
      card: "var(--dsw-alias-bg-layer-2,#fff)",
      soft: "color-mix(in srgb,var(--dsw-alias-label-primary,#262b27) 5%,var(--dsw-alias-bg-layer-2,#fff))",
      ink: "var(--dsw-alias-label-primary,#262b27)",
      muted: "var(--dsw-alias-label-secondary,#6b716a)",
      faint: "var(--dsw-alias-label-tertiary,#8d928b)",
      line: "var(--dsw-alias-border-l2,#e5e4de)",
      accent: "var(--nvi-accent,#186955)",
      danger: "var(--dsw-alias-label-danger,#b7655c)",
      ok: "var(--dsw-alias-label-success,#4f8a6d)",
      warn: "var(--dsw-alias-label-warning,#c58a3d)",
      sans: '"Microsoft YaHei","PingFang SC",system-ui,sans-serif',
    };
    const S = {
      root: { display: "flex", flexDirection: "column", minWidth: 0, background: C.bg, color: C.ink, fontFamily: C.sans, fontSize: 13, lineHeight: 1.55, height: "100%", overflow: "hidden", overflowWrap: "anywhere", boxSizing: "border-box" },
      title: { fontWeight: 700, fontSize: 16, margin: 0 },
      sub: { color: C.muted, fontSize: 12, lineHeight: 1.65, margin: "4px 0 10px" },
      card: { background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: 13, marginBottom: 10 },
      label: { color: C.muted, fontSize: 12, margin: "8px 0 4px" },
      input: { width: "100%", boxSizing: "border-box", border: `1px solid ${C.line}`, borderRadius: 8, padding: "6px 8px", fontSize: 12.5, background: C.card, color: C.ink, fontFamily: C.sans },
      area: { width: "100%", boxSizing: "border-box", border: `1px solid ${C.line}`, borderRadius: 8, padding: "6px 8px", fontSize: 12.5, background: C.card, color: C.ink, fontFamily: C.sans, minHeight: 90, resize: "vertical" },
      row: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" },
      primary: { border: 0, background: "#166552", color: "#fff", fontWeight: 600, borderRadius: 8, padding: "6px 10px", fontSize: 12.5, cursor: "pointer", fontFamily: C.sans, minHeight: 34 },
      ghost: { border: `1px solid ${C.line}`, background: C.card, color: C.ink, borderRadius: 8, padding: "5px 9px", fontSize: 12, cursor: "pointer", fontFamily: C.sans, minHeight: 32 },
      tab: (on) => ({ flex: "1 0 auto", border: 0, borderBottom: `2px solid ${on ? C.accent : "transparent"}`, background: "transparent", color: on ? C.accent : C.muted, padding: "9px 3px", fontSize: 13, fontWeight: on ? 650 : 400, cursor: "pointer", fontFamily: C.sans }),
      pre: { whiteSpace: "pre-wrap", wordBreak: "break-word", background: C.soft, border: `1px solid ${C.line}`, borderRadius: 8, padding: 8, fontSize: 12, lineHeight: 1.55, maxHeight: 220, overflow: "auto", margin: "6px 0" },
      chip: (tone) => ({ display: "inline-block", borderRadius: 999, padding: "1px 7px", fontSize: 11, border: `1px solid ${tone}`, color: tone }),
    };
    const TABS = [["canon", "设定"], ["prompt", "提示词"], ["critique", "回改"], ["assets", "资产"], ["cover", "封面"], ["jobs", "任务"]];
    const JOB_STATUS = { queued: "排队中", submitting: "提交中", running: "生成中", succeeded: "已完成", failed: "失败", cancelled: "已取消", "stopped-local": "本地已停止" };
    const ASSET_KINDS = { face: "正脸", "full-body": "全身", outfit: "服装", style: "画风", scene: "场景", other: "其他" };
    const STATUS = { draft: "待确认", confirmed: "已确认", locked: "已锁定", rejected: "已否决" };
    const PATHS = {
      image: "M5 3.5h14A2.5 2.5 0 0 1 21.5 6v12a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 18V6A2.5 2.5 0 0 1 5 3.5Zm-2.5 13 4.8-4.8 4 4 4.7-6 5.5 6.2M10.25 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z",
      refresh: "M20 10a8 8 0 1 0-1.5 7M20 4v6h-6",
      plus: "M12 5v14M5 12h14",
      palette: "M12 2a10 10 0 0 0 0 20c4 0 1-4 2-6 1-2 8 1 8-6 0-4-5-8-10-8ZM7 11h.5M10 7.5h.5M15 7.5h.5M18 11h.5",
    };
    function icon(name, size = 16) {
      return h("svg", { viewBox: "0 0 24 24", width: size, height: size, fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true }, h("path", { d: PATHS[name] }));
    }
    const UI_CSS = `
      .nvi-panel {--nvi-accent:color-mix(in srgb,#1d896c 65%,${C.ink})}
      .nvi-panel * {box-sizing:border-box;min-width:0}
      .nvi-panel :is(button,summary,select,input:not([type=checkbox])) {min-height:32px;max-width:100%}
      .nvi-panel button {transition:background-color .15s,box-shadow .15s}
      .nvi-panel button:enabled:hover {box-shadow:inset 0 0 0 100px color-mix(in srgb,currentColor 8%,transparent)}
      .nvi-panel :is(button,input,select):disabled {cursor:not-allowed!important;opacity:.55}
      .nvi-panel :focus-visible {outline:2px solid ${C.accent};outline-offset:-2px}
      .nvi-panel summary {padding:6px 0}
      .nvi-panel input[type=file] {width:100%;font-size:12px}
      .nvi-panel ::file-selector-button {background:${C.soft};color:${C.ink};border:1px solid ${C.line};border-radius:7px;padding:7px 10px;cursor:pointer}
      .nvi-panel [data-icon] {display:inline-grid;place-items:center;width:32px;padding:0!important}
      .nvi-panel pre {font-family:inherit}
    `;
    const KIND = { face: "脸型", hair: "发型", eyes: "眼睛", body: "体型", skin: "肤色", clothing: "服装", prop: "道具", mark: "标志", action: "动作", color: "颜色", other: "其他" };
    const SHOTS = { auto: "跟随原文", wide: "远景", medium: "中景", close: "特写", pov: "第一人称" };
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
      // Typert Web wraps RPC replies. Direct hosts and provider probes can
      // return plain objects with their own "ok" flag.
      if (value?.ok === true && Object.hasOwn(value, "value")) return value.value;
      if (value?.error || (value?.ok === false && !value.detail)) {
        throw new Error(value?.error?.message || value.message || value.error || "图像服务未能完成操作，请重试。");
      }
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
      const pending = React.useRef(false);
      const body = React.useRef(null);
      const [showImport, setShowImport] = React.useState(false);
      const [showPalette, setShowPalette] = React.useState(false);
      const [editingAnchor, setEditingAnchor] = React.useState(null);
      const [focusId, setFocusId] = React.useState("");
      const [chapter, setChapter] = React.useState("");
      const [preview, setPreview] = React.useState(null);
      const [deleteId, setDeleteId] = React.useState("");
      const go = (next) => {
        setTab(next);
        setShowPalette(false);
        setNotice("");
        setShowImport(false);
        if (body.current) body.current.scrollTop = 0;
      };
      const [data, setData] = React.useState(null);
      const [workId, setWorkId] = React.useState("");
      const [canon, setCanon] = React.useState(null);
      const [importTitle, setImportTitle] = React.useState("");
      const [importText, setImportText] = React.useState("");
      const [importMax, setImportMax] = React.useState("");
      const [importNames, setImportNames] = React.useState("");
      const [extraNames, setExtraNames] = React.useState("");
      const [task, setTask] = React.useState("cover");
      const [profileId, setProfileId] = React.useState("natural-zh");
      const [platformId, setPlatformId] = React.useState("qidian");
      const [archive, setArchive] = React.useState(null);
      const [includeDraft, setIncludeDraft] = React.useState(true);
      const [styleId, setStyleId] = React.useState("");
      const [compiled, setPack] = React.useState(null);
      const [sceneId, setSceneId] = React.useState("");
      const [shot, setShot] = React.useState("auto");
      const [cast, setCast] = React.useState([]);
      const [bookPlan, setBookPlan] = React.useState({ revision: 0, items: [] });
      const [showScenes, setShowScenes] = React.useState(false);
      const [selectedScenes, setSelectedScenes] = React.useState([]);
      const [sceneFilter, setSceneFilter] = React.useState("");
      const [scenePage, setScenePage] = React.useState(0);
      const [cost, setCost] = React.useState("");
      const [planEdit, setPlanEdit] = React.useState("");
      const [actorQuery, setActorQuery] = React.useState("");
      const [mapPreview, setMapPreview] = React.useState(null);
      const [identity, setIdentity] = React.useState({});
      const [versionIndex, setHistory] = React.useState([]);
      const history = versionIndex.filter(item => item.canonRevision === canon?.revision);
      const [left, setLeft] = React.useState(null);
      const [repair, setRepair] = React.useState({});
      const selection = { task, profileId, platformId, includeDraft, focusId, chapter, sceneId, shot, cast };
      const choiceKey = p => JSON.stringify([workId, canon?.revision, p.task, p.profileId, p.task === "cover" ? p.platformId : "",
        p.includeDraft, p.focusId, p.chapter, p.sceneId, p.shot, p.cast]);
      const choices = choiceKey(selection);
      const pack = compiled && compiled.choices === choices && compiled.styleId === styleId &&
        compiled.value.workId === workId && compiled.value.input?.canonRevision === canon?.revision ? compiled.value : null;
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
      const [searchQuery, setSearchQuery] = React.useState("");
      const [searchResults, setSearchResults] = React.useState([]);
      const [bgId, setBgId] = React.useState(() => {
        try { return localStorage.getItem("dsh-novel-image-bg") || "auto"; } catch { return "auto"; }
      });
      const [coverPlan, setCoverPlan] = React.useState(null);
      const [coverImage, setCoverImage] = React.useState("");
      const [coverTitle, setCoverTitle] = React.useState("");
      const [coverAuthor, setCoverAuthor] = React.useState("");
      const [coverLayout, setCoverLayout] = React.useState("top");
      const [coverResult, setCoverResult] = React.useState("");
      const [variantOwner, setVariantOwner] = React.useState("");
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
      const theme = BG_THEMES.find((item) => item.id === bgId);
      const background = theme ? `color-mix(in srgb, ${theme.bg} 45%, ${C.bg})` : `color-mix(in srgb, #729b90 7%, ${C.bg})`;
      React.useEffect(() => {
        try { localStorage.setItem("dsh-novel-image-bg", bgId); } catch { /* ignore */ }
      }, [bgId]);

      const noticeTimer = React.useRef(null);
      React.useEffect(() => () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); }, []);
      const flash = (message) => {
        if (noticeTimer.current) clearTimeout(noticeTimer.current);
        setNotice(message);
        noticeTimer.current = setTimeout(() => setNotice(""), 3600);
      };

      const loadCanon = async (id) => {
        if (!id) return;
        try {
          const value = unwrap(await remote.getCanon(sessionId, { workId: id }));
          setArchive(null);
          setEditingAnchor(null);
          setCanon(value);
          if (value.revision !== canon?.revision) { setSelectedScenes([]); setSceneId(""); setMapPreview(null); setIdentity({}); }
        } catch (e) {
          setArchive(null);
          setCanon(null);
          setPack(null);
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
          setError("无法读取回改历史，请刷新重试。");
        }
      };

      const loadStyles = async (id) => {
        if (!id) return;
        try {
          const value = unwrap(await remote.listStyles(sessionId, { workId: id }));
          setStyles(value.styles ?? []);
        } catch {
          setStyles([]);
          setError("无法读取风格档案，请刷新重试。");
        }
      };

      const loadProviders = async () => {
        try {
          const value = unwrap(await remote.listProviders(sessionId));
          setProviders(value.providers ?? []);
        } catch {
          setProviders([]);
          setError("无法读取生图连接，请刷新重试。");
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

      const loadHistory = async id => {
        if (!remote.versions) return;
        try { setHistory(unwrap(await remote.versions(sessionId, { workId: id })).items); }
        catch (e) { setHistory([]); setError("读取版本失败 · " + (e.message ?? e)); }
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
          if (!mounted.current) return;
          setData(value);
          const next = value.works?.find(w => w.workId === (preferred || workId))?.workId || value.works?.[0]?.workId || "";
          if (workId && next !== workId) return selectBook(next);
          setWorkId(next);
          if (next) {
            await loadCanon(next);
            await loadAssets(next);
            await loadCritiques(next);
            await loadStyles(next);
            await loadJobs(next);
            await loadHistory(next);
            if (remote.storyboard) {
              try { setBookPlan(unwrap(await remote.storyboard(sessionId, { workId: next }))); }
              catch (e) { setError("读取计划失败 · " + (e.message ?? e)); }
            }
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
        if (pending.current) return;
        pending.current = true;
        setBusy(true);
        setError("");
        setNotice("");
        try { return await fn(); }
        catch (e) { setError(String(e?.message ?? e)); return null; }
        finally { pending.current = false; setBusy(false); }
      };

      const doImport = () => run(async () => {
        if (!importText.trim()) throw new Error("先粘贴正文。");
        if (importMax && (!Number.isSafeInteger(Number(importMax)) || Number(importMax) < 1)) {
          throw new Error("导入章节上限须为正整数。");
        }
        const value = unwrap(await remote.importText(sessionId, {
          title: importTitle.trim() || "未命名作品",
          text: importText,
          maxChapterIndex: importMax ? Number(importMax) : undefined,
          characterNames: importNames.split(/[，,、\s]+/).map((item) => item.trim()).filter(Boolean),
        }));
        if (!value?.workId) throw new Error("未收到作品编号，请先刷新核对导入结果。");
        if (mounted.current) { go("canon"); selectBook(value.workId); }
      });

      function clearVersion() {
        setLeft(null); setDraft(null); setDraftPreview(""); setCritique(null);
        setRevision(null); setComparison(null); setRepair({});
      }

      function setOptions(p) {
        setTask(p.task); setProfileId(p.profileId); setPlatformId(p.platformId);
        setIncludeDraft(p.includeDraft); setFocusId(p.focusId); setChapter(p.chapter);
        setSceneId(p.sceneId); setShot(p.shot); setCast(p.cast);
      }

      const restorePack = ({ pack: value, content }) => {
        if (value.input.canonRevision !== canon.revision) throw new Error("设定已变化，请刷新后再打开。");
        const single = value.task !== "scene" && value.input.characterIds?.length === 1;
        const p = { task: value.task, profileId: value.target.profileId, platformId: value.input.platformId || platformId,
          includeDraft: !!value.input.includeDraft, focusId: single ? value.input.characterIds[0] : "", chapter: String(value.input.maxChapterIndex),
          sceneId: value.input.sceneId || "", shot: value.input.shot || "auto", cast: single ? [] : value.input.characterIds ?? [] };
        const style = value.provenance?.styleProfileId || "";
        setOptions(p); setStyleId(style); setPlanEdit(""); clearVersion();
        setPack({ value, choices: choiceKey(p), styleId: style });
        setPaste(content);
      };

      const sceneOptions = scene => ({ ...selection, task: "scene", chapter: String(scene.chapterIndex),
        sceneId: scene.sceneId, focusId: "", cast: characters.filter(c => [c.name, ...(c.aliases ?? [])]
          .some(n => scene.characters?.includes(n) || scene.quote?.includes(n))).map(c => c.characterId) });

      const doCompile = scene => run(async () => {
        if (!workId) throw new Error("先导入作品。");
        const p = scene ? sceneOptions(scene) : selection;
        const limit = p.chapter ? Number(p.chapter) : canon?.maxChapterIndex;
        if (p.chapter && (!Number.isSafeInteger(limit) || limit < 1 || limit > canon.maxChapterIndex)) {
          throw new Error("章节编号须为正整数，且不能超过当前可见范围。");
        }
        const explicit = p.cast.length ? p.cast : p.focusId ? [p.focusId] : null;
        const value = unwrap(await remote.compile(sessionId, {
          workId, task: p.task, profileId, expectedRevision: canon.revision,
          platformId: p.task === "cover" ? platformId : undefined,
          chapterIndex: limit, sceneId: p.sceneId, shot: p.shot,
          characterIds: explicit ?? (p.sceneId ? [] : canon?.characters?.map(c => c.characterId) ?? []),
          strictCast: !!explicit, sceneCast: !!p.sceneId, includeDraft, styleId: styleId || undefined,
        }));
        if (p.focusId && !value.input.characterIds?.includes(p.focusId)) {
          throw new Error("所选角色在这一章还没有可用设定，请换一个角色或章节。");
        }
        const text = unwrap(await remote.exportPack(sessionId, { workId, packId: value.packId, format: "text" }));
        if (scene) { setOptions(p); setPlanEdit(""); go("prompt"); }
        setPack({ value, choices: choiceKey(p), styleId });
        clearVersion();
        setPaste(text.content || "");
        flash("提示词包已生成");
      });

      const doReextract = (addNames = false) => run(async () => {
        const additions = addNames ? extraNames.split(/[，,、\s]+/).filter(Boolean) : [];
        if (addNames && !additions.length) throw new Error("请填写原文中出现的角色名。");
        const characterNames = [...new Set([...canon.characters.map(c => c.name), ...additions])];
        const value = unwrap(await remote.extractCanon(sessionId, {
          workId, expectedRevision: canon.revision, characterNames,
        }));
        setCanon(value);
        setSelectedScenes([]); setSceneId(""); setHistory([]); setIdentity({}); setPlanEdit("");
        setArchive(null);
        setEditingAnchor(null);
        setPack(null);
        if (additions.length && additions.some(name => !value.characters.some(c => c.name === name))) {
          throw new Error("部分角色未在当前范围内找到，请核对原文中的姓名和章节。");
        }
        if (addNames) setExtraNames("");
        flash("已按当前章节范围重新抽取，请检查并编译");
      });

      const doAnchor = (anchorId, patch) => run(async () => {
        const value = unwrap(await remote.updateAnchor(sessionId, {
          workId, anchorId, patch, expectedRevision: canon?.revision,
        }));
        setCanon(value.canon);
        setEditingAnchor(null);
        flash(patch.value ? "已保存改写" : "设定" + STATUS[patch.status]);
      });

      const doAddVariant = (character) => run(async () => {
        if (!variantLabel.trim()) throw new Error("先给变体起个名字（如“受伤”“换装”）。");
        const from = Number(variantFrom);
        const to = variantTo ? Number(variantTo) : 9999;
        if (![from, to].every(Number.isSafeInteger) || from < 1 || from > canon.maxChapterIndex || to < from || to > 9999) {
          throw new Error("开始章节须在当前可见范围内，结束章节不能早于开始章节。");
        }
        const value = unwrap(await remote.addVariant(sessionId, {
          workId,
          characterId: character.characterId,
          label: variantLabel.trim(),
          fromChapter: from, toChapter: to,
          reason: variantReason.trim(),
          expectedRevision: canon?.revision,
        }));
        setCanon(value.canon);
        setVariantOwner("");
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
        setDeleteId("");
        flash("变体已删除");
      });

      const readFile = (file) => new Promise((resolve, reject) => {
        if (!file) return resolve("");
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(reader.error ?? new Error("读取图片失败"));
        reader.readAsDataURL(file);
      });

      const doDraft = file => run(async () => {
        if (!file) throw new Error("先选一张首稿图片。");
        if (!pack) throw new Error("先在「提示词」里编译一个包，首稿才有对照目标。");
        const dataUrl = await readFile(file);
        const base64 = String(dataUrl).replace(/^data:[^;]+;base64,/, "");
        if (!base64) throw new Error("图片读取失败，请重选。");
        const value = unwrap(await remote.importDraft(sessionId, {
          workId, packId: pack.packId, dataBase64: base64, mime: file.type || "image/png",
        }));
        if (draft) setLeft({ draft, dataUrl: draftPreview, critique });
        setRepair({});
        setDraftPreview(dataUrl);
        setDraft(value);
        setComparison(null);
        setCritique(null);
        setRevision(null);
        await loadHistory(workId);
        flash("首稿已导入，可以读图回改");
      });

      const doCritique = () => run(async () => {
        if (!pack || !draft) throw new Error("请先编译提示词包，再导入首稿。");
        const value = unwrap(await remote.critiqueDraft(sessionId, { workId, draftId: draft.draftId, packId: pack?.packId }));
        setCritique(value);
        setRevision(null);
        setComparison(null);
        await loadCritiques(workId);
        flash("读图完成；请看 keep/fix");
      });

      const doCompare = () => run(async () => {
        if (!critique) throw new Error("先读图回改。");
        const previous = left ? left.critique : critiqueHistory.find(item => item.draftId !== draft.draftId && item.packId === pack.packId && item.createdAt < critique.createdAt);
        if (!previous) throw new Error("还没有上一版审稿；先导入二稿再读一次图。");
        const value = unwrap(await remote.compareCritiques(sessionId, {
          workId, baseCritiqueId: previous.critiqueId, nextCritiqueId: critique.critiqueId,
        }));
        setComparison(value);
        flash("已对比上一版");
      });

      const doImportAsset = file => run(async () => {
        if (!file) throw new Error("先选一张图片。");
        const dataUrl = await readFile(file);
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
        setAssetPreview(dataUrl);
        flash("已加入资产库，可设为参考图");
      });

      const showAsset = assetId => run(async () => {
        if (preview?.assetId === assetId) return setPreview(null);
        const value = unwrap(await remote.getAssetImage(sessionId, { workId, assetId }));
        setPreview({ assetId, src: value.dataUrl });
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
        let failure = "";
        for (const file of list) {
          try {
            const dataUrl = await readFile(file);
            unwrap(await remote.importAsset(sessionId, {
              workId,
              dataBase64: String(dataUrl).replace(/^data:[^;]+;base64,/, ""),
              mime: file.type || "image/png",
              kind: assetKind, characterId: assetCharacter || undefined, note: assetNote,
              source: "user",
            }));
            ok += 1;
          } catch (error) {
            failure = String(error?.message ?? error);
          }
        }
        await loadAssets(workId);
        if (failure) throw new Error(`已导入 ${ok}/${list.length} 张。${failure}`);
        flash(`已导入 ${ok} 张图片`);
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
        flash(`已保存连接 ${saved.profileId}（未测试）`);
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
        if (!pack || !critique) throw new Error("先读图回改。");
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

      if (phase !== "ready") return h("div", { style: { ...S.root, padding: 14, overflow: "auto" } },
        h("div", { role: phase === "error" ? "alert" : "status", style: S.card }, error || "正在读取视觉设定…"),
        phase === "error" ? h("button", { type: "button", style: S.primary, disabled: busy, onClick: () => run(refresh) }, "重试") : null);

      const works = data?.works ?? [];
      const profiles = data?.profiles ?? [];
      const platforms = data?.platforms ?? [];
      const characters = canon?.characters ?? [];
      const activeImport = showImport || (!workId && tab === "canon");
      const openImport = () => {
        setShowPalette(false);
        setShowImport(!activeImport);
        if (body.current) body.current.scrollTop = 0;
      };
      const tool = (name, label, fn, expanded) => h("button", {
        type: "button", "data-icon": true, title: label, "aria-label": label, "aria-expanded": expanded,
        style: { ...S.ghost, background: expanded ? C.soft : C.card }, disabled: busy, onClick: fn,
      }, icon(name));
      const nextStep = (description, label, target) => h("div", { style: S.card },
        h("div", { style: S.sub }, description),
        h("button", { type: "button", style: S.primary, onClick: () => go(target) }, label));
      const divider = { borderTop: "1px solid " + C.line, marginTop: 8, paddingTop: 9 };
      const summaryStyle = { fontWeight: 650, cursor: "pointer", padding: "2px 0" };
      const scenes = canon?.illustrations ?? [];
      const toggle = (ids, id) => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id];
      const actionButton = (label, fn, disabled = false, primary = false) =>
        h("button", { type: "button", disabled: busy || disabled, style: primary ? S.primary : S.ghost, onClick: fn }, label);
      const options = dict => Object.entries(dict).map(([id, label]) => h("option", { key: id, value: id }, label));
      const shotPicker = () => h("label", { style: { ...S.label, display: "block" } }, "镜头",
        h("select", { "aria-label": "镜头", disabled: busy, style: S.input, value: shot, onChange: e => setShot(e.target.value) }, options(SHOTS)));
      const priceInput = () => h("label", { style: { ...S.label, display: "block" } }, "预计每张费用（元，可留空）",
        h("input", { type: "number", min: 0, step: 0.01, disabled: busy, style: S.input, placeholder: "未知", value: cost, onChange: e => setCost(e.target.value) }));
      const priceLabel = price => price == null ? "费用未知" : "估计 ¥" + Number(price).toFixed(2);
      const names = ids => ids?.map(id => characters.find(c => c.characterId === id)?.name).filter(Boolean).join(" → ") || "未指定人物";
      const thumbnails = refs => refs.map(slot => h("div", { key: slot.assetId, style: { marginTop: 6 } },
        actionButton((preview?.assetId === slot.assetId ? "收起" : "查看") + " · " + (characters.find(c => c.characterId === slot.characterId)?.name || "通用") +
          " · " + (ASSET_KINDS[slot.kind] || slot.role || slot.kind || "参考图"), () => showAsset(slot.assetId)),
        preview?.assetId === slot.assetId ? h("img", { src: preview.src, alt: "参考图预览", style: { display: "block", maxWidth: "100%", maxHeight: 220, margin: "8px auto" } }) : null));
      const review = input => run(async () => {
        const next = unwrap(await remote.reviewIdentity(sessionId, { ...input, workId, expectedRevision: canon.revision }));
        setIdentity({}); setCanon(next); setPack(null); setArchive(null); setHistory([]);
        setSelectedScenes([]); setSceneId(""); setMapPreview(null);
        flash(input.action === "ignore" ? "已忽略这条描写" : input.action === "aliases" ? "别名已保存，已重新抽取" : "归属已确认");
      });
      const checkMap = (join, confirm) => run(async () => {
        if (!confirm && mapPreview) setMapPreview({ ...mapPreview, join, token: "" });
        let result;
        try {
          result = unwrap(await remote.chapterMap(sessionId, { workId, expectedRevision: canon.revision, join, confirm }));
        } catch (e) {
          setMapPreview(null);
          throw e;
        }
        if (!confirm) return setMapPreview({ ...result, join });
        setChapter(""); setSceneId(""); setPack(null); setSelectedScenes([]); setMapPreview(null); setPlanEdit("");
        setSceneFilter(""); setScenePage(0);
        await refresh();
        flash("已调整为 " + result.count + " 章，原稿备份 " + result.backup);
      });
      function renderChapters() {
        const rows = canon.chapters ?? [];
        const segmented = rows.filter(c => c.segments > 1).length;
        const map = mapPreview?.revision === canon.revision ? mapPreview : null;
        return h("details", { style: S.card },
          h("summary", { style: summaryStyle }, canon.legacyNumbering ? "旧版章号 · 预览合并" : "章节目录 · " + rows.length + " 章" + (segmented ? " · " + segmented + " 个长章" : "")),
          h("div", { style: S.sub }, canon.legacyNumbering ? "仅勾选同一章的续段。相邻同名也可能是独立章节，确认前不会写入。" : "长章内部按段抽取，插图按原章选取。"),
          canon.legacyNumbering && !map ? actionButton("预览旧章号", () => checkMap([])) : null,
          h("div", { style: { maxHeight: 290, overflowY: "auto" } }, (map?.rows ?? rows).map(r =>
            h("div", { key: r.index, style: divider },
              h("strong", null, map ? "旧 " + r.index + " → 第 " + r.next + " 章" : "第 " + r.index + " 章 · " + r.segments + " 段"), " · " + r.title,
              map ? h("div", { style: S.sub }, r.start + (r.chars > 35 ? " … " + r.end : "")) : null,
              map && r.candidate ? h("label", { style: S.row },
                h("input", { type: "checkbox", disabled: busy, checked: map.join.includes(r.index), onChange: () => checkMap(toggle(map.join, r.index)) }), "并入前一章") : null))),
          map ? h("div", { style: divider }, h("p", { style: S.sub }, map.token ? "调整后共 " + map.count + " 章。旧提示词包与计划将失效，原始章节和设定会先备份。" : "正在核对新的章号…"),
            actionButton("确认调整章号并备份", () => checkMap(map.join, map.token), !map.token, true),
            actionButton("取消预览", () => setMapPreview(null))) : null);
      }

      function renderOwnership() {
        const items = canon.pendingOwnership ?? [];
        if (!items.length) return null;
        return h("details", { style: S.card },
          h("summary", { style: summaryStyle }, "多人描写待分配 · " + items.length),
          h("div", { style: S.sub }, "只填属于所选人物的细节。未处理的句子不会自动分给两人。"),
          items.slice(0, 15).map(row => {
            const entry = identity[row.key] || {};
            const patch = value => setIdentity({ ...identity, [row.key]: { ...entry, ...value } });
            return h("div", { key: row.key, style: divider },
              h("span", { style: S.chip(C.muted) }, "第 " + row.chapterIndex + " 章 · " + (KIND[row.kind] || row.kind)),
              h("p", null, row.quote),
              h("select", { style: S.input, disabled: busy, "aria-label": "描写归属", value: entry.characterId || "", onChange: e => patch({ characterId: e.target.value }) },
                h("option", { value: "" }, "选择所属角色"), characters.filter(c => row.candidates.includes(c.characterId)).map(c => h("option", { key: c.characterId, value: c.characterId }, c.name))),
              h("input", { style: { ...S.input, margin: "6px 0" }, disabled: busy, value: entry.value ?? "", placeholder: "明确细节，如手持纸伞", maxLength: 120, onChange: e => patch({ value: e.target.value }) }),
              h("div", { style: S.row }, actionButton("确认归属", () => review({ ...entry, action: "assign", key: row.key }), !entry.characterId || !entry.value?.trim(), true),
                actionButton("忽略此句", () => review({ action: "ignore", key: row.key }))));
          }));
      }

      function visualRows(info) {
        return h("div", null,
          info.changes.map((v, i) => h("div", { key: i, style: { fontSize: 12, padding: "4px 0" } },
            h("strong", null, v.label + " · " + v.variant),
            h("div", { style: { display: "grid", gap: 6, gridTemplateColumns: "1fr 1fr", marginTop: 4 } },
              h("div", { style: { ...S.pre, margin: 0 } }, "基础\n" + (v.from.join("、") || "无")),
              h("div", { style: { ...S.pre, margin: 0, color: C.accent } }, "本章\n" + v.to.join("、"))))),
          info.warnings.map((warning, i) => h("div", { key: i, style: { fontSize: 12, color: C.warn } }, warning)),
          info.current.map((v, i) => h("div", { key: i, style: { fontSize: 12, paddingTop: 4 } },
            h("span", { style: S.chip(C.muted) }, KIND[v.kind] || v.kind), " " + v.value,
            h("div", { style: { ...S.sub, margin: 0 } }, [v.variantId ? "变体" : "基础", STATUS[v.status],
              v.chapter ? "第 " + v.chapter + " 章" : "手动", v.quote].filter(Boolean).join(" · ")))));
      }

      function renderProfile(c) {
        const info = canon.continuity?.find(i => i.characterId === c.characterId);
        if (!info) return null;
        const aliases = identity[c.characterId] ?? c.aliases?.join("、") ?? "";
        return h("details", { style: { marginBottom: 8 } },
          h("summary", { style: summaryStyle }, "视觉档案 · " + info.current.length + " 项" + (info.warnings.length ? " · " + info.warnings.length + " 处需核对" : "")),
          h("label", { style: S.label }, "别名（原文中出现过的称呼）",
            h("input", { style: S.input, disabled: busy, value: aliases, placeholder: "用逗号分隔别名", onChange: e => setIdentity({ ...identity, [c.characterId]: e.target.value }) })),
          actionButton("保存别名并抽取", () => review({ action: "aliases", characterId: c.characterId, names: aliases }), aliases === (c.aliases ?? []).join("、")),
          h("div", { style: S.label }, "沿章变化"),
          info.timeline.map((v, i) => h("div", { key: i, style: { fontSize: 12, borderLeft: "2px solid " + C.line, padding: "3px 8px" } },
            "第 " + v.chapter + " 章" + (v.end && v.end < 9999 ? "至 " + v.end + " 章" : "") + " · " + (v.variant ? "变体" : KIND[v.kind] || v.kind) + " · " + v.value)),
          h("div", { style: S.label }, "截至第 " + canon.maxChapterIndex + " 章"), visualRows(info),
          thumbnails(assets.filter(a => a.reference && a.characterId === c.characterId)));
      }

      const planItems = bookPlan.items.map(i => i.canonRevision === canon?.revision ? i : { itemId: i.itemId, stale: true });
      const activeItems = planItems.filter(i => !i.stale);
      const boardAction = (action, params = {}) => run(async () => {
        const result = unwrap(await remote.storyboard(sessionId, { workId, action, boardRevision: bookPlan.revision,
          expectedRevision: canon.revision, ...params }));
        setBookPlan(result);
        if (action === "prepareAll" && result.items.some(row => row.error)) {
          flash("已保留成功项，请核对未编译草稿的原因");
          return;
        }
        if (action === "add" || action === "replace") {
          setPack(null); clearVersion(); setSelectedScenes([]); setPlanEdit(""); go("jobs");
        }
        if (action === "remove" && pack && planItems.find(i => i.itemId === params.itemId)?.packId === pack?.packId) setPack(null);
        flash(({ remove: "已移出计划", add: "已加入本地计划，重复项已跳过", replace: "已更新草稿，请重新编译" })[action] || "编译完成，尚未提交");
      });
      const planParams = { profileId, shot, styleId, includeDraft, price: cost };
      function renderScenes() {
        if (!scenes.length) return null;
        const list = scenes.filter(s => !sceneFilter || String(s.chapterIndex) === sceneFilter);
        const page = Math.min(scenePage, Math.max(0, Math.ceil(list.length / 6) - 1));
        return h("details", { style: S.card, open: showScenes },
          h("summary", { style: summaryStyle, onClick: e => { e.preventDefault(); setShowScenes(!showScenes); } }, "名场面与插图计划 · " + scenes.length + " 幕"),
          h("div", { style: S.sub }, "选一幕直接编译，或跨章勾选后加入计划。缺少名场面时取章首供核对。"),
          h("select", { style: S.input, "aria-label": "筛选场景章节", value: sceneFilter, onChange: e => { setSceneFilter(e.target.value); setScenePage(0); } },
            h("option", { value: "" }, "全部可见章节"), canon.chapters.map(c => h("option", { key: c.index, value: c.index }, c.index + " · " + c.title))),
          shotPicker(),
          h("div", { style: S.sub }, [profiles.find(p => p.id === profileId)?.label, styles.find(s => s.styleId === styleId)?.name, includeDraft ? "含草稿设定" : "仅确认和锁定项"].filter(Boolean).join(" · ") + "（可在提示词页调整）"),
          h("div", { style: S.row },
            actionButton("每章选一幕", () => setSelectedScenes([...new Map(scenes.slice().reverse().map(s => [s.chapterIndex, s.sceneId])).values()].reverse())),
            actionButton("清空勾选", () => setSelectedScenes([]), !selectedScenes.length)),
          list.slice(page * 6, page * 6 + 6).map(s => h("div", { key: s.sceneId, style: divider },
            h("label", { style: S.row }, h("input", { type: "checkbox", disabled: busy, checked: selectedScenes.includes(s.sceneId),
              onChange: () => setSelectedScenes(toggle(selectedScenes, s.sceneId)) }),
              h("strong", null, "第 " + s.chapterIndex + " 章" + (s.fallback ? " · 章首" : "")), (s.characters ?? []).join("、")),
            h("div", { style: S.pre }, s.quote || s.summary),
            h("div", { style: S.row }, actionButton("编译这幕", () => doCompile(s), false, true),
              actionButton("调整同框与镜头", () => { setOptions(sceneOptions(s)); setPlanEdit(""); setPack(null); go("prompt"); })))),
          list.length > 6 ? h("div", { style: { ...S.row, marginTop: 8 } }, actionButton("上一页", () => setScenePage(page - 1), !page),
            (page + 1) + " / " + Math.ceil(list.length / 6), actionButton("下一页", () => setScenePage(page + 1), (page + 1) * 6 >= list.length)) : null,
          priceInput(),
          h("div", { style: S.row }, actionButton("加入计划（" + selectedScenes.length + "）",
            () => boardAction("add", { ...planParams, sceneIds: selectedScenes }), !selectedScenes.length, true),
            actionButton("查看计划", () => go("jobs"))));
      }

      function renderPlan() {
        if (!canon) return null;
        const unprepared = activeItems.filter(i => !i.packId).length;
        const total = activeItems.every(i => i.price != null) ? activeItems.reduce((n, row) => n + row.price, 0) : null;
        return h("details", { style: S.card, key: "board-" + (pack?.packId || ""), open: !pack && !!planItems.length },
          h("summary", { style: summaryStyle }, "全书插图计划 · " + activeItems.length + " 幕" + (planItems.length > activeItems.length ? " · 有过期项" : "")),
          h("div", { style: S.sub }, "待编译 " + unprepared + " · 已编译 " + (activeItems.length - unprepared) + " · " + priceLabel(total) + "。按每幕一张手填预算，实际以服务商为准。批量编译仅保存在本地。"),
          h("div", { style: S.row }, actionButton("去选名场面", () => { setShowScenes(true); go("canon"); }),
            actionButton("编译全部草稿", () => boardAction("prepareAll"), !unprepared, true)),
          planItems.map(item => {
            const job = item.packId && jobs.find(j => j.packId === item.packId);
            return h("div", { key: item.itemId, style: divider },
              item.stale ? h("div", { style: S.sub }, "设定或章号有变化，请重新选择场景。") :
                h("div", null, h("strong", null, "第 " + item.chapterIndex + " 章 · " + SHOTS[item.shot] + " · " + (job ? JOB_STATUS[job.status] : item.packId ? "已编译" : "草稿")),
                  h("div", { style: S.pre }, item.title),
                  h("div", { style: S.sub }, names(item.characterIds) + " · " + priceLabel(item.price))),
              item.error ? h("div", { style: { color: C.danger } }, item.error) : null,
              h("div", { style: S.row },
                item.stale ? null : item.packId ? actionButton("核对此稿", () => run(async () => {
                  restorePack(unwrap(await remote.openPack(sessionId, { workId, packId: item.packId })));
                  go("jobs"); flash("请逐项确认提示词和参考图");
                }), false, true) : actionButton("单独编译", () => boardAction("prepare", { itemId: item.itemId })),
                item.stale ? null : actionButton("调整草稿", () => {
                  setOptions({ ...selection, task: "scene", ...item, chapter: String(item.chapterIndex), cast: item.characterIds, focusId: "" });
                  setCost(item.price == null ? "" : String(item.price)); setStyleId(item.styleId); setPlanEdit(item.itemId); setPack(null); go("prompt");
                }),
                actionButton("移出计划", () => boardAction("remove", { itemId: item.itemId }))));
          }));
      }

      function renderSceneOptions() {
        const scene = scenes.find(s => s.sceneId === sceneId);
        const selected = focusId ? [focusId] : cast;
        const selectAll = !sceneId && !selected.length;
        return h("div", null,
          h("label", { style: S.label }, "对应原文",
            h("select", { "aria-label": "对应原文", style: S.input, value: sceneId, disabled: busy, onChange: e => {
              const item = scenes.find(s => s.sceneId === e.target.value);
              if (item) setOptions(sceneOptions(item)); else { setSceneId(""); setCast([]); }
            } }, h("option", { value: "" }, "自动选景"),
            scenes.filter(s => s.chapterIndex === Number(chapter || canon?.maxChapterIndex)).map(s =>
              h("option", { key: s.sceneId, value: s.sceneId }, s.summary.slice(0, 30))))),
          scene ? h("div", { style: S.pre }, scene.quote || scene.summary) : null,
          shotPicker(),
          h("div", { style: S.label }, "同框顺序 · 从左到右"),
          h("div", { style: S.row }, characters.map(c => h("label", { key: c.characterId, style: { ...S.row, ...S.ghost } },
            h("input", { type: "checkbox", checked: selectAll || selected.includes(c.characterId), disabled: busy, onChange: () => {
              setCast(toggle(selectAll ? characters.map(x => x.characterId) : selected, c.characterId)); setFocusId("");
            } }), c.name))),
          h("div", { style: S.sub }, selected.length ? names(selected) : sceneId ? "只画场景" : "按章节自动选人"),
          scene ? h("details", { open: !!planEdit, style: divider },
            h("summary", { style: summaryStyle }, planEdit ? "编辑计划中的草稿" : "存入插图计划"),
            priceInput(), actionButton(planEdit ? "保存草稿调整" : "加入插图计划", () =>
              boardAction(planEdit ? "replace" : "add", { ...planParams, sceneIds: [sceneId], itemId: planEdit || undefined, characterIds: selected })),
            planEdit ? actionButton("取消调整", () => { setPlanEdit(""); go("jobs"); }) : null) : null);
      }

      function renderCheck() {
        return h("div", null, (pack.continuity ?? []).map(info => h("details", { key: info.characterId, open: !!(info.warnings.length || info.changes.length), style: divider },
          h("summary", { style: summaryStyle }, info.name + " · " + info.changes.length + " 项变化 · " + info.warnings.length + " 处提醒"), visualRows(info))),
          h("div", { style: S.sub }, "画风来源 · " + (styles.find(s => s.styleId === pack.provenance?.styleProfileId)?.name || "当前章节推断")),
          thumbnails(pack.output.referencePlan?.slots ?? []));
      }

      const openVersion = (item, side) => run(async () => {
        const input = { workId, packId: item.packId, draftId: item.draftId };
        const image = unwrap(await remote.versions(sessionId, { ...input, action: "image" }));
        if (side === "left") { setLeft(image); setComparison(null); return; }
        if (item.packId !== pack?.packId) {
          restorePack(unwrap(await remote.openPack(sessionId, { workId, packId: item.packId })));
        } else if (draft && draft.draftId !== item.draftId) setLeft({ draft, dataUrl: draftPreview, critique });
        setDraft(image.draft); setDraftPreview(image.dataUrl); setRepair(image.draft.edit ?? {});
        setCritique(image.critique); setComparison(null); setRevision(null);
        go("critique");
      });

      const saveRepair = () => run(async () => {
        const { edit } = unwrap(await remote.versions(sessionId, { workId, packId: pack.packId, draftId: draft.draftId,
          action: "edit", editRevision: draft.edit?.revision ?? 0, region: repair.region, fix: repair.fix, keep: repair.keep }));
        setDraft({ ...draft, edit }); setRepair(edit);
        await loadHistory(workId);
        flash("已保存在这一版图片旁，可复制到绘图工具");
      });

      const versionLabel = item => TASK[item.task] + " · 第 " + item.chapterIndex + " 章 · " +
        new Date(item.createdAt).toLocaleString() + (item.edited ? " · 有修改词" : "") + " · " + item.draftId.slice(-4);
      function renderHistory() {
        if (!history.length) return null;
        return h("details", { style: S.card, open: !pack },
          h("summary", { style: summaryStyle }, "恢复已导入的版本 · " + history.length),
          h("div", { style: S.sub }, "按作品与设定版本隔离。打开图片会恢复对应的提示词包。"),
          h("div", { style: { maxHeight: 208, overflowY: "auto" } }, history.map(item =>
            h("div", { key: item.draftId, style: divider }, actionButton(versionLabel(item), () => openVersion(item), draft?.draftId === item.draftId && !!pack)))));
      }

      function renderCompare() {
        if (!draft) return null;
        const others = history.filter(i => i.packId === pack.packId && i.draftId !== draft.draftId);
        const column = (label, image, alt) => h("div", { style: { minWidth: 0 } },
          h("strong", null, label + " · " + image.draft.draftId.slice(-4)),
          h("img", { src: image.dataUrl, alt, style: { width: "100%", height: 184, display: "block", marginTop: 6, borderRadius: 8, background: C.soft, objectFit: "contain" } }),
          image.critique ? h("div", { style: S.sub }, image.critique.summary) : null,
          image.draft.edit ? h("div", { style: S.pre }, image.draft.edit.prompt) : null);
        return h("div", null,
          others.length ? h("label", { style: S.label }, "选择左侧对照版",
            h("select", { style: S.input, disabled: busy, value: left?.draft.draftId ?? "", onChange: e => {
              const item = others.find(i => i.draftId === e.target.value);
              if (item) openVersion(item, "left"); else { setLeft(null); setComparison(null); }
            } }, h("option", { value: "" }, "仅看当前版"), others.map(i => h("option", { key: i.draftId, value: i.draftId }, versionLabel(i))))) : null,
          h("div", { style: { display: "grid", marginTop: 8, gap: 6, gridTemplateColumns: left ? "1fr 1fr" : "1fr" } },
            left ? column("对照", left, "对照版预览") : null,
            column("当前", { draft, dataUrl: draftPreview, critique }, "首稿预览")),
          h("div", { style: S.sub }, "可继续选图添加版本。同一提示词包的两版可并排核对。"),
          h("strong", null, "局部修改词 · 本地"),
          [["region", "改哪里", "如左侧人物的右手"], ["fix", "如何改", "如握住伞柄，修正指节"], ["keep", "保留什么", "如脸型和背光"]].map(([key, label, placeholder]) =>
            h("label", { style: { ...S.label, display: "block" }, key }, label,
              h("input", { style: S.input, disabled: busy, placeholder, maxLength: key === "region" ? 100 : 600,
                value: repair[key] ?? "", onChange: e => setRepair({ ...repair, [key]: e.target.value }) }))),
          h("div", { style: S.row }, actionButton("生成并保存修改词", saveRepair, !repair.region?.trim() || !repair.fix?.trim(), true),
            draft.edit ? actionButton("复制已保存的修改词", () => copy(draft.edit.prompt)) : null,
            left?.draft.edit ? actionButton("沿用对照版修改词", () => setRepair(left.draft.edit)) : null));
      }

      const tabContent = () => {
        if (activeImport) return renderImport();
        if (!workId && tab !== "jobs") return nextStep("先导入一段正文，图片和提示词会保存在对应作品下。", "导入新作品", "canon");
        if (tab === "canon") return renderCanon();
        if (tab === "prompt") return renderPrompt();
        if (tab === "critique") return pack ? renderCritique() : h("div", null, renderHistory(), nextStep("读图时需要对照当前提示词包。请先选择人物和章节，编译后再导入首稿。", "去编译提示词", "prompt"));
        if (tab === "assets") return renderAssets();
        if (tab === "cover") return renderCover();
        return renderJobs();
      };
      const switchTab = (event, i) => {
        const n = TABS.length;
        const next = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        event.currentTarget.parentNode.children[next].focus();
        go(TABS[next][0]);
      };
      return h("div", { className: "nvi-panel", style: { ...S.root, background } },
        h("style", null, UI_CSS),
        h("div", { style: { background: C.card, borderBottom: `1px solid ${C.line}`, padding: "12px 14px 0", flexShrink: 0 } },
          h("div", { style: { ...S.row, gap: 8 } },
            h("span", { style: { display: "grid", placeItems: "center", background: "#166552", color: "white", width: 28, height: 28, borderRadius: 8 } }, icon("image", 18)),
            h("h2", { style: S.title }, "视觉设定"),
            h("span", { style: { color: C.muted, fontSize: 11, marginRight: "auto" } }, data?.version ?? ""),
            tool("palette", "侧栏底色", () => setShowPalette(!showPalette), showPalette),
            tool("refresh", "刷新", () => run(refresh)),
          ),
          workId ? h("div", { style: { ...S.row, marginTop: 10 } },
            h("select", { "aria-label": "当前作品", style: { ...S.input, flex: "1 1 120px", fontWeight: 600 }, value: workId, onChange: e => selectBook(e.target.value) },
              works.map(work => h("option", { key: work.workId, value: work.workId }, work.title + " · " + work.chapterCount + " 章"))),
            h("button", { type: "button", style: { ...S.ghost, ...S.row, gap: 3 }, disabled: busy, onClick: openImport, "aria-expanded": showImport },
              showImport ? null : icon("plus", 14), showImport ? "返回作品" : "导入新作品"),
          ) : null,
          h("div", { role: "tablist", "aria-label": "图像工具", style: { display: "flex", overflowX: "auto", marginTop: 6 } },
            TABS.map(([id, label], i) => h("button", { type: "button", key: id, role: "tab",
              "aria-selected": tab === id && !showImport, tabIndex: tab === id ? 0 : -1,
              style: S.tab(tab === id && !showImport), onClick: () => go(id), onKeyDown: e => switchTab(e, i) }, label))),
        ),
        error || notice || busy ? h("div", { role: error ? "alert" : "status", style: {
          flexShrink: 0, background: C.card, color: error ? C.danger : C.ink, fontSize: 12, padding: "7px 14px",
          borderLeft: `3px solid ${error ? C.danger : C.accent}`, maxHeight: "22%", overflow: "auto" } },
          error || notice || "处理中…") : null,
        h("div", { style: { flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }, ref: body },
          h("div", { style: { margin: "0 auto", maxWidth: 840, padding: 12 } },
            showPalette ? h("div", { style: S.card },
              h("div", { style: { ...S.row, justifyContent: "space-between", marginBottom: 6 } },
                h("strong", null, "底色 · " + (theme?.name ?? "跟随宿主")),
                h("button", { style: S.ghost, onClick: () => { setBgId("auto"); setShowPalette(false); } }, "跟随宿主")),
              h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(36px,1fr))", gap: 6 } },
                BG_THEMES.map(item => h("button", { key: item.id, title: item.name, "aria-label": "底色：" + item.name, "aria-pressed": item.id === bgId,
                  style: { background: item.bg, cursor: "pointer", borderRadius: 8, border: item.id === bgId ? `2px solid ${C.accent}` : `1px solid ${C.line}` },
                  onClick: () => { setBgId(item.id); setShowPalette(false); } })))) : null,
            h("div", { key: activeImport ? "import" : tab, role: "tabpanel", "aria-label": activeImport ? "导入正文" : TABS.find(t => t[0] === tab)?.[1] }, tabContent()),
          ),
        ),
      );

      function renderImport() {
        return h("div", { style: S.card },
          h("div", { style: { fontSize: 17, fontWeight: 650, margin: "2px 0 6px" } }, workId ? "导入新作品" : "从一段正文开始"),
          h("p", { style: S.sub }, "粘贴角色出场或场景描写，在本地提取外貌、服饰和原文出处。确认后就能编写立绘或封面的提示词。"),
          h("label", { style: S.label }, "作品名",
            h("input", { style: S.input, value: importTitle, disabled: busy, onChange: e => setImportTitle(e.target.value), placeholder: "雨夜" })),
          h("label", { style: { ...S.label, display: "block" } }, "正文",
            h("textarea", { style: { ...S.area, minHeight: 144, lineHeight: 1.75 }, value: importText, disabled: busy, onChange: e => setImportText(e.target.value), placeholder: "粘贴正文…" })),
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,170px),1fr))", gap: 10 } },
            h("label", { style: S.label }, "角色名（短文建议填写）",
              h("input", { style: S.input, value: importNames, disabled: busy, onChange: e => setImportNames(e.target.value), placeholder: "角色名，用逗号分隔" })),
            h("label", { style: S.label }, "只导入到第几章（可选）",
              h("input", { style: S.input, type: "number", min: 1, value: importMax, disabled: busy, onChange: e => setImportMax(e.target.value), placeholder: "留空导入全部" }))),
          h("div", { style: { ...S.row, marginTop: 14, justifyContent: "space-between" } },
            h("span", { style: { fontSize: 12, color: C.muted } }, importText.trim().length + " 字 · 不会自动生图"),
            h("button", { style: S.primary, disabled: busy || !importText.trim(), onClick: doImport }, busy ? "处理中…" : "导入并抽取")),
        );
      }

      function renderAnchor(anchor) {
        const { anchorId, status } = anchor;
        const editingThis = editingAnchor?.id === anchorId;
        const act = (label, patch) => h("button", { style: S.ghost, disabled: busy, onClick: () => doAnchor(anchorId, patch) }, label);
        const evidence = anchor.evidence?.[0];
        return h("div", { key: anchorId, style: { borderTop: `1px solid ${C.line}`, padding: "11px 0" } },
          h("div", { style: S.row },
            h("span", { style: { fontSize: 12, color: C.muted } }, KIND[anchor.kind] ?? anchor.kind),
            h("strong", { style: { flex: "1 1 85px", fontSize: 14 } }, anchor.value),
            h("span", { style: S.chip(status === "locked" ? C.ok : status === "rejected" ? C.danger : C.muted) }, STATUS[status] ?? status)),
          evidence ? h("div", { style: { ...S.sub, paddingLeft: 9, margin: "7px 0", borderLeft: `2px solid ${C.line}` } },
            "第" + evidence.chapterIndex + "章 · " + evidence.quote.slice(0, 110)) : null,
          editingThis ? h("div", { style: S.row },
            h("input", { style: { ...S.input, flex: "1 1 132px" }, "aria-label": "改写设定", autoFocus: true, disabled: busy, maxLength: 120, value: editingAnchor.value,
              onChange: e => setEditingAnchor({ id: anchorId, value: e.target.value }) }),
            h("button", { style: S.primary, disabled: busy || !editingAnchor.value.trim(), onClick: () => doAnchor(anchorId, { value: editingAnchor.value.trim(), status: "confirmed" }) }, status === "draft" ? "保存并确认" : "保存改写"),
            h("button", { style: S.ghost, onClick: () => setEditingAnchor(null) }, "取消改写")) :
          h("div", { style: S.row },
            status === "locked" ? act("解锁", { status: "confirmed", unlock: true }) :
            status === "rejected" ? act("恢复为草稿", { status: "draft", reopen: true }) :
            status === "draft" ? act("确认", { status: "confirmed" }) : act("锁定", { status: "locked" }),
            status === "draft" || status === "confirmed" ? h("button", { style: S.ghost, disabled: busy,
              onClick: () => setEditingAnchor({ id: anchorId, value: anchor.value }) }, "改写") : null,
            status === "draft" || status === "confirmed" ? act("否决", { status: "rejected" }) : null));
      }

      function renderCanon() {
        if (!canon) return h("div", { style: S.card }, "未能读取设定，请刷新重试。");
        const pendingCount = characters.flatMap(c => [...(c.anchors ?? []), ...(c.variants ?? []).flatMap(v => v.anchors)]).filter(a => a.status === "draft").length;
        return h("div", null,
          h("div", { style: { ...S.row, margin: "1px 0 11px", gap: 8 } },
            h("span", { style: { color: C.muted, flex: "1 1 126px", fontSize: 12 } }, "截至第 " + canon.maxChapterIndex + " 章 · " + pendingCount + " 条待确认"),
            h("button", { style: S.primary, disabled: busy, onClick: () => go("prompt") }, "去编译提示词")),
          h("div", { style: { ...S.row, marginBottom: 10 } },
            characters.length ? h("button", { style: S.ghost, disabled: busy, onClick: () => doReextract() }, "按当前范围重新抽取") : null,
            h("span", { style: { color: C.muted, fontSize: 12 } }, [canon.style?.genre, canon.style?.medium, "版本 " + canon.revision].filter(Boolean).join(" · ")),
            (canon.hiddenCount || canon.reviewCount) ? h("button", {
              style: S.ghost, disabled: busy, onClick: () => run(async () => {
                if (archive) return setArchive(null);
                setArchive(unwrap(await remote.getCanon(sessionId, { workId, archive: true })));
              }),
            }, archive ? "收起完整档案" : "查看完整档案（可能含后文）") : null,
          ),
          h("details", { style: { ...S.card, padding: "6px 12px" }, open: !characters.length },
            h("summary", { style: { fontWeight: 600, cursor: "pointer" } }, characters.length ? "补充角色名" : "正文已保存，暂未识别出角色"),
            h("p", { style: S.sub }, "填写原文里的姓名，按当前章节范围重新抽取。已确认、锁定和否决的设定会保留。"),
            h("div", { style: { ...S.row, marginBottom: 6 } },
              h("input", { style: { ...S.input, flex: "1 1 140px" }, "aria-label": "补充角色名", disabled: busy,
                value: extraNames, placeholder: "多个姓名用逗号分隔", onChange: e => setExtraNames(e.target.value) }),
              h("button", { style: S.primary, disabled: busy || !extraNames.trim(), onClick: () => doReextract(true) }, "补充并抽取"))),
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
          renderChapters(), renderScenes(), renderOwnership(),
          characters.length > 1 ? h("input", { style: { ...S.input, marginBottom: 9 }, value: actorQuery, type: "search",
            placeholder: "筛选姓名或别名", onChange: e => setActorQuery(e.target.value) }) : null,
          actorQuery && characters.length > 1 && !characters.some(c => [c.name, ...(c.aliases ?? [])].some(n => n.includes(actorQuery.trim()))) ?
            h("p", { style: S.sub }, "没有匹配的人物，请试试姓名或别名。") : null,
          characters.filter(c => characters.length < 2 || [c.name, ...(c.aliases ?? [])].some(n => n.includes(actorQuery.trim()))).map((character) =>
            h("div", { key: character.characterId, style: S.card },
              h("div", { style: { ...S.row, justifyContent: "space-between", marginBottom: 10 } },
                h("strong", { style: { fontSize: 16 } }, character.name),
                h("button", { style: S.ghost, disabled: busy, onClick: () => {
                  setTask("portrait"); setFocusId(character.characterId); setCast([]); setSceneId(""); setShot("auto"); setPlanEdit(""); setPack(null); go("prompt");
                } }, "为此人做立绘")),
              renderProfile(character),
              character.anchors?.length ? character.anchors.map(renderAnchor) : h("p", { style: S.sub }, "当前范围未提取到外貌或服饰描写。请检查角色名和原文。"),
              h("details", { style: { marginTop: 8 } },
                h("summary", { style: { cursor: "pointer", color: C.muted, fontSize: 12 } }, `章节变体（${character.variants?.length ?? 0}）`),
                (character.variants ?? []).map(variant => h("details", { key: variant.variantId, style: { paddingLeft: 8 } },
                  h("summary", { style: { cursor: "pointer" } }, variant.label + " · 第 " + variant.fromChapter + " 章起" + (variant.toChapter < 9999 ? "，至第 " + variant.toChapter + " 章" : "")),
                  variant.anchors.map(renderAnchor),
                  deleteId === variant.variantId ? h("div", { style: S.row },
                    h("button", { style: { ...S.ghost, color: C.danger }, disabled: busy, onClick: () => doRemoveVariant(character, variant) }, "确认删除变体"),
                    h("button", { style: S.ghost, onClick: () => setDeleteId("") }, "取消删除")) :
                    h("button", { style: S.ghost, disabled: busy, onClick: () => setDeleteId(variant.variantId) }, "删除变体"))),
                variantOwner === character.characterId ? h("div", null,
                  h("label", { style: S.label }, "变体名", h("input", { style: S.input, value: variantLabel, onChange: e => setVariantLabel(e.target.value), placeholder: "例如受伤、换装" })),
                  h("div", { style: S.row },
                    h("label", { style: { ...S.label, flex: 1 } }, "开始章节", h("input", { style: S.input, type: "number", min: 1, value: variantFrom, onChange: e => setVariantFrom(e.target.value) })),
                    h("label", { style: { ...S.label, flex: 1 } }, "结束章节", h("input", { style: S.input, type: "number", min: 1, value: variantTo, onChange: e => setVariantTo(e.target.value), placeholder: "不限" }))),
                  h("input", { style: { ...S.input, margin: "6px 0" }, value: variantReason, onChange: e => setVariantReason(e.target.value), placeholder: "原因（可空）" }),
                  h("div", { style: S.row },
                    h("button", { style: S.ghost, disabled: busy || !variantLabel.trim(), onClick: () => doAddVariant(character) }, "复制当前设定"),
                    h("button", { style: S.ghost, onClick: () => setVariantOwner("") }, "取消添加"))) :
                  h("button", { style: S.ghost, disabled: busy || !!variantOwner, onClick: () => {
                    setVariantOwner(character.characterId); setVariantLabel(""); setVariantFrom("1"); setVariantTo(""); setVariantReason("");
                  } }, variantOwner ? "请先完成另一角色的变体" : "添加变体")),
            ),
          ),
        );
      }

      function renderPrompt() {
        return h("div", null,
          h("div", { style: S.card },
            h("strong", null, "这次想画什么？"),
            h("div", { style: S.label }, "任务"),
            h("select", { "aria-label": "任务类型", style: S.input, value: task, onChange: (event) => { setTask(event.target.value); setSceneId(""); setShot("auto"); setCast([]); setPlanEdit(""); } },
              Object.entries(TASK).map(([id, label]) => h("option", { key: id, value: id }, label)),
            ),
            h("div", { style: S.row },
              h("label", { style: { ...S.label, flex: "1 1 116px" } }, "画面主角",
                h("select", { style: S.input, value: cast.length ? "group" : focusId, onChange: e => { setFocusId(e.target.value); setCast(e.target.value || !sceneId ? [] : characters.map(c => c.characterId)); } },
                  cast.length ? h("option", { value: "group", disabled: true }, names(cast)) : null,
                  h("option", { value: "" }, sceneId && !cast.length && !focusId ? "只画场景" : "全部角色"),
                  characters.map(c => h("option", { key: c.characterId, value: c.characterId }, c.name)))),
              h("label", { style: { ...S.label, flex: "1 1 110px" } }, "画到第几章",
                h("input", { style: S.input, type: "number", min: 1, max: canon?.maxChapterIndex, value: chapter,
                  placeholder: String(canon?.maxChapterIndex ?? ""), onChange: e => { setChapter(e.target.value); setSceneId(""); } }))),
            task === "scene" ? renderSceneOptions() : null,
            h("div", { style: S.label }, "目标工具"),
            h("select", { "aria-label": "目标工具", style: S.input, value: profileId, onChange: (event) => setProfileId(event.target.value) },
              profiles.map((profile) => h("option", { key: profile.id, value: profile.id }, profile.label)),
            ),
            h("label", { style: S.row },
              h("input", { type: "checkbox", checked: includeDraft, onChange: event => {
                setIncludeDraft(event.target.checked);
                setPack(null);
              } }), "编译时包含未确认的草稿锚点"),
            h("div", { style: S.label }, "套用风格档案"),
            h("select", { "aria-label": "套用风格档案", style: S.input, value: styleId, onChange: (event) => setStyleId(event.target.value) },
              h("option", { value: "" }, "不套用"),
              styles.map((style) => h("option", { key: style.styleId, value: style.styleId }, style.name)),
            ),
            task === "cover" ? h("div", null,
              h("div", { style: S.label }, "平台预设"),
              h("select", { "aria-label": "平台预设", style: S.input, value: platformId, onChange: changePlatform },
                platforms.map((platform) => h("option", { key: platform.id, value: platform.id }, `${platform.label}${platform.status === "unverified" ? "（未核实）" : ""}`)),
              ),
            ) : null,
            h("div", { style: { ...S.row, marginTop: 8 } }, h("button", { style: { ...S.primary, width: "100%" }, disabled: busy || !canon, onClick: () => doCompile() }, busy ? "编译中…" : "编译提示词包")),
          ),
          pack ? h("div", { style: S.card },
            h("div", { style: S.row }, h("strong", null, "提示词"), h("button", { style: { ...S.ghost, marginLeft: "auto" }, onClick: () => copy(pack.output.positive) }, "复制主提示词")),
            h("pre", { style: S.pre }, pack.output.positive),
            renderCheck(),
            pack.output.negative ? h("div", null, h("div", { style: S.label }, "负面/避免"), h("pre", { style: S.pre }, pack.output.negative)) : null,
            pack.warnings?.length ? h("div", { style: { color: C.warn, fontSize: 12, lineHeight: 1.5 } }, pack.warnings.join("；")) : null,
            h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 6 } }, pack.output.referencePlan?.slots?.length
              ? `参考图：${pack.output.referencePlan.slots.length} 张（${pack.output.referencePlan.slots.map((slot) => `${slot.role}·${slot.weight}`).join("；")}）`
              : "参考图：无（去「资产」设为参考图后重新编译）"),
            h("div", { style: { ...S.row, marginTop: 10 } },
              h("button", { style: S.ghost, onClick: () => copy(paste) }, "复制完整带参包"),
              h("button", { style: S.ghost, onClick: () => go("critique") }, "导入首稿"),
              h("button", { style: S.primary, onClick: () => go("jobs") }, "核对生图任务")),
            h("details", { style: { marginTop: 8 } }, h("summary", { style: { cursor: "pointer", color: C.muted, fontSize: 12 } }, "完整粘贴块"), h("pre", { style: S.pre }, paste)),
          ) : h("div", { style: S.sub }, compiled ? "选项或设定已变化，请重新编译后再复制或提交。" : "编译只在本地整理提示词，不会提交生图任务。"),
        );
      }

      function renderCritique() {
        return h("div", null, renderHistory(),
          h("div", { style: S.card },
            h("div", { style: S.sub }, "选择首稿后先在本地预览。点击「读图回改」会把图片和本次设定发送给当前视觉模型。"),
            h("input", { type: "file", disabled: busy, accept: "image/png,image/jpeg,image/webp,image/gif", onChange: async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              event.target.value = "";
              await doDraft(file);
            } }),
            renderCompare(),
            h("div", { style: { ...S.row, marginTop: 8 } },
              h("button", { style: S.primary, disabled: busy || !draft, onClick: doCritique }, busy ? "读图中…" : "读图回改"),
              h("button", { style: S.ghost, disabled: busy || !critique, onClick: () => doRevise("edit") }, "保留构图改局部"),
              h("button", { style: S.ghost, disabled: busy || !critique, onClick: () => doRevise("regenerate") }, "重新构图"),
            ),
          ),
          critique ? h("div", { style: S.card },
            h("div", { style: S.row },
              h("strong", null, "审稿结论"),
              h("span", { style: S.chip(TONE[critique.overall] ?? C.faint) }, critique.overall),
              h("button", { style: { ...S.ghost, marginLeft: "auto" }, disabled: busy, onClick: doCompare }, left ? "对比两版审稿" : "对比上一版"),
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
            h("div", { style: S.row }, h("strong", null, "修改提示词"), h("button", { style: S.ghost, onClick: () => copy(revision.editPrompt) }, "复制局部修改"), h("button", { style: S.ghost, onClick: () => copy(revision.regeneratePrompt) }, "复制重抽提示词")),
            h("div", { style: S.label }, "edit（保留构图）"),
            h("pre", { style: S.pre }, revision.editPrompt),
            h("div", { style: S.label }, "regenerate（重抽）"),
            h("pre", { style: S.pre }, revision.regeneratePrompt),
            revision.warnings?.length ? h("div", { style: { color: C.warn, fontSize: 11.5 } }, revision.warnings.join("；")) : null,
          ) : null,
          comparison ? h("div", { style: S.card },
            h("div", { style: S.row }, h("strong", null, "审稿差异"), h("span", { style: S.chip(C.faint), marginLeft: "auto" }, `${comparison.summary.resolved} 已解决 / ${comparison.summary.persisting} 还在 / ${comparison.summary.introduced} 新引入 / ${comparison.summary.unchecked ?? 0} 未对照`)),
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
            h("input", { type: "file", disabled: busy, accept: "image/png,image/jpeg,image/webp,image/gif", onChange: async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              event.target.value = "";
              await doImportAsset(file);
            } }),
            h("div", { style: { ...S.row, marginTop: 6 } },
              h("label", { style: { ...S.ghost, cursor: "pointer" } },
                "选文件夹",
                h("input", { type: "file", webkitdirectory: "", multiple: true, disabled: busy, style: { display: "none" }, onChange: event => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = "";
                  if (files.length) doImportFolder(files);
                } }),
              ),
              h("span", { style: { color: C.muted, fontSize: 11 } }, "最多 20 张"),
            ),
            h("div", { style: S.row },
              h("select", { style: { ...S.input, flex: 1 }, value: assetCharacter, onChange: (event) => setAssetCharacter(event.target.value) },
                h("option", { value: "" }, "不绑定角色"),
                (canon?.characters ?? []).map((character) => h("option", { key: character.characterId, value: character.characterId }, character.name)),
              ),
              h("select", { style: { ...S.input, flex: 1 }, value: assetKind, onChange: (event) => setAssetKind(event.target.value) },
                Object.entries(ASSET_KINDS).map(([id, label]) => h("option", { key: id, value: id }, label)),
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
                h("span", { style: S.chip(C.muted) }, ASSET_KINDS[asset.kind] ?? asset.kind),
                h("span", { style: { flex: 1, fontSize: 12.5 } }, [character?.name ?? "未绑定", asset.width && asset.height ? `${asset.width}×${asset.height}` : asset.mime].filter(Boolean).join(" · ")),
                h("span", { style: S.chip(asset.reference ? C.ok : C.faint) }, asset.reference ? "参考图" : "未设参考"),
              ),
              preview?.assetId === asset.assetId ? h("img", { src: preview.src, alt: "资产原图", style: { display: "block", margin: "8px auto", maxHeight: 320, maxWidth: "100%", borderRadius: 8 } }) : null,
              asset.note ? h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 4 } }, asset.note) : null,
              h("div", { style: { ...S.row, marginTop: 6 } },
                h("button", { style: S.ghost, disabled: busy, onClick: () => showAsset(asset.assetId) }, preview?.assetId === asset.assetId ? "收起预览" : "查看图片"),
                h("button", { style: S.ghost, disabled: busy, onClick: () => doSetReference(asset.assetId, !asset.reference, asset) }, asset.reference ? "取消参考" : "设为参考"),
                h("button", { style: S.ghost, disabled: busy, onClick: () => doAnalyzeStyle(asset) }, "发给模型学风格"),
              ),
            );
          }) : h("div", { style: { ...S.card, color: C.muted } }, "还没有资产；先导入一张参考图。"),
          styles.length ? h("div", { style: S.card },
            h("div", { style: { fontWeight: 700, marginBottom: 6 } }, "风格档案"),
            styles.map((style) => h("div", { key: style.styleId, style: { borderTop: `1px solid ${C.line}`, paddingTop: 6, marginTop: 6 } },
              h("div", { style: S.row },
                h("span", { style: { flex: 1, fontSize: 12.5 } }, style.name),
                h("span", { style: S.chip(C.muted) }, style.kind),
                h("button", { style: S.ghost, onClick: () => { setStyleId(style.styleId); go("prompt"); } }, "套用"),
              ),
              h("div", { style: { color: C.muted, fontSize: 11.5, marginTop: 3 } }, [style.medium, style.composition, style.layoutNotes].filter(Boolean).join(" · ").slice(0, 160)),
            )),
          ) : null,
        );
      }

      function renderJobs() {
        const current = providers.find((provider) => provider.profileId === jobProvider);
        return h("div", null, renderPlan(),
          h("div", { style: S.card },
            h("div", { style: S.sub }, current?.kind === "mock" ? "离线试跑只返回测试图片，不联网、不计费。" : "提交后会将提示词和所列参考图发给所选服务，可能产生费用。"),
            h("div", { style: S.label }, "提交到"),
            h("select", { "aria-label": "提交到", disabled: busy, style: S.input, value: jobProvider, onChange: event => { setJobProvider(event.target.value); setProviderTestResult(null); } },
              providers.map((provider) => h("option", { key: provider.profileId, value: provider.profileId }, provider.kind === "mock" ? "Mock · 离线试跑" : `${provider.label}（${provider.kind} · ${provider.profileId}）`)),
            ),
            current?.kind !== "mock" ? h("div", { style: S.sub }, current ? "端点 · " + current.endpoint + " · " + (current.status === "verified" ? "已验证" : "待验证") : "未选择连接，请在下方登记或选择已有连接。") : null,
            current?.targetError ? h("div", { style: { color: C.warn } }, current.targetError) : null,
            current?.invalidCredential ? h("div", { style: { color: C.danger } }, "旧配置含无效凭据。请在下方清除，并更换曾粘贴的密钥。") : null,
            current ? h("div", { style: { ...S.row, marginTop: 4 } }, h("button", { style: S.ghost, disabled: busy, onClick: () => doTestProvider(current.profileId) }, "测试连接"), providerTestResult ? h("span", { style: { color: providerTestResult.ok ? C.ok : C.danger, fontSize: 11.5 } }, providerTestResult.detail) : null) : null,
            h("div", { style: { ...S.row, marginTop: 8 } },
              pack ? h("div", { style: { width: "100%", overflowWrap: "anywhere", fontSize: 12 } },
                h("strong", null, "提交前核对"),
                h("div", null, [TASK[pack.task], profiles.find(p => p.id === pack.target?.profileId)?.label,
                  names(pack.input.characterIds)].filter(Boolean).join(" · ")),
                h("div", null, "截至第 " + pack.input.maxChapterIndex + " 章 · " + pack.packId),
                h("div", null, "模型或工作流 · " + (current?.model || current?.workflowId || current?.kind || "未选择")),
                h("div", null, current?.kind === "mock" ? "离线试跑 ¥0" : priceLabel(activeItems.find(i => i.packId === pack.packId)?.price) + " · 仅单次预算"),
                h("pre", { style: S.pre }, pack.output.positive),
                renderCheck(),
                h("div", null, "发送参考图 " + (pack.output.referencePlan?.slots?.length ?? 0) + " 张"),
                (pack.output.referencePlan?.slots ?? []).map(slot => h("div", { key: slot.assetId },
                  slot.assetId + " · " + slot.role + " · " + (canon.characters.find(c => c.characterId === slot.characterId)?.name ?? "通用"))),
                pack.output.referencePlan?.dropped ? h("div", { style: { color: C.warn } }, "模板容量不足，未选入 " + pack.output.referencePlan.dropped + " 张参考图") : null,
              ) : null,
              h("button", { style: S.primary, disabled: busy || !pack || !current || !!current.targetError, onClick: doSubmitJob }, pack ? current?.kind === "mock" ? "提交当前提示词包" : "确认发送本张（可能计费）" : "先编译提示词包"),
              !pack ? h("button", { style: S.ghost, onClick: () => go(workId ? "prompt" : "canon") }, workId ? "去编译提示词" : "导入新作品") : null,
              h("button", { style: S.ghost, disabled: !workId, onClick: () => loadJobs(workId) }, "刷新任务"),
            ),
            h("details", { style: { marginTop: 8 } },
              h("summary", { style: { cursor: "pointer", color: C.muted, fontSize: 12 } }, "管理生图连接"),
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
              h("div", { style: { ...S.row, marginTop: 8 } }, h("button", { style: S.ghost, disabled: busy, onClick: doSaveProvider }, "保存连接")),
              h("div", { style: { color: C.muted, fontSize: 11, marginTop: 4 } }, "不保存明文 Key；OpenAI 兼容只接受 https 或 localhost。"),
            ),
          ),
          jobs.length ? jobs.map((job) => h("div", { key: job.jobId, style: S.card },
            h("div", { style: S.row },
              h("span", { style: S.chip(job.status === "succeeded" ? C.ok : job.status === "failed" ? C.danger : C.muted) }, JOB_STATUS[job.status] ?? job.status),
              h("span", { style: { flex: 1, fontSize: 11.5, color: C.muted } }, `${job.providerProfileId} · ${new Date(job.createdAt).toLocaleString()} · 尝试 ${job.attempts ?? 1}`),
              h("button", { style: S.ghost, onClick: () => loadJobs(workId) }, "刷新状态"),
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
            job.target ? h("details", { style: S.sub }, h("summary", null, "提交详情"), [job.target.origin, job.target.model || job.target.workflowId, job.packId, job.remoteId, job.createdAt].filter(Boolean).join(" · ")) :
              h("div", { style: S.sub }, "旧任务缺少原服务信息，请先核对远端结果。"),
            job.interrupted || job.needsReview ? h("div", { style: { color: C.warn } }, "待核实 · 请先查询原服务，避免重复生成。") : null,
            job.status === "stopped-local" ? h("div", { style: { color: C.warn } }, "仅本地停止，远端可能仍在执行，请核实后再重试。") : null,
            job.errorMessage ? h("div", { style: { color: C.danger, fontSize: 11.5, marginTop: 4 } }, `${job.errorCode ?? "error"}：${job.errorMessage}`) : null,
            job.result?.assetIds?.map((assetId, i) => h("div", { key: assetId, style: { marginTop: 8 } },
              h("button", { style: S.ghost, disabled: busy, onClick: () => showAsset(assetId) }, preview?.assetId === assetId ? "收起预览" : "查看结果 " + (i + 1)),
              preview?.assetId === assetId ? h("img", { src: preview.src, alt: "任务结果", style: { display: "block", marginTop: 8, maxHeight: 320, maxWidth: "100%" } }) : null)),
          )) : h("div", { style: { ...S.card, color: C.muted } }, "提交后可以在这里跟踪进度、取消任务或查看结果。"),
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
            h("input", { type: "file", disabled: busy, accept: "image/png,image/jpeg,image/webp", onChange: async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              event.target.value = "";
              try {
                const dataUrl = await readFile(file);
                setCoverImage(dataUrl);
                setCoverResult("");
              } catch (error) {
                setError(String(error?.message ?? error));
              }
            } }),
            h("div", { style: S.label }, "平台"),
            h("select", { "aria-label": "平台预设", style: S.input, value: platformId, onChange: changePlatform },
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
              h("button", { style: S.primary, disabled: busy || !coverImage, onClick: doExportCover }, "导出叠字 PNG"),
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
      const [failed, setFailed] = React.useState(false);
      const launch = async () => {
        try { await open(); setFailed(false); }
        catch { setFailed(true); }
      };
      return h("button", { type: "button", className: "nvi-open", title: failed ? "打开失败，请从右侧边栏选择图像，或点击重试" : "打开视觉设定",
        "aria-label": failed ? "重试打开视觉设定" : "打开视觉设定", onClick: launch,
        onMouseEnter: e => { e.currentTarget.style.background = C.card; },
        onMouseLeave: e => { e.currentTarget.style.background = C.soft; },
        style: { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5, flexShrink: 0, minHeight: 30, padding: "0 9px",
          border: `1px solid ${C.line}`, borderRadius: 8, background: C.soft, color: failed ? C.danger : C.ink, cursor: "pointer", fontSize: 12, whiteSpace: "nowrap" } },
        icon("image"), failed ? "重试" : "图像");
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
              inject: () => ({ open: () => right.openTab(TAB_KIND) }) }, OpenButton)), "novel-image: header button");
        });
        ctx.effect(() => () => { try { seat?.(); } catch { /* gone */ } });
      },
    };
  },
});

