# Keylime 移动端 / Pad / PWA 适配设计文档

## 一、改造背景与目标

当前 `keylime-client-next` 前端采用桌面三栏式工作台设计（固定左侧 `280px` 菜单栏 + 水平 `ResizablePanelGroup` 双栏），在手机、iPad 等设备上访问存在以下问题：
- 三栏横向锁死，窄屏严重挤压；
- 默认自动选中首项，与移动端「列表 → 详情」钻取交互冲突；
- 旧路由 `/plan/:categoryId?/:planId?` 存在相邻可选动态参数歧义；
- `Tabs` 固定 `w-[400px]`、嵌套 `Popover`、Vditor 全量工具栏、`h-screen` (`100vh`)、小热区按钮在触屏端体验较差；
- 番茄钟依赖 `setInterval` 递减与小尺寸按钮，移动端切后台/锁屏容易计时失准且无法触控。

### 本次确认的核心目标
1. **全功能对等**：Mobile 端完整支持计划管理、任务增删改查/排期、日程视图、Markdown 详情编辑、番茄钟、分类筛选与账户管理。
2. **Pad 横屏双栏 + 竖屏降级 Mobile**：以 **`1024px`（Tailwind `lg`）** 为唯一主模式分界线；iPad 横屏与桌面端使用双栏生产力工作台（支持左侧边栏折叠），iPad 竖屏与手机统一走单屏钻取模式（内容区 `max-w-3xl mx-auto` 保持舒展）。
3. **PWA Standalone 访问**：完善 `100dvh`、`viewport-fit=cover`、安全区适配、防 iOS 输入框自动放大、Vditor 资源本地化及 Service Worker 缓存，为后续原生打包（Capacitor / Tauri Mobile）预留基础。
4. **后端零改动**：完全复用 `keylime-server` 现有 REST API 与无状态 JWT 鉴权。

---

## 二、核心架构设计

### 1. 单一断点双模式模型（`1024px`）

| 设备形态 | 视口宽度 | 导航形态 | 主内容布局 | 浮层容器 |
| :--- | :--- | :--- | :--- | :--- |
| **Desktop / Pad 横屏** | `>= 1024px` (`isDesktop`) | 左侧可折叠导航栏（`>= 1280px` 默认展开 `240px~260px`；`1024px~1279px` 默认收起为 `64px` 图标栏） | `ResizablePanelGroup` 水平双栏（列表 + 详情同屏，无选中 ID 时自动选中首项） | `Dialog` / `Popover` |
| **Mobile / Pad 竖屏** | `< 1024px` (`isMobile`) | **底部 3-Tab 导航栏**：`计划` / `日程` / `我的`（进入详情页自动隐藏） | **单屏栈式钻取**（无选中 ID 时全屏列表并禁用自动选首项；点击项 `router.push` 进入全屏详情页，顶部提供 `< 返回`） | **底部手势抽屉**（`AdaptiveModal`） |

### 2. 无歧义统一路由规范

调整 `src/router/index.ts`，将「筛选条件」与「当前选中项 ID」解耦，使 **URL 是否存在 `:planId` / `:taskId`** 成为判断移动端「列表页 vs 详情页」的唯一状态源：

| 路由名称 | 新路径 | Query 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| `PlanMode` | `/plan/:planId(\\d+)?` | `?categoryId=3` | 计划列表（无 `planId`）与计划详情（有 `planId`） |
| `ScheduleMode` | `/schedule/:taskId(\\d+)?` | `?date=1734912000` | 日程列表（无 `taskId`）与任务详情（有 `taskId`）；`date` 为当天 00:00 秒级时间戳 |
| `ProfileMode` | `/me` | - | 移动端「我的」Tab，以及桌面端菜单栏「设置」入口 |
| 兼容重定向 | `/plan/:categoryId(\\d+)/:planId(\\d+)` | - | 自动重定向至 `/plan/:planId?categoryId=:categoryId` |
| 兼容重定向 | `/schedule/:scheduleTime(\\d{9,})/:taskId(\\d+)?` | - | 自动重定向至 `/schedule/:taskId?date=:scheduleTime` |

**横竖屏切换零丢状态**：iPad 横屏浏览某个计划或任务时旋转为竖屏，因 ID 已保存在 URL 中，会自动停留在当前详情页。

### 3. 共享逻辑层与自适应组件

