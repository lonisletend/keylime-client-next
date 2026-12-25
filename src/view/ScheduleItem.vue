<template>
  <div
    class="w-full flex flex-col bg-background overflow-hidden"
    :class="props.showBack ? 'h-[calc(100dvh-3rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))]' : 'h-full'"
  >
    <!-- 移动端顶部固定返回栏（不透明背景，消除 iOS 26 顶部模糊） -->
    <header
      v-if="props.showBack"
      class="fixed top-0 inset-x-0 z-30 bg-background pt-safe border-b border-border-subtle"
    >
      <div class="max-w-3xl mx-auto h-12 px-3 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="icon"
          class="h-9 w-9 -ml-1 text-foreground cursor-pointer"
          title="返回"
          @click="handleBack"
        >
          <ChevronLeft class="h-5 w-5" />
          <span class="sr-only">返回</span>
        </Button>

        <div class="flex items-center gap-1 flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            class="h-9 w-9 cursor-pointer"
            :class="showPomodoroTimer ? 'bg-brand-soft text-brand' : 'text-muted-foreground hover:text-foreground'"
            title="番茄钟"
            @click="togglePomodoroTimer"
          >
            <Clock class="w-[18px] h-[18px]" />
            <span class="sr-only">番茄钟</span>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            class="relative h-9 w-9 cursor-pointer"
            :class="saveStatus === 'pending' ? 'text-foreground' : 'text-muted-foreground'"
            :title="saveStatus === 'saving' ? '保存中' : saveStatus === 'pending' ? '保存' : '已保存'"
            :disabled="!scheduleItem.taskId || saveStatus === 'saving' || saveStatus === 'saved'"
            @click="manualSave"
          >
            <Loader2 v-if="saveStatus === 'saving'" class="w-[18px] h-[18px] animate-spin text-brand" />
            <Save v-else class="w-[18px] h-[18px]" />
            <span
              v-if="saveStatus === 'pending'"
              class="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-amber-500"
            />
            <span class="sr-only">{{ saveStatus === 'saving' ? '保存中' : saveStatus === 'pending' ? '保存' : '已保存' }}</span>
          </Button>

          <Button
            v-if="scheduleItem.taskId && !isCompleted"
            size="sm"
            class="h-8 px-2.5 text-xs ml-1 cursor-pointer"
            :disabled="loading"
            @click="markAsCompleted"
          >
            <Check class="w-3.5 h-3.5" />
            <span>完成</span>
          </Button>
        </div>
      </div>
    </header>

    <!-- 桌面端顶栏（统一 56px 水平基线） -->
    <header
      v-if="!props.showBack && props.taskId && !error && scheduleItem.taskId"
      class="h-14 px-6 border-b border-border-subtle flex items-center justify-between gap-3 flex-shrink-0"
    >
      <h1 class="text-lg font-semibold text-foreground truncate min-w-0 flex-1">
        {{ scheduleItem.taskTitle }}
      </h1>

      <div class="flex items-center gap-2 flex-shrink-0">
        <Loader2 v-if="loading" class="animate-spin h-4 w-4 text-brand" />

        <Transition
          enter-active-class="transition-all duration-200 ease-out"
          enter-from-class="opacity-0 scale-95"
          enter-to-class="opacity-100 scale-100"
          leave-active-class="transition-all duration-150 ease-in"
          leave-from-class="opacity-100 scale-100"
          leave-to-class="opacity-0 scale-95"
        >
          <div v-show="showPomodoroTimer">
            <PomodoroTimer :task-id="scheduleItem.taskId" :task-title="scheduleItem.taskTitle" />
          </div>
        </Transition>

        <Button
          variant="ghost"
          size="icon"
          class="h-9 w-9 cursor-pointer"
          :class="showPomodoroTimer ? 'bg-brand-soft text-brand' : 'text-muted-foreground hover:text-foreground'"
          title="番茄钟"
          @click="togglePomodoroTimer"
        >
          <Clock class="w-4 h-4" />
        </Button>

        <Button
          :variant="isCompleted ? 'outline' : 'default'"
          class="h-9 flex items-center gap-1.5 cursor-pointer"
          :disabled="!scheduleItem.taskId || isCompleted || loading"
          @click="markAsCompleted"
        >
          <Check class="w-4 h-4" />
          <span>{{ isCompleted ? '已完成' : '完成' }}</span>
        </Button>
      </div>
    </header>

    <!-- 移动端展开式番茄钟条 -->
    <div
      v-if="props.showBack && showPomodoroTimer"
      class="flex items-center justify-center px-4 py-2 border-b border-border-subtle bg-subtle/60 flex-shrink-0"
    >
      <PomodoroTimer :task-id="scheduleItem.taskId" :task-title="scheduleItem.taskTitle" />
    </div>

    <!-- 无选中任务空态（不再渲染假标题和空 Vditor） -->
    <div v-if="!props.taskId" class="flex-1 flex items-center justify-center">
      <StateView
        type="empty"
        title="请选择一个任务"
        description="从左侧日程列表中选择任务查看详情与记录内容"
      />
    </div>

    <!-- 首次加载状态 -->
    <div v-else-if="loading && !scheduleItem.taskId" class="flex-1 flex items-center justify-center">
      <StateView type="loading" title="加载任务详情..." />
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="flex-1 flex items-center justify-center">
      <StateView
        type="error"
        title="获取任务详情失败"
        :description="error"
      />
    </div>

    <!-- 正常内容 -->
    <div v-else class="flex-1 min-h-0 flex flex-col px-4 sm:px-6 pt-3 sm:pt-4 pb-3">
      <!-- 移动端标题 -->
      <h1
        v-if="props.showBack"
        class="text-lg font-semibold text-foreground break-words line-clamp-2 mb-2.5 flex-shrink-0"
      >
        {{ scheduleItem.taskTitle }}
      </h1>

      <!-- 任务元信息 -->
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3 text-xs text-muted-foreground flex-shrink-0 tabular-nums">
        <StatusBadge :tone="getTaskStatusMeta(scheduleItem.status).tone" size="sm">
          {{ scheduleItem.statusName || getTaskStatusMeta(scheduleItem.status).label }}
        </StatusBadge>
        <span v-if="scheduleItem.planTitle" class="truncate max-w-[200px]">
          计划：{{ scheduleItem.planTitle }}
        </span>
        <span>创建：{{ formatDateTime(scheduleItem.ct) }}</span>
        <span v-if="isCompleted && scheduleItem.complTime">
          完成：{{ formatDateTime(scheduleItem.complTime) }}
        </span>
      </div>

      <!-- Markdown 内容编辑区 -->
      <div class="flex-1 flex flex-col min-h-0">
        <div v-if="!props.showBack" class="flex items-center justify-between mb-2 flex-shrink-0">
          <label class="text-sm font-medium text-foreground">任务内容</label>
          <div class="flex items-center gap-2">
            <div
              class="w-2 h-2 rounded-full"
              :class="{
                'bg-emerald-500': saveStatus === 'saved',
                'bg-amber-500': saveStatus === 'pending',
                'bg-blue-500': saveStatus === 'saving',
              }"
              :title="saveStatus === 'saved' ? '已保存' : saveStatus === 'pending' ? '待保存' : '保存中'"
            />
            <span class="text-xs text-muted-foreground">
              {{ saveStatus === 'saved' ? '已保存' : saveStatus === 'pending' ? '待保存' : '保存中...' }}
            </span>
            <Button
              variant="outline"
              size="sm"
              class="h-7 px-2.5 text-xs cursor-pointer"
              :disabled="!scheduleItem.taskId || saveStatus === 'saving' || saveStatus === 'saved'"
              @click="manualSave"
            >
              <Save class="w-3 h-3 mr-1" />
              保存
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
import { ref, computed, watch, onBeforeUnmount, nextTick } from 'vue'
import { Check, ChevronLeft, Clock, Loader2, Save } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import Editor from '@/components/custom/Editor.vue'
import PomodoroTimer from '@/components/custom/PomodoroTimer.vue'
import StateView from '@/components/custom/StateView.vue'
import StatusBadge from '@/components/custom/StatusBadge.vue'
import { getTaskById, updateTask, completeTask } from '@/api'
import { usePomodoro } from '@/composables/usePomodoro'
import { getTaskStatusMeta } from '@/constants/ui'
import { toast } from 'vue-sonner'

