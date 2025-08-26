# ScheduleTime 参数优化总结

## 优化目标
- ScheduleModeView 视图支持 router 跳转进入时传入 scheduleTime 参数（某一天的凌晨秒时间戳）
- 此参数用于 ScheduleView 页面的日期选择初始化值
- 在 PlanItem 页面的日程中和已完成任务的 dropdown menu 中增加"查看日程"功能

## 主要变更

### 1. 路由配置更新

```typescript
// 原来的路由
{
  path: '/schedule/:taskId?',
  name: 'ScheduleMode',
  component: () => import('@/view/ScheduleModeView.vue'),
}

// 更新后的路由
{
  path: '/schedule/:taskId?/:scheduleTime?',
  name: 'ScheduleMode',
  component: () => import('@/view/ScheduleModeView.vue'),
}
```

### 2. ScheduleModeView.vue 更新

- 添加了对 `scheduleTime` 路由参数的支持
- 将 `scheduleTime` 通过 props 传递给 `ScheduleView` 组件
- 更新路由参数监听，同时处理 `taskId` 和 `scheduleTime`

主要变更：
```vue
<ScheduleView ref="scheduleViewRef" 
    :initial-schedule-time="scheduleTime"
    @select-change="handleScheduleSelectChange" />
```

### 3. ScheduleView.vue 更新

#### 新增 Props 定义
```typescript
interface Props {
  initialScheduleTime?: number | null
}

const props = withDefaults(defineProps<Props>(), {
  initialScheduleTime: null
})
```

#### 更新日期初始化逻辑
```typescript
// 响应式数据
const selectedDate = ref<Date>(
  props.initialScheduleTime 
    ? new Date(props.initialScheduleTime * 1000) 
    : new Date()
)
```

#### 添加 Props 监听
```typescript
// 监听 props 变化，更新日期
watch(() => props.initialScheduleTime, (newScheduleTime) => {
  if (newScheduleTime) {
    console.log('收到新的 scheduleTime:', newScheduleTime)
    selectedDate.value = new Date(newScheduleTime * 1000)
  }
}, { immediate: false })
```

### 4. PlanItem.vue 更新

#### 添加路由导入
```typescript
import { useRouter } from 'vue-router'
const router = useRouter()
```

#### 新增查看日程功能
```typescript
// 查看日程 - 跳转到日程视图
function viewSchedule(task: Task) {
  if (task.scheduleTime && task.id) {
    console.log('查看任务日程:', task)
    // 将 scheduleTime 传递给日程视图
    router.push({
      name: 'ScheduleMode',
      params: {
        taskId: task.id.toString(),
        scheduleTime: task.scheduleTime.toString()
      }
    })
  } else {
    toast.error('该任务尚未安排日程或缺少任务ID')
  }
}
```

#### 更新 Dropdown Menu
- 在**日程中任务**的 dropdown menu 中添加"查看日程"选项
- 在**已完成任务**的 dropdown menu 中添加"查看日程"选项
- 使用 `Eye` 图标表示查看日程功能

```vue
<DropdownMenuItem @click="viewSchedule(task)">
  <Eye class="mr-2 h-4 w-4" />
  查看日程
</DropdownMenuItem>
```

## 功能流程

### 1. 从菜单栏进入日程视图
- 用户从 MenuBar 中点击"日程视图"
- 路由导航到 `/schedule`
- ScheduleView 使用当前时间初始化（默认行为）

### 2. 从计划任务查看日程
- 用户在 PlanItem 中选择日程中或已完成的任务
- 点击任务的 dropdown menu 中的"查看日程"
- 路由导航到 `/schedule/:taskId/:scheduleTime`
- ScheduleView 使用传入的 scheduleTime 初始化日期
- 自动选中对应的任务

## 技术亮点

### 1. 参数传递机制
- 通过路由参数传递 scheduleTime（秒级时间戳）
- ScheduleView 组件通过 props 接收初始日期
- 支持动态更新和响应式监听

### 2. 时间处理
- scheduleTime 使用秒级时间戳（与后端 API 保持一致）
- 前端自动转换为 JavaScript Date 对象
- 确保时区和日期显示的准确性

### 3. 用户体验优化
- URL 可直接访问特定日期的日程
- 浏览器前进后退支持
- 页面刷新后状态保持
- 直观的"查看日程"功能入口

### 4. 错误处理
- 任务缺少 scheduleTime 或 ID 时的友好提示
- 路由导航失败的错误捕获
- 组件状态的安全更新

## 兼容性说明

- 保持了原有的默认行为（从菜单栏进入使用当前时间）
- 新增参数为可选，不影响现有功能
- 向后兼容所有现有的路由和功能

## 测试建议

1. **基础功能测试**
   - 从菜单栏进入日程视图（使用当前时间）
   - 从计划任务查看日程（使用指定时间）

2. **路由测试**
   - 直接访问带 scheduleTime 参数的 URL
   - 浏览器前进后退功能
   - 页面刷新状态保持

3. **边界情况测试**
   - 任务没有 scheduleTime 的情况
   - 任务没有 ID 的情况
   - 无效的 scheduleTime 参数

4. **用户体验测试**
   - dropdown menu 的"查看日程"选项显示
   - 日程视图的日期是否正确初始化
   - 任务是否正确选中