新增模块：
- `src/composables/useLayoutMode.ts`：基于 `@vueuse/core` `useMediaQuery('(min-width: 1024px)')` 统一输出 `isDesktop`、`isMobile`、`isCompactDesktop`、`sidebarCollapsed` 与 `toggleSidebar()`。
- `src/composables/useCategories.ts`：模块级共享分类列表状态，避免 `MenuBar`、`PlanView`、`ProfileView` 重复请求接口；登出时清空缓存。
- `src/composables/usePomodoro.ts`：模块级单例番茄钟状态，使用 **目标结束时间戳 (`endAt - Date.now()`) + `visibilitychange` 校时**，支持绑定关联任务 ID/标题，在倒计时结束时同时触发 Web `Notification` 与 `toast.success`。
- `src/components/custom/AdaptiveModal.vue`：自适应弹窗原语。桌面端渲染居中 `Dialog`；移动端渲染底部滑出抽屉（基于 `reka-ui` `DialogRoot`），支持顶部拖拽条下滑关闭（`> 80px`）、内部滚动与 `env(safe-area-inset-bottom)` 安全区留白。
- `src/components/custom/TaskRow.vue`：统一的任务行组件，消除 `PlanItem.vue` 原有三份重复模板。
- `src/view/ProfileView.vue`：个人中心与工作台快捷入口页（用户信息、运行中的番茄钟卡片、分类快捷导航、PWA 提示、退出登录）。

---

## 三、各模块详细改造方案

### 1. 基础设施与 PWA
- **API 地址解耦与代理**：
  - `src/api/index.ts` 将硬编码 `http://localhost:8088/api/v1` 改为 `import.meta.env.VITE_API_BASE_URL || '/api/v1'`。
  - `vite.config.ts` 增加 `server` / `preview` 的 `host: true` 与 `/api -> http://localhost:8088` 反向代理，支持手机/iPad 同局域网直接联调。
  - 新增 `.env.example` 说明环境变量配置。
  - `checkError` 同时处理 `401` 与 `403`，清理本地失效登录态并携带 `redirect` 参数跳回 `/auth`。
  - 补齐 `deleteTask(taskId)` API（调用后端既有 `POST /api/v1/task/delete`）。
- **Vditor 资源本地化**：
  - 在 `vite.config.ts` 中新增 `vditorAssetsPlugin()`：开发/预览时将 `/vditor/dist/*` 直接映射到 `node_modules/vditor/dist/*`；构建时自动复制至 `dist/vditor/dist/*`。
  - `Editor.vue` 指定 `cdn: '/vditor'`，消除对外部 `unpkg.com` 的强依赖，提升弱网/离线体验。
- **Service Worker（`vite-plugin-pwa`）**：
  - 复用现有 `public/site.webmanifest`，配置 `registerType: 'autoUpdate'` 预缓存应用外壳，并对 `/vditor/dist/**` 使用 `CacheFirst` 运行时缓存（排除 `/api/**`）。
  - 若当前构建环境无法安装 `vite-plugin-pwa`，则降级为标准 `public/sw.js` 并在 `src/main.ts` 注册。
- **视口与安全区**：
  - `index.html` 补充 `viewport-fit=cover`、`theme-color` 及 iOS Standalone meta 标签；全局使用 `100dvh` 替代 `100vh`。
  - `src/style.css` 新增 `.no-scrollbar`、`pt-safe`、`pb-safe` 等工具类，移动端禁用点击高亮闪烁。
  - `src/App.vue` 根容器改用 `h-dvh w-full overflow-hidden`，`Toaster` 位置随端切换（移动端 `top-center`，桌面端 `top-right`）。

### 2. 登录与全局外壳
- **`Auth.vue`**：优化移动端边距与触控高度，输入框字号在移动端保持 `>= 16px`（防止 iOS Safari/PWA 聚焦时自动缩放页面）；登录成功后按 `route.query.redirect` 安全回跳原路径。
- **`MenuBar.vue`**：接入 `useCategories()` 与新路由；新增折叠/展开开关（`PanelLeftClose` / `PanelLeftOpen`）；折叠态渲染 `64px` 图标栏；头像加载失败或为空时回退首字母圆形徽章。
- **`Panel.vue`**：
  - 桌面端：`h-dvh flex` + 可折叠 `MenuBar` + `<router-view />`。
  - 移动端：`h-dvh flex flex-col pt-safe` + 运行中番茄钟全局迷你条（仅在未查看对应任务详情时显示，支持一键暂停/继续或点击直达任务详情）+ `<router-view />` + 底部 3-Tab 导航栏（详情页自动隐藏）。

### 3. 计划模块
- **`PlanModeView.vue`**：统一解析 `params.planId` 与 `query.categoryId`；桌面端双栏并自动选首项（`router.replace`），移动端单屏钻取（`router.push`）；监听 `isDesktop` 从移动端列表切回桌面双栏时自动补选首项。
- **`PlanView.vue`**：
  - 新增 `autoSelectFirst` prop（默认 `true`），移动端传 `false`。
  - 移动端顶部渲染简洁标题栏 + `+` 新增按钮 + 横向可滑动分类胶囊条（`全部` + 各分类）+ 带搜索按钮的搜索框。
  - 移除 `Tabs` 写死的 `w-[400px]`，改为 `w-full grid grid-cols-5`（`进行中 / 未开始 / 已完成 / 已归档 / 全部`）。
  - 计划新增/编辑弹窗与归档确认弹窗均替换为 `<AdaptiveModal>`；移动端日期选择在表单内展开内联日历，避免双层浮层叠加遮挡。