interface Props {
  taskId?: number | null
  showBack?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  taskId: null,
  showBack: false,
})

const emit = defineEmits<{
  taskCompleted: [taskId: number]
  back: []
}>()

const pomodoro = usePomodoro()
const showPomodoroTimer = ref(pomodoro.hasActiveSession.value)

const loading = ref(false)
const error = ref<string | null>(null)
const isUnmounted = ref(false)
const isTaskDataInitialized = ref(false)

let saveTimer: number | null = null
const saveStatus = ref<'saved' | 'pending' | 'saving'>('saved')
let pendingTaskId: number | null = null
let pendingTitle = ''
let pendingContent = ''

const defaultTaskData = {
  id: null as number | null,
  planId: null as number | null,
  planTitle: '',
  taskId: null as number | null,
  taskTitle: '',
  categoryId: null as number | null,
  categoryName: '',
  time: Date.now(),
  status: 0,
  statusName: '',
  content: '',
  ct: Date.now(),
  complTime: null as number | null,
}

const scheduleItem = ref({
  ...defaultTaskData,
})

const isCompleted = computed(() => {
  return scheduleItem.value.status === 1 || scheduleItem.value.status === 5
})

const clearSaveTimer = () => {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer)
    saveTimer = null
  }
}

const persistContent = async (taskId: number, title: string, content: string) => {
  try {
    if (!isUnmounted.value) {
      saveStatus.value = 'saving'
    }
    const response = await updateTask({
      id: taskId,
      title,
      content,
    })

    if (response && response.code === 0) {
      if (!isUnmounted.value) {
        saveStatus.value = 'saved'
      }
      if (pendingTaskId === taskId && pendingContent === content) {
        pendingTaskId = null
      }
    } else {
      if (!isUnmounted.value) {
        saveStatus.value = 'pending'
      }
      toast.error('任务内容保存失败: ' + (response?.message || '未知错误'))
    }
  } catch (err) {
    if (!isUnmounted.value) {
      saveStatus.value = 'pending'
    }
    console.error('任务内容保存出错:', err)
    toast.error('任务内容保存出错')
  }
}

