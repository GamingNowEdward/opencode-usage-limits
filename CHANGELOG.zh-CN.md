# 变更日志

本文件记录 `usage-limits` 的版本变更。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

[English](./CHANGELOG.md) · [简体中文](./CHANGELOG.zh-CN.md)

## 0.4.0 - 2026-12-16

### 新增

- **支持 Command Code（`commandcode`）**。选中 Command Code 模型后，侧边栏会显示三个用量窗口：
  - **5 小时 / 周**来自 `GET /alpha/billing/credits`（`windowLimits.fiveHour` / `.weekly`，
    `used / cap`，重置时间取 `resetAt`，`exceeded` 标记显示为 `limited`）。
  - **月度**由剩余套餐 credits（`credits.monthlyCredits`）与 `GET /alpha/usage/summary` 的计费周期
    已用（`totalMonthlyCredits`）相加得到总额并计算百分比，重置时间来自
    `GET /alpha/billing/subscriptions`（`currentPeriodEnd`）。不硬编码套餐表，避免套餐调整导致分母过期。
  - **只显示百分比**（与 OpenCode Go 一致）：Command Code 的 credits 在多个套餐上是 usage-value 单位
    而非美元，因此不显示 `$` 金额。
  - 组织账号会带上 `GET /alpha/whoami` 返回的 `orgId`；身份与订阅元数据缓存 6 小时。月度数据不可用时
    降级为 5 小时 + 周两个窗口，并提示部分数据。
- 环境变量新增 `COMMAND_CODE_API_KEY` 别名（通用的 `COMMANDCODE_API_KEY` 仍可用）。
- `toMs` 将小于 `1e12` 的数字时间戳按秒处理并换算为毫秒。
- `preview.mjs` 默认遍历全部已配置来源，并捕获单个来源的报错不再中断；`node preview.mjs commandcode`
  可单独预览新来源。

### 说明

- Command Code 的用量接口是 CLI 内部的 `/alpha` 接口，并非公开的 Provider API，字段可能随时变化。
- Command Code 的 **Go** 套餐额度不支付 Provider API 请求（API 调用需额外 credits），面板对该套餐意义
  有限，主要面向 GOAT / Pro / Max / Team。

## 0.3.4 - 2026-12-01

### 移除

- **移除 OpenCode Go 的模型额度参考行**：官方每模型月度额度变动频繁（仅 2026-11 一个月内就调整过多档），
  硬编码的表永远滞后一版，而过期的金额比不显示更误导。OpenCode Go 现在只显示**百分比、进度条与重置倒计时**。
  ClinePass 保留 `已用 / 限额`，因为它的上限是从 `/users/me/plan` 实时读取的，不依赖硬编码。
- 一并删除相关代码：`GO_MODEL_ALLOWANCE`、`PlanTier`、`modelAllowance()`，以及 TUI 与离线预览中的对应渲染；
  `preview.mjs` 的 `model` 命令行参数随之移除。

### 文档

- 仓库文档默认语言改为**英文**：`README.md` 与 `CHANGELOG.md` 为英文，
  `README.zh-CN.md` 与 `CHANGELOG.zh-CN.md` 为简体中文。

## 0.3.3 - 2026-11-05

### 变更

