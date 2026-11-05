<!--
Release notes template for opencode-usage-limits.

Rules (see AGENTS.md → Documentation):
  - Chinese block first, then `---`, then the English block. Never interleave languages line by line.
  - Section headings use the matching language.
  - Several values (models, amounts) go in a nested bullet list; money is written `$A / $B`.
  - Keep `**Full Changelog**` at the very end.
Copy this file, fill in the placeholders, and use it when editing the GitHub Release that the
publish workflow creates.
-->

## 简体中文

### 变更

- **<主变更一句话>**：<细节，金额写 `$A / $B`>。
- **新增 N 个模型**：
  - `<model-id>` — $A / $B
  - `<model-id>` — 免费（显示 `∞`）
- **修正**：<旧行为> → <新行为>。
- **移除 N 个已下架模型**：`<model-id>`、`<model-id>`。未收录模型仍显示 `—`。

### 升级

```sh
opencode plugin update "<package>@latest"
```

<升级后应观察到的现象>。

---

## English

### Changed

- **<one-line summary>**: <details; money as `$A / $B`>.
- **Added N models**:
  - `<model-id>` — $A / $B
  - `<model-id>` — free (shown as `∞`)
- **Fixed**: <old behaviour> → <new behaviour>.
- **Removed N delisted models**: `<model-id>`, `<model-id>`. Unknown models keep rendering `—`.

### Upgrade

```sh
opencode plugin update "<package>@latest"
```

<what to expect after upgrading>.

---

**Full Changelog**: https://github.com/GamingNowEdward/opencode-usage-limits/compare/vPREVIOUS...vCURRENT