- **`TaskRow.vue` + `PlanItem.vue`**：
  - 计划详情页支持 `showBack` 顶部返回栏、移动端紧凑 2 列指标网格、双进度条显示。
  - 新建任务输入框右侧增加显式「添加」按钮，适配触屏软键盘。
  - `<TaskRow>` 左侧提供 `40×40px` 一键勾选完成/取消完成按钮；右侧操作菜单修复原有「已完成/未完成」误绑 `editTask` 的 Bug，并接入 `deleteTask`。
  - 编辑任务标题与安排日程改为两个独立的 `<AdaptiveModal>`，彻底替换原有的双层嵌套 `Popover`；排期弹窗内含快捷日期按钮（今天/明天/下周/下月）、内联日历与时间段选择。
  - 「查看日程」跳转时计算目标任务 `scheduleTime` 当日 00:00 秒级时间戳写入 `?date=`，确保准确打开对应日期。
  - 任务状态变更后刷新计划进度并发出 `planUpdated` 事件，桌面端左栏计划卡片进度实时同步。

### 4. 日程、Markdown 编辑器与番茄钟模块
- **`ScheduleModeView.vue`**：统一解析 `params.taskId` 与 `query.date`；桌面端双栏，移动端单屏钻取；日期切换通过 `router.replace` 同步至 URL Query。
- **`ScheduleView.vue`**：新增 `autoSelectFirst` 与 `date-change`；放大前后切日与日期按钮热区至 `h-10` 并增加「今天」快捷按钮；移动端日期选择器走 `<AdaptiveModal>`；分类过滤胶囊改为横向滚动（`overflow-x-auto flex-nowrap no-scrollbar`）。
- **`PomodoroTimer.vue`**：对接 `usePomodoro()` 单例并透传当前 `taskId`/`taskTitle`；控制按钮放大至 `h-8 w-8` / `h-9 w-9`；设置弹窗提供 `15 / 25 / 45 分钟` 快捷预设与自定义分钟输入。
- **`Editor.vue`**：设置 `cdn: '/vditor'`；移动端启用精简高频工具栏（标题/粗体/斜体/删除线/待办/列表/引用/代码/撤销/重做/全屏），工具栏允许横向滚动不裁切。
- **`ScheduleItem.vue`**：支持 `showBack` 顶部返回栏（集成番茄钟触发、保存状态与完成按钮），最大化编辑器可视高度；修复防抖自动保存定时器未正确重置以及卸载/切换任务时丢失未保存内容的 Bug（新增 `flushPendingSave()` 在切换任务和 `onBeforeUnmount` 时触发）。

---

## 四、分阶段实施路线与验收清单

### 实施阶段
1. **阶段 1**：完成本文档、依赖安装、Vite 代理与 Vditor 本地化、API 环境变量与 401/403 拦截、PWA 与 `100dvh`/安全区样式基础。
2. **阶段 2**：实现 `useLayoutMode`、`useCategories`、`usePomodoro`、`AdaptiveModal`。
3. **阶段 3**：改造路由、`Auth`、`MenuBar`、`Panel` 及新增 `ProfileView`，打通双模式骨架与兼容重定向。
4. **阶段 4**：改造计划模块（`PlanModeView`、`PlanView`、`PlanItem`、`TaskRow`）。
5. **阶段 5**：改造日程、编辑器与番茄钟模块（`ScheduleModeView`、`ScheduleView`、`ScheduleItem`、`Editor`、`PomodoroTimer`）。
6. **阶段 6**：构建校验与多视口联调验证。

### 验收标准
- [ ] **后端零改动**：`keylime-server` `git status` 干净无变更。
- [ ] **类型检查与构建通过**：`npm run build` 退出码为 `0`，产物包含 `dist/vditor/dist/js/lute/lute.min.js` 及 PWA 清单/SW 文件。
- [ ] **Vditor 资源本地加载**：dev/preview 下请求 `/vditor/dist/js/lute/lute.min.js` 返回 HTTP `200`，无外网 CDN 报错。
- [ ] **多视口布局正确**：
  - Desktop（`1440×900`）：左栏展开 + 双栏 `ResizablePanelGroup`。
  - iPad 横屏（`1180×820`）：左栏默认收起为 `64px` 图标栏 + 双栏工作台。
  - iPad 竖屏（`820×1180`）与 Mobile（`390×844`）：单屏列表/详情钻取 + 底部 3-Tab 栏，无横向溢出（`scrollWidth <= innerWidth`）。
- [ ] **旧路由兼容**：`/plan/1/2` 跳转 `/plan/2?categoryId=1`，`/schedule/1734912000/5` 跳转 `/schedule/5?date=1734912000`。
- [ ] **全功能与缺陷修复**：任务一键完成/取消、任务删除、移动端显式添加任务、Drawer 排期、编辑自动保存防丢失、番茄钟切页与后台不断线均正常工作。