const flushPendingSave = async () => {
  clearSaveTimer()
  if (pendingTaskId !== null && saveStatus.value === 'pending') {
    const taskId = pendingTaskId
    const title = pendingTitle
    const content = pendingContent
    pendingTaskId = null
    await persistContent(taskId, title, content)
  }
}

const manualSave = async () => {
  if (!scheduleItem.value.taskId || saveStatus.value === 'saving') return
  clearSaveTimer()
  pendingTaskId = scheduleItem.value.taskId
  pendingTitle = scheduleItem.value.taskTitle || ''
  pendingContent = scheduleItem.value.content
  await persistContent(pendingTaskId, pendingTitle, pendingContent)
}

const handleBack = async () => {
  await flushPendingSave()
  emit('back')
}

const togglePomodoroTimer = () => {
  showPomodoroTimer.value = !showPomodoroTimer.value
}

watch(
  () => props.taskId,
  async (newTaskId, oldTaskId) => {
    // 切换任务前立即保存上一个任务尚未落盘的内容
    if (oldTaskId && oldTaskId !== newTaskId) {
      await flushPendingSave()
    }

    isTaskDataInitialized.value = false

    if (newTaskId) {
      try {
        loading.value = true
        error.value = null
        const response = await getTaskById(newTaskId)
        if (isUnmounted.value) return

        if (response && response.code === 0 && response.data) {
          const taskData = response.data
          scheduleItem.value = {
            id: taskData.id || newTaskId,
            planId: taskData.planId || null,
            planTitle: taskData.planTitle || '',
            taskId: newTaskId,
            taskTitle: taskData.title || `任务 ${newTaskId}`,
            categoryId: taskData.categoryId || null,
            categoryName: taskData.categoryName || '',
            time: taskData.scheduleTime ? taskData.scheduleTime * 1000 : Date.now(),
            status: typeof taskData.status === 'number' ? taskData.status : parseInt(String(taskData.status || 0), 10),
            statusName: getTaskStatusMeta(taskData.status).label,
            content: taskData.content || '',
            ct: taskData.ct || Date.now(),
            complTime: taskData.complTime || null,
          }
          error.value = null
          saveStatus.value = 'saved'
          pendingTaskId = null
          await nextTick()
          isTaskDataInitialized.value = true
        } else {
          error.value = response?.message || '获取任务详情失败'
        }
      } catch (err) {
        if (isUnmounted.value) return
        error.value = '获取任务详情出错'
        console.error('获取任务详情出错:', err)
      } finally {
        if (!isUnmounted.value) {
          loading.value = false
        }
      }
    } else if (!isUnmounted.value) {
      scheduleItem.value = { ...defaultTaskData }
      error.value = null
      saveStatus.value = 'saved'
      pendingTaskId = null
    }
  },
  { immediate: true },
)

