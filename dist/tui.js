// tui.tsx
import { memo as _$memo } from "@opentui/solid";
import { createComponent as _$createComponent } from "@opentui/solid";
import { insert as _$insert } from "@opentui/solid";
import { effect as _$effect } from "@opentui/solid";
import { insertNode as _$insertNode } from "@opentui/solid";
import { setProp as _$setProp } from "@opentui/solid";
import { createElement as _$createElement } from "@opentui/solid";
import { Plugin } from "@opencode/plugin/tui";
import { Index, Show, createEffect, createMemo, createSignal, onCleanup, onMount } from "solid-js";

// core.ts
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
var PROVIDERS = {
  "opencode-go": {
    id: "opencode-go",
    title: "OpenCode Go",
    baseUrl: "https://opencode.ai/zen/go/v1",
    path: "/usage"
    // No dollar budgets: the usage API only reports percentages, and the
    // per-model allowances on the pricing page are reference information shown
    // separately (see GO_MODEL_ALLOWANCE).
  },
  "cline-pass": {
    id: "cline-pass",
    title: "ClinePass",
    baseUrl: "https://api.cline.bot/api/v1",
    path: "/users/me/plan/usage-limits",
    planPath: "/users/me/plan"
  }
};
var GO_MODEL_ALLOWANCE = {
  "kimi-k3": {
    go: 15,
    plus: 60
  },
  "qwen3.8-max": {
    go: 15,
    plus: 60
  },
  "grok-4.7": {
    go: 15,
    plus: 60
  },
  "grok-4.6": {
    go: 15,
    plus: 60
  },
  "glm-5.3": {
    go: 15,
    plus: 120
  },
  "glm-5.2": {
    go: 60,
    plus: 180
  },
  "deepseek-v4-pro": {
    go: 15,
    plus: 60
  },
  "kimi-k2.7-code": {
    go: 60,
    plus: 180
  },
  "hy4-preview": {
    go: 30,
    plus: 120
  },
  "gpt-5.6-luna": {
    go: 15,
    plus: 60
  },
  "space-bunny": {
    go: 30,
    plus: 120
  },
  "minimax-m3": {
    go: 60,
    plus: 180
  },
  "mimo-v2.6-pro": {
    go: 15,
    plus: 60
  },
  "mimo-v2.5-pro": {
    go: 15,
    plus: 60
  },
  "minimax-m2.7": {
    go: 60,
    plus: 240
  },
  "claude-haiku-5-5": {
    go: 15,
    plus: 60
  },
  "gpt-6-luna": {
    go: 15,
    plus: 60
  },
  "qwen3.7-plus": {
    go: 60,
    plus: 180
  },
  hy3: {
    go: 60,
    plus: 240
  },
  "qwen3.8-flash": {
    go: 30,
    plus: 90
  },
  "glm-5.3-flash": {
    go: 60,
    plus: 180
  },
  "deepseek-v4-flash-vision-exp": {
    go: 15,
    plus: 60
  },
  "longcat-2.0": {
    go: 60,
    plus: 240
  },
  "deepseek-v4-flash": {
    go: 30,
    plus: 120
  },
  "mimo-v2.6-flash": {
    go: 60,
    plus: 120
  },
  "mimo-v2.5": {
    go: 60,
    plus: 120
  },
  "deepseek-v4.1-flash": {
    go: 80,
    plus: 160
  },
  "muse-spark-1.3-contributor": {
    go: 60,
    plus: 120
  },
  "muse-spark-1.2-contributor": {
    go: 60,
    plus: 120
  },
  "longcat-2.5-preview-free": "free",
  "step-5-preview-free": "free"
};
function modelAllowance(modelID) {
  if (!modelID) return void 0;
  return GO_MODEL_ALLOWANCE[modelID];
}
var WINDOW_LABEL = {
  hour5: "5 hours",
  weekly: "Weekly",
  monthly: "Monthly"
};
function resolveProvider(providerID, options) {
  const base = PROVIDERS[providerID];
  if (!base) return void 0;
  const override = options?.limits?.[providerID];
  if (!override) return base;
  return {
    ...base,
    limits: {
      ...base.limits ?? {},
      ...override
    }
  };
}
var WINDOW_ORDER = ["hour5", "weekly", "monthly"];
var WINDOW_COUNT = WINDOW_ORDER.length;
function authPaths() {
  const home = homedir();
  const paths = [join(home, ".local", "share", "opencode", "auth.json")];
  if (process.env.XDG_DATA_HOME) paths.push(join(process.env.XDG_DATA_HOME, "opencode", "auth.json"));
  if (process.env.LOCALAPPDATA) paths.push(join(process.env.LOCALAPPDATA, "opencode", "auth.json"));
  if (process.env.APPDATA) paths.push(join(process.env.APPDATA, "opencode", "auth.json"));
  return paths;
}
function extractKey(entry) {
  if (!entry) return void 0;
  if (Array.isArray(entry)) {
    for (const item of entry) {
      const key = extractKey(item);
      if (key) return key;
    }
    return void 0;
  }
  if (typeof entry !== "object") return void 0;
  for (const field of ["key", "apiKey", "access", "token"]) {
    const value = entry[field];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return void 0;
}
function keyFromCredentials(entries, providerID) {
  const list = Array.isArray(entries) ? entries : Array.isArray(entries?.data) ? entries.data : [];
  const matches = list.filter((entry) => entry?.integrationID === providerID);
  const preferred = matches.find((entry) => entry?.active === true) ?? matches[0];
  return extractKey(preferred?.value);
}
async function resolveKey(providerID, fromHost) {
  const envName = `${providerID.toUpperCase().replace(/-/g, "_")}_API_KEY`;
  const fromEnv = process.env[envName];
  if (fromEnv) return fromEnv;
  if (fromHost) {
    try {
      const key = await fromHost(providerID);
      if (key) return key;
    } catch {
    }
  }
  for (const path of authPaths()) {
    try {
      if (!existsSync(path)) continue;
      const store = JSON.parse(await readFile(path, "utf-8"));
      const key = extractKey(store?.[providerID]);
      if (key) return key;
    } catch {
    }
  }
  return void 0;
}
function toMs(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
}
function buildWindow(kind, percent, resetsAt, limits, status) {
  return {
    kind,
    label: WINDOW_LABEL[kind],
    percent,
    limit: limits?.[kind],
    resetsAt,
    status
  };
}
var CLINE_CAP_UNIT_USD = 1e-8;
var capCache = /* @__PURE__ */ new Map();
var CAP_TTL_MS = 6 * 60 * 60 * 1e3;
async function fetchPlanCaps(config, key, timeoutMs) {
  if (!config.planPath) return void 0;
  const hit = capCache.get(config.id);
  if (hit && Date.now() - hit.at < CAP_TTL_MS) return hit.caps;
  try {
    const url = config.baseUrl.replace(/\/$/, "") + config.planPath;
    const data = await readJson(url, key, timeoutMs);
    const threshold = data?.data?.plan?.entitlements?.cline_pass?.inferenceCapThreshold;
    if (!threshold) return void 0;
    const caps = {
      hour5: Number(threshold.last5HoursUsageCostUSDPerUser) * CLINE_CAP_UNIT_USD,
      weekly: Number(threshold.last7daysUsageCostUSDPerUser) * CLINE_CAP_UNIT_USD,
      monthly: Number(threshold.last30daysUsageCostUSDPerUser) * CLINE_CAP_UNIT_USD
    };
    if (!Object.values(caps).every((n) => Number.isFinite(n) && n > 0)) return void 0;
    capCache.set(config.id, {
      at: Date.now(),
      caps
    });
    return caps;
  } catch {
    return void 0;
  }
}
function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}
async function readJson(url, key, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: "application/json"
      },
      signal: controller.signal
    });
    if (res.status === 401 || res.status === 403) throw httpError(res.status, "API key rejected");
    if (res.status === 429) throw httpError(429, "rate limited by the usage API");
    if (!res.ok) throw httpError(res.status, `usage API ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}
function backoffFor(error, currentMs, baseMs, maxMs = 5 * 6e4) {
  const status = Number(error?.status) || 0;
  const transient = status === 0 || status === 429 || status >= 500 && status < 600;
  if (!transient) return baseMs;
  return Math.min(Math.max(currentMs, baseMs) * 2, maxMs);
}
function isTransient(error) {
  const status = Number(error?.status) || 0;
  return status === 0 || status === 429 || status >= 500 && status < 600;
}
async function fetchUsage(config, key, timeoutMs = 1e4) {
  const url = config.baseUrl.replace(/\/$/, "") + config.path;
  const data = await readJson(url, key, timeoutMs);
  if (config.id === "cline-pass") {
    const limits = Array.isArray(data?.data?.limits) ? data.data.limits : [];
    const map = {
      five_hour: "hour5",
      weekly: "weekly",
      monthly: "monthly"
    };
    const caps = await fetchPlanCaps(config, key, timeoutMs);
    const windows2 = [];
    for (const kind of WINDOW_ORDER) {
      const hit = limits.find((l) => map[l?.type] === kind);
      if (!hit) continue;
      windows2.push(buildWindow(kind, Number(hit.percentUsed) || 0, toMs(hit.resetsAt), caps ?? config.limits));
    }
    if (windows2.length === 0) throw new Error("usage API returned an unexpected shape");
    return windows2;
  }
  const usage = data?.usage;
  const sources = {
    hour5: usage?.rolling,
    weekly: usage?.weekly,
    monthly: usage?.monthly
  };
  const windows = [];
  for (const kind of WINDOW_ORDER) {
    const src = sources[kind];
    if (!src) continue;
    const status = typeof src.status === "string" ? src.status : void 0;
    windows.push(buildWindow(kind, Number(src.percent) || 0, toMs(src.resetsAt), void 0, status));
  }
  if (windows.length === 0) throw new Error("usage API returned an unexpected shape");
  return windows;
}
function goWindowsFromLimits(info) {
  const go = info?.go ?? info?.data?.go;
  if (!go) return void 0;
  const meters = {
    hour5: go.rolling,
    weekly: go.weekly,
    monthly: go.monthly
  };
  const windows = [];
  for (const kind of WINDOW_ORDER) {
    const meter = meters[kind];
    if (!meter) continue;
    windows.push(buildWindow(kind, Number(meter.percent) || 0, toMs(meter.resetsAt), void 0, meter.limited === true ? "limited" : "ok"));
  }
  return windows.length > 0 ? windows : void 0;
}
var MINUTE = 6e4;
var HOUR = 60 * MINUTE;
var DAY = 24 * HOUR;
function clampPercent(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}
function formatUsd(value) {
  return `$${value.toFixed(2)}`;
}
function usedUsd(window) {
  if (window.limit == null) return void 0;
  return window.percent / 100 * window.limit;
}
function rightAlign(value, width) {
  return value.padStart(width);
}
function resetText(resetsAt, now) {
  if (resetsAt == null) return "--";
  const remaining = resetsAt - now;
  if (remaining <= 0) return "now";
  if (remaining < HOUR) return `${Math.max(1, Math.floor(remaining / MINUTE))}m`;
  if (remaining < DAY) {
    const h2 = Math.floor(remaining / HOUR);
    const m = Math.floor(remaining % HOUR / MINUTE);
    return m > 0 && h2 < 10 ? `${h2}h${m}m` : `${h2}h`;
  }
  const d = Math.floor(remaining / DAY);
  const h = Math.floor(remaining % DAY / HOUR);
  return h > 0 ? `${d}d ${h}h` : `${d}d`;
}
var WARN_AT = 50;
var DANGER_AT = 80;
function severity(percent) {
  if (percent >= DANGER_AT) return "danger";
  if (percent >= WARN_AT) return "warn";
  return "ok";
}
function isWindowLimited(window) {
  return Boolean(window.status && window.status !== "ok");
}
function windowSeverity(window) {
  if (isWindowLimited(window)) return "danger";
  return severity(window.percent);
}

// tui.tsx
var REFRESH_MS = 3e4;
var MAX_BACKOFF_MS = 5 * 6e4;
var STATUS_WIDTH = 4;
function readPalette(theme) {
  const action = theme?.text?.action?.primary;
  const base = theme?.text?.base;
  return {
    text: base,
    muted: theme?.text?.muted,
    accent: action?.base ?? base,
    // Green / yellow / red usage states come from the theme's semantic feedback
    // colours so they stay consistent with the active theme.
    green: theme?.text?.feedback?.success?.base ?? "#3FB950",
    warn: theme?.text?.feedback?.warning?.base ?? base,
    danger: theme?.text?.feedback?.error?.base ?? base,
    // Use the theme's border colour for the unfilled track: it is guaranteed to
    // contrast with the sidebar panel background (raised.base is the panel
    // colour itself, which made the track invisible).
    track: theme?.border?.base ?? theme?.background?.raised?.base
  };
}
function severityColor(palette, window) {
  const level = windowSeverity(window);
  if (level === "danger") return palette.danger;
  if (level === "warn") return palette.warn;
  return palette.green;
}
function ProgressBar(props) {
  const pct = () => Math.max(0, Math.min(100, props.percent));
  return (() => {
    var _el$ = _$createElement("box"), _el$2 = _$createElement("box"), _el$3 = _$createElement("box");
    _$insertNode(_el$, _el$2);
    _$insertNode(_el$, _el$3);
    _$setProp(_el$, "width", "100%");
    _$setProp(_el$, "height", 1);
    _$setProp(_el$, "flexDirection", "row");
    _$effect((_p$) => {
      var _v$ = Math.max(pct(), 0.01), _v$2 = props.color, _v$3 = Math.max(100 - pct(), 0.01), _v$4 = props.track;
      _v$ !== _p$.e && (_p$.e = _$setProp(_el$2, "flexGrow", _v$, _p$.e));
      _v$2 !== _p$.t && (_p$.t = _$setProp(_el$2, "backgroundColor", _v$2, _p$.t));
      _v$3 !== _p$.a && (_p$.a = _$setProp(_el$3, "flexGrow", _v$3, _p$.a));
      _v$4 !== _p$.o && (_p$.o = _$setProp(_el$3, "backgroundColor", _v$4, _p$.o));
      return _p$;
    }, {
      e: void 0,
      t: void 0,
      a: void 0,
      o: void 0
    });
    return _el$;
  })();
}
function WindowRow(props) {
  const pct = () => clampPercent(props.window.percent);
  const color = () => severityColor(props.palette, props.window);
  const limited = () => isWindowLimited(props.window);
  const resetLabel = createMemo(() => `\u21BB ${resetText(props.window.resetsAt, props.now)}`);
  const amountText = createMemo(() => {
    const used = usedUsd(props.window);
    if (used == null || props.window.limit == null) return "";
    return `${formatUsd(used)} / ${formatUsd(props.window.limit)}`;
  });
  return (() => {
    var _el$4 = _$createElement("box"), _el$5 = _$createElement("box"), _el$6 = _$createElement("box"), _el$7 = _$createElement("text"), _el$9 = _$createElement("text"), _el$0 = _$createElement("box"), _el$1 = _$createElement("text"), _el$10 = _$createElement("box");
    _$insertNode(_el$4, _el$5);
    _$insertNode(_el$4, _el$0);
    _$setProp(_el$4, "flexDirection", "column");
    _$setProp(_el$4, "width", "100%");
    _$setProp(_el$4, "marginTop", 1);
    _$insertNode(_el$5, _el$6);
    _$insertNode(_el$5, _el$9);
    _$setProp(_el$5, "flexDirection", "row");
    _$setProp(_el$5, "width", "100%");
    _$insertNode(_el$6, _el$7);
    _$setProp(_el$6, "flexGrow", 1);
    _$setProp(_el$6, "flexDirection", "row");
    _$insert(_el$7, () => props.window.label);
    _$insert(_el$6, _$createComponent(Show, {
      get when() {
        return limited();
      },
      get children() {
        var _el$8 = _$createElement("text");
        _$insert(_el$8, () => `  ${props.window.status}`);
        _$effect((_$p) => _$setProp(_el$8, "fg", color(), _$p));
        return _el$8;
      }
    }), null);
    _$insert(_el$9, () => rightAlign(`${pct()}%`, 5));
    _$insert(_el$4, _$createComponent(ProgressBar, {
      get percent() {
        return props.window.percent;
      },
      get color() {
        return color();
      },
      get track() {
        return props.palette.track;
      }
    }), _el$0);
    _$insertNode(_el$0, _el$1);
    _$insertNode(_el$0, _el$10);
    _$setProp(_el$0, "flexDirection", "row");
    _$setProp(_el$0, "width", "100%");
    _$insert(_el$1, resetLabel);
    _$setProp(_el$10, "flexGrow", 1);
    _$insert(_el$0, _$createComponent(Show, {
      get when() {
        return amountText() !== "";
      },
      get children() {
        var _el$11 = _$createElement("text");
        _$insert(_el$11, amountText);
        _$effect((_$p) => _$setProp(_el$11, "fg", props.palette.muted, _$p));
        return _el$11;
      }
    }), null);
    _$effect((_p$) => {
      var _v$5 = color(), _v$6 = color(), _v$7 = props.palette.muted;
      _v$5 !== _p$.e && (_p$.e = _$setProp(_el$7, "fg", _v$5, _p$.e));
      _v$6 !== _p$.t && (_p$.t = _$setProp(_el$9, "fg", _v$6, _p$.t));
      _v$7 !== _p$.a && (_p$.a = _$setProp(_el$1, "fg", _v$7, _p$.a));
      return _p$;
    }, {
      e: void 0,
      t: void 0,
      a: void 0
    });
    return _el$4;
  })();
}
function UsagePanel(props) {
  const ctx = props.context;
  const palette = createMemo(() => readPalette(ctx.theme));
  const providerID = createMemo(() => ctx.ui.model.current()?.providerID);
  const modelID = createMemo(() => ctx.ui.model.current()?.modelID);
  const config = createMemo(() => {
    const id = providerID();
    return id ? resolveProvider(id, ctx.options) : void 0;
  });
  const allowanceText = createMemo(() => {
    if (providerID() !== "opencode-go") return "";
    const allowance = modelAllowance(modelID());
    if (allowance === "free") return "\u221E";
    if (!allowance) return "\u2014";
    return `$${allowance.go}/$${allowance.plus}`;
  });
  const [windows, setWindows] = createSignal([]);
  const [loading, setLoading] = createSignal(false);
  const [error, setError] = createSignal("");
  const [now, setNow] = createSignal(Date.now());
  const [lastOkAt, setLastOkAt] = createSignal(void 0);
  const [nextRetryAt, setNextRetryAt] = createSignal(void 0);
  const baseMs = Number(props.context?.options?.refreshMs) || REFRESH_MS;
  let pollMs = baseMs;
  let credentialCache;
  const readCredentials = async () => {
    const client = ctx.client;
    if (typeof client?.credential?.list !== "function") return void 0;
    if (credentialCache && Date.now() - credentialCache.at < 6e4) return credentialCache.entries;
    const entries = await client.credential.list();
    credentialCache = {
      at: Date.now(),
      entries
    };
    return entries;
  };
  const keyFromHost = async (id) => keyFromCredentials(await readCredentials(), id);
  const goFromHost = async () => {
    const client = ctx.client;
    const limits = client?.experimental?.usage?.limits;
    if (typeof limits !== "function") return void 0;
    try {
      const location = ctx.location ?? ctx.data?.location?.default?.();
      const result = await limits.call(client.experimental.usage, location ? {
        location
      } : void 0);
      return goWindowsFromLimits(result);
    } catch {
      return void 0;
    }
  };
  const inflight = /* @__PURE__ */ new Set();
  const refresh = async () => {
    const cfg = config();
    if (!cfg || inflight.has(cfg.id)) return;
    inflight.add(cfg.id);
    setLoading(true);
    try {
      let next = cfg.id === "opencode-go" ? await goFromHost() : void 0;
      if (!next) {
        const key = await resolveKey(cfg.id, keyFromHost);
        if (!key) {
          setWindows([]);
          setError("API key not found");
          setNextRetryAt(void 0);
          pollMs = baseMs;
          return;
        }
        next = await fetchUsage(cfg, key);
      }
      if (config()?.id === cfg.id) {
        setWindows(next);
        setError("");
        setLastOkAt(Date.now());
        setNextRetryAt(void 0);
      }
      pollMs = baseMs;
    } catch (err) {
      const message = err?.message ?? "usage API unavailable";
      if (isTransient(err)) {
        pollMs = backoffFor(err, pollMs, baseMs, MAX_BACKOFF_MS);
        setNextRetryAt(Date.now() + pollMs);
      } else {
        pollMs = baseMs;
        setNextRetryAt(void 0);
      }
      setError(message);
    } finally {
      inflight.delete(cfg.id);
      setLoading(inflight.size > 0);
    }
  };
  let pollTimer;
  let tickTimer;
  onMount(() => {
    let cancelled = false;
    const loop = async () => {
      if (cancelled) return;
      await refresh();
      if (cancelled) return;
      pollTimer = setTimeout(loop, pollMs);
    };
    pollTimer = setTimeout(loop, baseMs);
    const scheduleTick = () => {
      const delay = nextRetryAt() !== void 0 ? 1e3 : 6e4 - Date.now() % 6e4;
      tickTimer = setTimeout(() => {
        if (cancelled) return;
        setNow(Date.now());
        scheduleTick();
      }, delay);
    };
    scheduleTick();
    onCleanup(() => {
      cancelled = true;
      clearTimeout(pollTimer);
      clearTimeout(tickTimer);
    });
  });
  createEffect(() => {
    const cfg = config();
    setWindows([]);
    setError("");
    setNextRetryAt(void 0);
    pollMs = baseMs;
    if (cfg) {
      setLastOkAt(void 0);
      void refresh();
    }
  });
  const ageSeconds = () => {
    const at = lastOkAt();
    if (!at) return void 0;
    return Math.max(0, Math.floor((now() - at) / 1e3));
  };
  const isStale = createMemo(() => {
    const s = ageSeconds();
    return s !== void 0 && s * 1e3 > baseMs * 2.5;
  });
  const ageText = createMemo(() => {
    const s = ageSeconds();
    if (s === void 0) return "";
    if (s < 60) return "now";
    if (s < 3600) return `${Math.floor(s / 60)}m`;
    return `${Math.floor(s / 3600)}h`;
  });
  const statusText = createMemo(() => rightAlign(loading() ? "\u22EF" : isStale() ? ageText() : "", STATUS_WIDTH));
  const retryText = createMemo(() => {
    const at = nextRetryAt();
    if (at === void 0) return "";
    return ` \xB7 retry in ${Math.max(0, Math.ceil((at - now()) / 1e3))}s`;
  });
  return _$createComponent(Show, {
    get when() {
      return config();
    },
    children: (cfg) => (() => {
      var _el$12 = _$createElement("box"), _el$13 = _$createElement("box"), _el$14 = _$createElement("box"), _el$15 = _$createElement("text"), _el$16 = _$createElement("text");
      _$insertNode(_el$12, _el$13);
      _$setProp(_el$12, "flexDirection", "column");
      _$setProp(_el$12, "width", "100%");
      _$setProp(_el$12, "marginTop", 1);
      _$insertNode(_el$13, _el$14);
      _$insertNode(_el$13, _el$16);
      _$setProp(_el$13, "flexDirection", "row");
      _$setProp(_el$13, "width", "100%");
      _$setProp(_el$13, "onMouseUp", () => props.toggle());
      _$insertNode(_el$14, _el$15);
      _$setProp(_el$14, "flexGrow", 1);
      _$insert(_el$15, () => `${props.panel.collapsed ? "\u25B8" : "\u25BE"} USAGE \xB7 ${cfg().title}`);
      _$insert(_el$16, statusText);
      _$insert(_el$12, _$createComponent(Show, {
        get when() {
          return !props.panel.collapsed;
        },
        get children() {
          return [_$createComponent(Show, {
            get when() {
              return error();
            },
            get children() {
              var _el$17 = _$createElement("text");
              _$insert(_el$17, () => `${error()}${retryText()}`);
              _$effect((_$p) => _$setProp(_el$17, "fg", palette().danger, _$p));
              return _el$17;
            }
          }), _$createComponent(Show, {
            get when() {
              return _$memo(() => windows().length > 0)() && windows().length < WINDOW_COUNT;
            },
            get children() {
              var _el$18 = _$createElement("text");
              _$insert(_el$18, () => `partial data \xB7 ${windows().length}/${WINDOW_COUNT} windows`);
              _$effect((_$p) => _$setProp(_el$18, "fg", palette().warn, _$p));
              return _el$18;
            }
          }), _$createComponent(Index, {
            get each() {
              return windows();
            },
            children: (w) => _$createComponent(WindowRow, {
              get window() {
                return w();
              },
              get palette() {
                return palette();
              },
              get now() {
                return now();
              }
            })
          }), _$createComponent(Show, {
            get when() {
              return allowanceText() !== "";
            },
            get children() {
              var _el$19 = _$createElement("box"), _el$20 = _$createElement("box"), _el$21 = _$createElement("text"), _el$22 = _$createElement("text");
              _$insertNode(_el$19, _el$20);
              _$insertNode(_el$19, _el$22);
              _$setProp(_el$19, "flexDirection", "row");
              _$setProp(_el$19, "width", "100%");
              _$setProp(_el$19, "marginTop", 1);
              _$insertNode(_el$20, _el$21);
              _$setProp(_el$20, "flexGrow", 1);
              _$insert(_el$21, () => modelID() ?? "");
              _$insert(_el$22, allowanceText);
              _$effect((_p$) => {
                var _v$8 = palette().text, _v$9 = palette().text;
                _v$8 !== _p$.e && (_p$.e = _$setProp(_el$21, "fg", _v$8, _p$.e));
                _v$9 !== _p$.t && (_p$.t = _$setProp(_el$22, "fg", _v$9, _p$.t));
                return _p$;
              }, {
                e: void 0,
                t: void 0
              });
              return _el$19;
            }
          })];
        }
      }), null);
      _$effect((_p$) => {
        var _v$0 = palette().text, _v$1 = isStale() && !loading() ? palette().warn : palette().muted;
        _v$0 !== _p$.e && (_p$.e = _$setProp(_el$15, "fg", _v$0, _p$.e));
        _v$1 !== _p$.t && (_p$.t = _$setProp(_el$16, "fg", _v$1, _p$.t));
        return _p$;
      }, {
        e: void 0,
        t: void 0
      });
      return _el$12;
    })()
  });
}
var tui_default = Plugin.define({
  id: "usage-limits",
  setup(context) {
    const [panel, updatePanel] = context.storage.store("usage-limits.panel", {
      initial: {
        collapsed: false
      }
    });
    const toggle = () => void updatePanel((draft) => {
      draft.collapsed = !draft.collapsed;
    });
    context.keymap.layer(() => ({
      mode: "global",
      commands: [{
        id: "usage-limits.toggle",
        title: "Toggle usage panel",
        group: "Usage Limits",
        palette: true,
        run: toggle
      }]
    }));
    return context.ui.slot({
      prepend: "sidebar.content",
      render: () => _$createComponent(UsagePanel, {
        context,
        panel,
        toggle
      })
    });
  }
});
export {
  tui_default as default
};