- **Go 额度表同步官方 2026-11 版**（[官方表](https://opencode.ai/v2/docs/console/go/)）：
  **DeepSeek V4.1 Flash 月度额度 $80 → $100**（Go Plus $160 → $200），这是本次唯一的金额上调。
- **新增 6 个模型**：`gemini-4-argon`（$30/$120）、`kimi-k3.1-pro`（$15/$60）、
  `minimax-m3.1-flash`（$20/$80）、`hy4`（$60/$240）、`beam-free` 与 `iceman-contributor-free`（免费）。
- **`step-5-preview-free` 修正为 `step-5-preview`**：该模型已转为付费（$15/$60），原先按免费显示 `∞` 有误。
- **移除 6 个官方已下架模型**：`grok-4.6`、`space-bunny`、`minimax-m2.7`、`deepseek-v4-flash`、
  `deepseek-v4-flash-vision-exp`、`longcat-2.5-preview-free`。未收录模型继续显示 `—`。
- 额度表改为**按模型 ID 升序**排列，便于与官方表逐条对照；注释中的出处链接更新为
  `https://opencode.ai/v2/docs/console/go/`。
- Go Teams 档（每个模型比 Go 高 $5）不纳入参考行，参考行仍显示 `$Go/$Go Plus`。

## 0.3.2 - 2026-11-05

### 修复

- **npm 安装后插件完全无法加载**（[#2](https://github.com/GamingNowEdward/opencode-usage-limits/issues/2)）：
  0.3.1 直接发布 `.tsx` 源码，而 OpenCode 只对 **node_modules 之外**的插件文件运行自带的 Solid
  Babel 转换。npm 安装的插件目录里，源码由 Bun 自行转译，会按 `@jsxImportSource` 注入
  `@opentui/solid/jsx-dev-runtime` 导入；该注入发生在宿主重写 import 之后，于是回到 Bun 原生解析，
  而 `@opentui/solid` 是可选 peer、npm 不会安装，最终 `stage=load` 失败，侧边栏不出现、插件列表也没有条目。
  现在改为**发布编译产物**：`tui.tsx` 经 `babel-preset-solid { generate: "universal",
  moduleName: "@opentui/solid" }` 编译并打包为 `dist/tui.js`，`exports["./tui"]` 指向该文件。
  产物中只有显式的 `@opentui/solid` / `solid-js` / `@opencode/plugin/tui` 导入，宿主可以正常重写到自己的运行时。

### 变更

- 新增构建脚本 `scripts/build.mjs`（`npm run build`；`npm run dev` 为监听模式），发布前由 `prepack` 自动执行。
- 发布包不再包含 `tui.tsx` / `tui.ts` / `core.ts`，仅包含 `dist/tui.js` 与 `index.ts`。
  仓库内仍保留 `.tsx` 源码，供本地开发使用。

### 致谢

- 感谢 [@third774](https://github.com/third774) 报告该问题、定位到 JSX 运行时注入路径，并先行
  验证了「发布编译产物」这一方案；0.3.2 采用的是该方案。

## 0.3.1 - 2026-10-26

### 修复

- **OpenCode v2.1+ 凭据迁移导致面板失效**：v2 把登录凭据从 `auth.json` 迁移到 `opencode.db`
  的 `credential` 表，插件仍只读 `auth.json`，因此选中 OpenCode Go 时固定显示
  `API key not found`。现在优先通过 `context.client.credential.list()` 读取，`auth.json` 仅作兜底。
- **优先使用宿主用量接口**：宿主提供 `GET /api/experimental/usage/limits` 时，OpenCode Go 直接使用
  该接口（无需密钥）；旧版本自动回退到 Zen 用量接口。
- `preview.mjs` 同步支持从 `opencode.db` 读取凭据，便于在不启动 TUI 的情况下验证。

## 0.3.0 - 2026-10-13

### 变更

- **OpenCode Go 改为只显示百分比**。官方额度已改成**按模型区分**（$15–$80，另有 Go Plus 档），原有的统一 `$12/$30/$60` 不再成立。实测进一步表明百分比**不能**换算成美元：月度 84% 对应的 30 天实际花费为 $49.27，反推额度约 $59 而非 $80。因此移除了 Go 窗口的 `已用 / 限额` 行。
- **新增模型额度参考行**（放在面板底部）：显示当前模型与其额度，如 `deepseek-v4.1-flash  $80/$160`，用于判断该模型是贵还是便宜。内置官方 **31 个模型**的额度表；未收录的模型显示 `—`，免费模型显示 `∞`。该行**仅作参考，不参与任何计算**。
- `limits` 配置项收窄为 **ClinePass 专用回退**（套餐上限读取失败时使用）；OpenCode Go 不再接受美元额度配置。
- **ClinePass 行为不变**：额度仍从 `/users/me/plan` 实时读取，`已用 / 限额` 保持准确。

### 修复

- 额度缺失时 `formatUsd` 会抛 `Cannot read properties of undefined`；金额文本改为安全求值（不再依赖 `<Show>` 守卫拦住求值）。

## 0.2.1 - 2026-10-06

### 文档

- README 增加 npm 版本 / 下载量 / 许可 / OpenCode 版本徽章。
- README 新增「要求」小节（OpenCode v2.0.0+、已连接订阅、网络可达用量接口）。
- 本次为通过 GitHub Actions + OIDC 可信发布的首次自动发布验证。

## 0.2.0 - 2026-10-06

### 新增

- 补充 [MIT](./LICENSE) 许可文件。
- **ClinePass 显示金额**：新增读取 `GET /users/me/plan` 的 `inferenceCapThreshold`，与 OpenCode Go 一样显示 `已用 / 限额`。额度单位经实测标定：`cap` 与 `costUsd` 同单位，**1 单位 = 1e-8 USD**（即 $10 / $25 / $50），上限缓存 6 小时，读取失败不影响用量本身。
- **部分数据提示**：窗口数不足时显示 `partial data · N/3 windows`。
- **限流退避**：429 / 5xx / 网络失败时指数退避（最长 5 分钟），错误行显示 `retry in Ns`；鉴权与数据形状错误不重试。轮询由固定 `setInterval` 改为按结果调度的 `setTimeout`。
- **额度可配置**：新增 `limits` 选项可覆盖内置额度（如 `{ "opencode-go": { "monthly": 100 } }`）；ClinePass 读不到套餐上限时也会回退到该配置。
- **渲染更新最小化**：窗口列表由 `<For>` 改为 `<Index>`，用量刷新时不再销毁重建三行组件；tick 由每秒改为**对齐分钟边界**（仅在有重试倒计时时恢复每秒）；倒计时与年龄文本用 `createMemo` 包裹，文本未变则不写 DOM；标题行右侧改为**固定宽度单元格**，消除刷新瞬间的布局抖动。更新频率由每秒 4 处降为每分钟 1 次。
- **新鲜度只在过期时提示**：标题行右侧平时留空，只有数据超过 2.5 个轮询间隔（约 75 秒）时才显示年龄（`2m` / `5m`）并转为警告色；此前恒显的 `now` 已移除，不再制造噪音。

### 修复

- **切换模型时用量请求被丢弃**：并发守卫由全局布尔改为**按 provider** 记录在途状态。此前若上一个请求尚未返回，切换到另一 provider 的这次请求会被直接跳过，需等下一个轮询周期（最多 30 秒）才刷新；现在会立即发起，迟到的旧响应由 provider 校验丢弃，不会污染面板。
- **窗口状态被忽略**：OpenCode Go 的每个窗口带有 `status` 字段，此前只读百分比。现在状态非 `ok` 时该窗口强制显示为红色并标注状态词，不再把已停用的窗口显示成正常。
- **缺失窗口静默跳过**：此前三个窗口缺哪个就少哪一行且不告警，现在会显式提示数据不完整。
- **多凭据兼容**：`extractKey` 此前只处理单个凭据对象，若 `auth.json` 以数组存放多个账号/连接，会完全读不到密钥；现在会取第一个可用的密钥。

## 0.1.0 - 2026-10-06

首个版本。

### 新增

- 侧边栏用量区块，支持 **OpenCode Go**（`opencode-go`）与 **ClinePass**（`cline-pass`）。
- 三个滚动窗口：**5 小时 / 周 / 月**，展示百分比、进度条与重置倒计时。
- OpenCode Go 额外显示 `已用 / 限额` 金额（$12 / $30 / $60）。
- 绿黄红用量提醒：< 50% 绿、50–79% 黄、≥ 80% 红。
- 整体折叠：点击标题行收起为一行，并通过命令面板 **Toggle usage panel** 切换；状态持久化。
- 密钥从 OpenCode 的 `auth.json` 实时读取，插件不存储任何凭据。
- `refreshMs` 配置项（默认 30000 毫秒）。
- 选中其他 provider 时完全不渲染，不占空间。
- 离线预览脚本 [`preview.mjs`](./preview.mjs)。

### 变更

- 侧边栏插入位置改用 `prepend`，区块排在缓存统计、Context、MCP 之间。
- 正常态配色由主题主色改为主题 `success`（绿色），与黄 / 红构成统一语义色。
- 进度条未填充轨道由 `background.raised.base` 改为 `border.base`，避免与面板同色而隐形。
- 重置倒计时标签统一为 `↻ `（感叹号后保留一个空格）。
- 阈值由 70 / 90 调整为 **50 / 80**。

### 说明

- 用量接口为 provider 的**非公开**接口，字段可能随时变化；接口异常时区块会显示错误行并保留上次数据。
- ClinePass 接口仅返回百分比，因此不显示金额。