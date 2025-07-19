<template>
  <div class="h-full w-full flex flex-col px-6 bg-white">
    <!-- 错误状态 -->
    <div v-if="error" class="flex items-center justify-center py-8">
      <div class="text-center">
        <div class="text-red-500 mb-2">{{ error }}</div>
        <div v-if="props.taskId" class="text-gray-500 text-sm">任务ID: {{ props.taskId }}</div>
      </div>
    </div>
    
    <!-- 正常内容 -->
    <div v-else class="h-full flex flex-col">
    <!-- 1. 任务标题部分 -->
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-semibold text-gray-900 flex-1 min-w-0 mr-4 truncate">{{ scheduleItem.taskTitle }}</h1>
      <div class="flex items-center space-x-3 flex-shrink-0">
        <!-- 加载状态指示器 -->
        <div v-if="loading" class="flex items-center space-x-2">
          <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          <span class="text-gray-600 text-sm">加载中...</span>
        </div>
        
        <!-- 番茄钟区域 -->
        <div class="flex items-center">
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
          <!-- 番茄钟触发按钮 -->
          <Button
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0"
            @click="togglePomodoroTimer"
          >
            <Clock class="w-4 h-4 text-gray-600" />
          </Button>
        </div>
        
        <Button 
          variant="outline" 
          @click="markAsCompleted" 
          class="flex items-center space-x-2"
          :disabled="scheduleItem.status === 1 || scheduleItem.status === 5 || loading"
        >
          <Check class="w-4 h-4" />
          <span>{{ (scheduleItem.status === 1 || scheduleItem.status === 5) ? '已完成' : '完成' }}</span>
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
              :class="(scheduleItem.status === 1 || scheduleItem.status === 5) ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'"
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
            <span v-if="(scheduleItem.status === 1 || scheduleItem.status === 5) && scheduleItem.complTime">{{ formatDateTime(scheduleItem.complTime) }}</span>
            <span v-else class="text-gray-400">--</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. 内容输入区域 -->
    <div class="flex-1 flex flex-col min-h-0">
      <div class="flex items-center justify-between mb-2">
        <label class="text-sm font-medium text-gray-700">任务内容</label>
        <div class="flex items-center space-x-2">
          <!-- 保存状态指示器 -->
          <div class="flex items-center space-x-1">
            <div 
              class="w-2 h-2 rounded-full"
              :class="{
                'bg-green-500': saveStatus === 'saved',
                'bg-orange-500': saveStatus === 'pending',
                'bg-blue-500': saveStatus === 'saving'
              }"
            ></div>
            <!-- <span class="text-xs text-gray-500"> -->
              <!-- {{ saveStatus === 'saved' ? '已保存' : saveStatus === 'pending' ? '待保存' : '保存中' }} -->
            <!-- </span> -->
          </div>
          
          <!-- 手动保存按钮 -->
          <Button
            variant="outline"
            size="sm"
            @click="manualSave"
            :disabled="saveStatus === 'saving' || saveStatus === 'saved'"
            class="h-6 px-2"
          >
            <Save class="w-3 h-3" />
          </Button>
        </div>
      </div>
      <Editor 
        :key="scheduleItem.taskId || 'default'"
        v-model="scheduleItem.content"
        placeholder="请输入任务详细内容..."
      />
    </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted, nextTick } from 'vue'
import { Check, Clock, Save } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import Editor from '@/components/custom/Editor.vue'
import PomodoroTimer from '@/components/custom/PomodoroTimer.vue'
import { getTaskById, updateTask, completeTask } from '@/api'
import { toast } from 'vue-sonner'

// 接收属性
const props = defineProps<{
  taskId?: number | null
}>()

// 定义emits
const emit = defineEmits<{
  taskCompleted: [taskId: number]
}>()

// 番茄钟显示状态
const showPomodoroTimer = ref(false)

// 加载状态和错误处理
const loading = ref(false)
const error = ref<string | null>(null)

// 组件卸载标志
const isUnmounted = ref(false)

// 任务数据初始化完成标志
const isTaskDataInitialized = ref(false)

// 自动保存防抖定时器
let saveTimer: number | null = null

// 保存状态管理
const saveStatus = ref<'saved' | 'pending' | 'saving'>('saved')

// 清理定时器
const clearSaveTimer = () => {
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
}

