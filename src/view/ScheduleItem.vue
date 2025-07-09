<template>
  <div class="h-full w-full flex flex-col px-6 bg-white">
    <!-- 加载状态 -->
    <div v-if="loading" class="flex items-center justify-center py-8">
      <div class="flex items-center space-x-2">
        <div class="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
        <span class="text-gray-600">加载任务详情中...</span>
      </div>
    </div>
    
    <!-- 错误状态 -->
    <div v-else-if="error" class="flex items-center justify-center py-8">
      <div class="text-center">
        <div class="text-red-500 mb-2">{{ error }}</div>
        <div v-if="props.taskId" class="text-gray-500 text-sm">任务ID: {{ props.taskId }}</div>
      </div>
    </div>
    
    <!-- 正常内容 -->
    <div v-else class="h-full flex flex-col">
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
            <span v-if="scheduleItem.status === 1 && scheduleItem.complTime">{{ formatDateTime(scheduleItem.complTime) }}</span>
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
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { Check, Clock } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import Editor from '@/components/custom/Editor.vue'
import PomodoroTimer from '@/components/custom/PomodoroTimer.vue'
import { getTaskById } from '@/api'

// 接收属性
const props = defineProps<{
  taskId?: number | null
}>()

// 番茄钟显示状态
const showPomodoroTimer = ref(false)

// 加载状态和错误处理
const loading = ref(false)
const error = ref<string | null>(null)

// 组件卸载标志
const isUnmounted = ref(false)

// 切换番茄钟显示状态
const togglePomodoroTimer = () => {
  showPomodoroTimer.value = !showPomodoroTimer.value
}

// 默认的空任务数据
const defaultTaskData = {
  id: null as number | null,
  planId: null as number | null,
  planTitle: "",
  taskId: null as number | null,
  taskTitle: "请选择一个任务",
  categoryId: null as number | null,
  categoryName: "",
  time: Date.now(),
  status: 0,
  statusName: "未选择",
  content: "请从左侧任务列表中选择一个任务来查看详情...",
  ct: Date.now(),
  complTime: null as number | null
}

// 任务数据
const scheduleItem = ref({
  ...defaultTaskData
})

// 监听 taskId 变化
watch(() => props.taskId, async (newTaskId) => {
  console.log('ScheduleItem 接收到 taskId:', newTaskId)
  
  if (newTaskId) {
    try {
      loading.value = true
      error.value = null
      
      console.log('开始获取任务详情, taskId:', newTaskId)
      const response = await getTaskById(newTaskId)
      
      // 检查组件是否已卸载
      if (isUnmounted.value) {
        console.log('组件已卸载，停止更新状态')
        return
      }
      
      if (response && response.code === 0 && response.data) {
        // 成功获取任务数据
        const taskData = response.data
        scheduleItem.value = {
          id: taskData.id || newTaskId,
          planId: taskData.planId || null,
          planTitle: taskData.planTitle || "",
          taskId: newTaskId,
          taskTitle: taskData.title || `任务 ${newTaskId}`,
          categoryId: taskData.categoryId || null,
          categoryName: taskData.categoryName || "",
          time: taskData.scheduleTime ? taskData.scheduleTime * 1000 : Date.now(),
          status: typeof taskData.status === 'number' ? taskData.status : parseInt(String(taskData.status || 0)),
          statusName: getStatusName(taskData.status),
          content: taskData.content || "",
          ct: taskData.ct || Date.now(),
          complTime: taskData.complTime || null
        }
        
        // 成功时清除错误状态
        error.value = null
        console.log('任务详情获取成功:', taskData)
      } else {
        // API 返回错误
        error.value = response?.message || '获取任务详情失败'
        console.error('获取任务详情失败:', response?.message)
      }
    } catch (err) {
      // 检查组件是否已卸载
      if (isUnmounted.value) {
        console.log('组件已卸载，停止更新错误状态')
        return
      }
      
      error.value = '获取任务详情出错'
      console.error('获取任务详情出错:', err)
    } finally {
      // 检查组件是否已卸载
      if (!isUnmounted.value) {
        loading.value = false
      }
    }
  } else {
    // 没有选中任务时显示默认数据
    if (!isUnmounted.value) {
      scheduleItem.value = { ...defaultTaskData }
      error.value = null
      console.log('重置为默认任务数据')
    }
  }
}, { immediate: true })

// 组件卸载时设置标志
onUnmounted(() => {
  isUnmounted.value = true
  console.log('ScheduleItem 组件已卸载')
})

// 获取状态名称
const getStatusName = (status: string | number | undefined): string => {
  switch (status) {
    case 0:
    case '0':
      return '未完成'
    case 2:
    case '2':
      return '日程中'
    case 5:
    case '5':
      return '已完成'
    default:
      return '未知状态'
  }
}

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
    scheduleItem.value.complTime = Date.now()
    console.log('任务已标记为完成')
  }
}
</script>

<style scoped>
/* 自定义样式可以在这里添加 */
</style>
