<template>
  <div class="h-full w-full flex flex-col px-6 bg-white">
    <!-- 1. 任务标题部分 -->
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-semibold text-gray-900">{{ scheduleItem.taskTitle }}</h1>
      <div class="flex items-center space-x-3">
        <!-- 番茄钟区域 -->
        <div class="flex items-center">
          <!-- 番茄钟触发按钮 -->
          <Button
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0"
            @click="togglePomodoroTimer"
          >
            <Clock class="w-4 h-4 text-gray-600" />
          </Button>
          
          <!-- 番茄钟组件 -->
          <Transition
            enter-active-class="transition-all duration-300 ease-out"
            enter-from-class="opacity-0 transform scale-95 -translate-x-2"
            enter-to-class="opacity-100 transform scale-100 translate-x-0"
            leave-active-class="transition-all duration-200 ease-in"
            leave-from-class="opacity-100 transform scale-100 translate-x-0"
            leave-to-class="opacity-0 transform scale-95 -translate-x-2"
          >
            <div v-show="showPomodoroTimer" class="ml-2">
              <PomodoroTimer :default-minutes="25" />
            </div>
          </Transition>
        </div>
        
        <Button variant="outline" @click="markAsCompleted" class="flex items-center space-x-2">
          <Check class="w-4 h-4" />
          <span>完成</span>
        </Button>
      </div>
    </div>

    <!-- 2. 任务信息部分 -->
    <div class="mb-6 px-6">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div class="flex flex-col space-y-2">
          <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">状态</div>
          <div class="flex items-center">
            <span 
              class="px-2 py-1 text-sm font-semibold rounded-full"
              :class="scheduleItem.status === 1 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'"
            >
              {{ scheduleItem.statusName }}
            </span>
          </div>
        </div>
        <div class="flex flex-col space-y-2">
          <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">创建时间</div>
          <div class="text-lg font-semibold text-gray-800">{{ formatDateTime(scheduleItem.ct) }}</div>
        </div>
        <div class="flex flex-col space-y-2">
          <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">完成时间</div>
          <div class="text-lg font-semibold text-gray-800">
            <span v-if="scheduleItem.status === 1">{{ formatDateTime(scheduleItem.finishedTime) }}</span>
            <span v-else class="text-gray-400">--</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. 内容输入区域 -->
    <div class="flex-1 flex flex-col min-h-0">
      <label class="text-sm font-medium text-gray-700 mb-2">任务内容</label>
      <Editor 
        v-model="scheduleItem.content"
        placeholder="请输入任务详细内容..."
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Check, Clock } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import Editor from '@/components/custom/Editor.vue'
import PomodoroTimer from '@/components/custom/PomodoroTimer.vue'

// 番茄钟显示状态
const showPomodoroTimer = ref(false)

// 切换番茄钟显示状态
const togglePomodoroTimer = () => {
  showPomodoroTimer.value = !showPomodoroTimer.value
}

// Mock 数据
const scheduleItem = ref({
  "id": 1,
  "planId": 1,
  "planTitle": "WMS 开发",
  "taskId": 7,
  "taskTitle": "单元测试",
  "categoryId": 1,
  "categoryName": "WorkFlow",
  "time": 1751248800000,
  "status": 0,
  "statusName": "未完成",
  "content": "# 单元测试计划\n\n## 测试范围\n- 用户模块\n- 权限模块\n- 数据验证\n\n## 测试用例\n\n1. **用户注册测试**\n   - 正常注册流程\n   - 异常数据处理\n\n2. **登录功能测试**\n   - 账号密码验证\n   - 会话管理\n\n> 注意：确保所有边界情况都被覆盖\n\n```javascript\n// 示例测试代码\ntest('用户登录', () => {\n  expect(login('admin', 'password')).toBe(true);\n});\n```\n\n- [x] 准备测试环境\n- [ ] 编写测试用例\n- [ ] 执行测试\n- [ ] 生成测试报告",
  "ct": 1751703353395,
  "finishedTime": 1751703353395
})

// 格式化日期时间
const formatDateTime = (timestamp: number): string => {
  return new Date(timestamp).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 标记为完成
const markAsCompleted = () => {
  if (scheduleItem.value.status === 0) {
    scheduleItem.value.status = 1
    scheduleItem.value.statusName = "已完成"
    scheduleItem.value.finishedTime = Date.now()
    console.log('任务已标记为完成')
  }
}
</script>

<style scoped>
/* 自定义样式可以在这里添加 */
</style>