// 自动保存任务内容
const autoSaveContent = async (content: string, taskId: number) => {
  try {
    saveStatus.value = 'saving'
    
    const updateData = {
      id: taskId,
      title: scheduleItem.value.taskTitle || '', // 提供 title 字段
      content: content
    }
    
    const response = await updateTask(updateData)
    
    if (response && response.code === 0) {
      saveStatus.value = 'saved'
      console.log('任务内容已自动保存')
      // toast.success('任务内容已保存')
    } else {
      saveStatus.value = 'pending' // 保存失败，保持待保存状态
      console.error('任务内容保存失败:', response?.message)
      toast.error('任务内容保存失败: ' + (response?.message || '未知错误'))
    }
  } catch (err) {
    saveStatus.value = 'pending' // 保存失败，保持待保存状态
    console.error('任务内容保存出错:', err)
    toast.error('任务内容保存出错')
  }
}

// 手动保存
const manualSave = async () => {
  if (!scheduleItem.value.taskId || saveStatus.value === 'saving') {
    return
  }
  
  // 清除延迟保存定时器
  clearSaveTimer()
  
  // 立即保存
  await autoSaveContent(scheduleItem.value.content, scheduleItem.value.taskId)
}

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
        saveStatus.value = 'saved' // 重置保存状态
        
        // 使用nextTick确保DOM更新后再标记初始化完成
        await nextTick()
        isTaskDataInitialized.value = true // 标记任务数据已初始化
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
      saveStatus.value = 'saved' // 重置保存状态
      isTaskDataInitialized.value = false // 重置初始化标志
      console.log('重置为默认任务数据')
    }
  }
}, { immediate: true })

// 监听任务内容变化，实现自动保存
watch(() => scheduleItem.value.content, (newContent, oldContent) => {
  // 避免初始化时触发和相同内容的重复保存
  // 只有在任务数据初始化完成后才允许自动保存
  if (oldContent !== undefined && 
      newContent !== oldContent && 
      scheduleItem.value.taskId && 
      isTaskDataInitialized.value) {
    console.log('任务内容发生变化，准备自动保存')
    
    // 如果当前已经是待保存状态，忽略此次变化
    if (saveStatus.value === 'pending') {
      return
    }
    
    // 设置为待保存状态
    saveStatus.value = 'pending'
    
    // 清除之前的定时器
    clearSaveTimer()
    
    // 设置新的防抖定时器，5秒后保存
    saveTimer = setTimeout(() => {
      if (!isUnmounted.value && scheduleItem.value.taskId && saveStatus.value === 'pending') {
        // 获取当前最新的内容，而不是使用闭包中的旧内容
        const currentContent = scheduleItem.value.content
        autoSaveContent(currentContent, scheduleItem.value.taskId)
      }
    }, 5000)
  }
}, { deep: true })

// 组件卸载时设置标志
onUnmounted(() => {
  isUnmounted.value = true
  clearSaveTimer() // 清理定时器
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
const markAsCompleted = async () => {
  console.log('markAsCompleted 被调用')
  console.log('当前任务状态:', scheduleItem.value.status)
  console.log('当前任务ID:', scheduleItem.value.id)
  console.log('当前任务taskId:', scheduleItem.value.taskId)
  console.log('完整任务数据:', scheduleItem.value)
  
  // 允许状态为0（未完成）或2（日程中）的任务完成
  if ((scheduleItem.value.status === 0 || scheduleItem.value.status === 2) && scheduleItem.value.id) {
    try {
      loading.value = true
      console.log('开始调用 completeTask API, taskId:', scheduleItem.value.id)
      const response = await completeTask(scheduleItem.value.id)
      
      console.log('completeTask API 响应:', response)
      
      if (response && response.code === 0) {
        // 更新本地状态
        scheduleItem.value.status = 1
        scheduleItem.value.statusName = "已完成"
        scheduleItem.value.complTime = Date.now()
        console.log('任务已标记为完成')
        toast.success('任务已完成')
        
        // 通知父组件任务已完成
        emit('taskCompleted', scheduleItem.value.id)
      } else {
        console.error('完成任务失败:', response?.message || '未知错误')
        console.error('API响应详情:', response)
        toast.error('完成任务失败: ' + (response?.message || '未知错误'))
        // 可以在这里添加错误提示
      }
    } catch (error) {
      console.error('完成任务时发生错误:', error)
      toast.error('完成任务时发生错误')
      // 可以在这里添加错误提示
    } finally {
      loading.value = false
    }
  } else {
    console.log('条件不满足，无法完成任务')
    console.log('status === 0 或 2:', scheduleItem.value.status === 0 || scheduleItem.value.status === 2)
    console.log('id 存在:', !!scheduleItem.value.id)
  }
}
</script>

<style scoped>
/* 自定义样式可以在这里添加 */
</style>
