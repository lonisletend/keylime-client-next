# 路由重构总结

## 重构目标
将原来通过 `pageInfo.mode` 控制页面展示的计划视图和日程视图，修改为使用 Vue Router 实现，新建两个视图组件分别通过 `/plan` 和 `/schedule` 进行路由，并通过 params 传递相关数据。

## 主要变更

### 1. 新增视图组件

#### PlanModeView.vue
- 路径: `/src/view/PlanModeView.vue`
- 负责展示计划视图，包含计划列表和计划详情
- 接收路由参数：`categoryId` 和 `planId`
- 支持通过路由参数控制分类和计划选择

#### ScheduleModeView.vue  
- 路径: `/src/view/ScheduleModeView.vue`
- 负责展示日程视图，包含任务列表和任务详情
- 接收路由参数：`taskId`
- 支持任务完成后刷新列表

### 2. 路由配置更新

```typescript
// 原来的路由配置
{
  path: '/panel',
  name: 'Panel',
  component: () => import('@/view/Panel.vue'),
}

// 重构后的路由配置
{
  path: '/panel',
  name: 'Panel',
  component: () => import('@/view/Panel.vue'),
  redirect: '/plan',
  children: [
    {
      path: '/plan/:categoryId?/:planId?',
      name: 'PlanMode',
      component: () => import('@/view/PlanModeView.vue'),
    },
    {
      path: '/schedule/:taskId?',
      name: 'ScheduleMode', 
      component: () => import('@/view/ScheduleModeView.vue'),
    }
  ]
}
```

### 3. Panel.vue 重构
- 移除了原来的条件渲染逻辑 (`v-if="pageInfo.mode === 'plan'"`)
- 移除了 MenuBar 的事件监听
- 简化为容器组件，使用 `<router-view />` 展示子路由内容
- 移除了不再需要的导入和状态管理

### 4. MenuBar.vue 重构
- 移除了事件发射 (`defineEmits`)
- 使用 Vue Router 的 `useRoute` 和 `useRouter`
- 通过计算属性确定当前激活状态：
  - `allActive`: 当前在计划模式且无分类参数
  - `selectedCategoryId`: 当前选中的分类ID
  - `scheduleActive`: 当前在日程模式
- 导航方法改为使用 `router.push()` 进行路由跳转

## 数据传递方式

### 计划模式
- URL 格式: `/plan/:categoryId?/:planId?`
- `categoryId`: 分类ID（可选）
- `planId`: 计划ID（可选）

### 日程模式  
- URL 格式: `/schedule/:taskId?`
- `taskId`: 任务ID（可选）

## 重构优势

1. **URL 可访问性**: 每个视图都有独立的 URL，支持直接访问和刷新
2. **状态持久化**: 路由参数保存在 URL 中，刷新页面后状态不丢失
3. **代码分离**: 计划视图和日程视图逻辑完全分离，便于维护
4. **扩展性**: 为后续功能迭代奠定了良好的路由基础
5. **用户体验**: 支持浏览器前进后退，URL 反映当前状态

## 兼容性说明

- 保持了原有的组件接口不变
- 保持了原有的事件处理逻辑
- 原有的功能完全保留，只是实现方式从状态控制改为路由控制

## 测试建议

1. 测试从菜单栏切换不同视图
2. 测试带参数的 URL 直接访问
3. 测试浏览器前进后退功能
4. 测试页面刷新后状态保持
5. 测试分类和任务选择的参数传递