// 正确重置防抖定时器，避免丢失最后一次编辑
watch(
  () => scheduleItem.value.content,
  (newContent, oldContent) => {
    if (
      oldContent !== undefined &&
      newContent !== oldContent &&
      scheduleItem.value.taskId &&
      isTaskDataInitialized.value
    ) {
      pendingTaskId = scheduleItem.value.taskId
      pendingTitle = scheduleItem.value.taskTitle || ''
      pendingContent = newContent
      saveStatus.value = 'pending'

      clearSaveTimer()
      saveTimer = window.setTimeout(() => {
        if (pendingTaskId !== null && saveStatus.value === 'pending') {
          const taskId = pendingTaskId
          const title = pendingTitle
          const content = pendingContent
          pendingTaskId = null
          persistContent(taskId, title, content)
        }
      }, 2500)
    }
  },
)

onBeforeUnmount(() => {
  // 旋转屏幕/返回列表导致组件卸载时立刻 flush 未保存内容
  if (pendingTaskId !== null && saveStatus.value === 'pending') {
    const taskId = pendingTaskId
    const title = pendingTitle
    const content = pendingContent
    clearSaveTimer()
    pendingTaskId = null
    updateTask({ id: taskId, title, content }).catch((err) => {
      console.error('卸载前自动保存失败:', err)
    })
  } else {
    clearSaveTimer()
  }
  isUnmounted.value = true
})

const formatDateTime = (timestamp: number): string => {
  return new Date(timestamp).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const markAsCompleted = async () => {
  if (!isCompleted.value && scheduleItem.value.id) {
    try {
      loading.value = true
      await flushPendingSave()
      const response = await completeTask(scheduleItem.value.id)
      if (response && response.code === 0) {
        scheduleItem.value.status = 5
        scheduleItem.value.statusName = '已完成'
        scheduleItem.value.complTime = Date.now()
        toast.success('任务已完成')
        emit('taskCompleted', scheduleItem.value.id)
      } else {
        toast.error('完成任务失败: ' + (response?.message || '未知错误'))
      }
    } catch (err) {
      console.error('完成任务时发生错误:', err)
      toast.error('完成任务时发生错误')
    } finally {
      loading.value = false
    }
  }
}

const syncTaskStatus = (targetTaskId: number, status: number) => {
  if (scheduleItem.value.id === targetTaskId) {
    const finished = status === 1 || status === 5
    scheduleItem.value.status = finished ? 5 : 2
    scheduleItem.value.statusName = finished ? '已完成' : '日程中'
    scheduleItem.value.complTime = finished ? Date.now() : null
  }
}

defineExpose({
  syncTaskStatus,
})
</script>
