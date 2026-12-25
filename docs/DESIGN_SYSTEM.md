# Keylime 前端统一设计规范

适用于 PC、iPad（横/竖屏）与 Mobile 端（含 iOS Standalone PWA）。

## 1. 色彩与语义 Token（`src/style.css`）

全站以冷中性 **Slate** 为骨架，以 **Keylime 青柠绿** 为唯一品牌锚点，禁止混用 `gray-*` 与硬编码十六进制色。

| Token | 浅色模式 | 深色模式 | 用途 |
| :--- | :--- | :--- | :--- |
| `--background` | `#ffffff` | `#0f172a` | 面板、顶栏、底栏、移动端画布（**保持完全不透明**） |
| `--surface-canvas` | `#f8fafc` | `#020617` | 桌面工作台背景、登录/加载页、我的页背景 |
| `--card` | `#ffffff` | `#131f33` | 列表卡片、分组卡片 |
| `--surface-subtle` | `#f1f5f9` | `#1e293b` | 指标块、Tabs 轨道、搜索输入底、桌面选中态 |
| `--border` / `--border-subtle` | `#e2e8f0` / `#f1f5f9` | `#263449` / `#1e293b` | 外框描边 / 分割线与顶栏底边 |
| `--primary` | `#059669` | `#059669` | 主按钮（登录、新增、确认、筛选胶囊选中） |
| `--brand` / `--brand-soft` | `#059669` / `#ecfdf5` | `#34d399` / `rgba(16,185,129,0.14)` | 导航激活、番茄钟、完成态文字与图标 |
| `--destructive` | `#e11d48` | `#e11d48` | 删除、危险操作、错误提示 |

### 状态语义（统一定义于 `src/constants/ui.ts`）
- **未完成 / 未开始**：`amber`
- **日程中 / 进行中**：`blue`（`PlanItem`、`TaskRow`、`ScheduleView`、`ScheduleItem` 全局统一）
- **已完成**：`emerald`
- **已归档**：`slate`
- **优先级**：`P0` `rose`、`P1` `amber`、`P2` `slate`
- **分类色点**：6 色循环（`emerald / blue / violet / amber / rose / cyan`），按 `categoryId` 稳定映射
- **左划操作**：未完成任务左划为绿色「完成」，已完成任务左划为琥珀色「还原」（与完成强区分）

## 2. 跨端布局骨架
- **桌面 / Pad 横屏（`>= 1024px`）**：`bg-canvas` 外框 + `rounded-2xl` 白色面板，**所有主面板顶栏统一 `h-14`（56px）**，保证三栏水平基线对齐。
- **Pad 竖屏 / Mobile（`< 1024px`）**：文档级自然滚动 + **不透明固定顶栏（`48px + safe-area`，无 `backdrop-blur`）** + 统一 `max-w-3xl` 内容宽度（消除切换 Tab 时宽度跳动）。

## 3. 主题切换机制（`src/composables/useTheme.ts`）
- 默认 `'system'`，自动监听 `prefers-color-scheme: dark` 实时切换。
- 支持 `'system' | 'light' | 'dark'` 三态手动覆盖，持久化至 `localStorage['keylime:theme']`。
- [index.html](file:///home/yangxj/workspace/multi-work/keylime/keylime-client-next/index.html) 内联脚本在首帧渲染前完成 `html.dark`、`colorScheme` 与 `<meta name="theme-color">` 初始化，避免首屏闪烁（FOUC）。
- `vue-sonner` Toaster 与 `Vditor` 编辑器（`theme` / `content-theme` / `hljs`）均随主题实时同步。

## 4. 公共组件规范
- `StatusBadge.vue`：全站统一圆角状态/优先级徽章。
- `StateView.vue`：统一 `loading`（`Loader2`）、`empty`、`error` 三态展示。
- `ConfirmModal.vue`：基于 `AdaptiveModal` 的自适应确认弹窗，全站禁止使用原生 `window.confirm()`。
- `ProgressBar.vue`：TS 版双层进度条，支持暗黑模式。
- `Editor.vue`：单层边框，统一使用 CSS 变量与动态 Vditor 主题。
- 所有日历组件统一绑定 `CHINESE_CALENDAR_LOCALE`（`zh-CN`，周一开始）。
- 所有数字、日期、百分比与倒计时统一使用 `tabular-nums`。
