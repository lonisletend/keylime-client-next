<template>
  <div class="w-full bg-background flex flex-col min-w-0" :class="isDesktop ? 'h-full' : ''">
    <!-- 移动端顶部固定栏（不透明背景，消除 iOS 26 顶部模糊） -->
    <header v-if="isMobile" class="fixed top-0 inset-x-0 z-30 bg-background pt-safe border-b border-border-subtle">
      <div class="max-w-3xl mx-auto h-12 px-4 flex items-center justify-between">
        <h1 class="text-base font-semibold text-foreground">日程</h1>
        <Button
          v-if="!isToday"
          variant="ghost"
          size="sm"
          class="h-8 text-xs text-brand hover:text-brand"
          @click="goToToday"
        >
          回到今天
        </Button>
      </div>
    </header>

    <!-- 桌面端顶栏（统一 56px 水平基线） -->
    <header
      v-if="isDesktop"
      class="h-14 px-4 border-b border-border-subtle flex items-center justify-center gap-2 flex-shrink-0"
    >
      <Button variant="outline" size="icon" class="h-9 w-9 flex-shrink-0 cursor-pointer" @click="goToPreviousDay">
        <ChevronLeft class="h-4 w-4" />
        <span class="sr-only">前一天</span>
      </Button>

      <Popover v-model:open="isPopoverOpen">
        <PopoverTrigger as-child>
          <Button variant="outline" class="flex-1 max-w-[230px] h-9 justify-center font-normal tabular-nums cursor-pointer">
            <CalendarIcon class="mr-2 h-4 w-4 flex-shrink-0 text-muted-foreground" />
            <span class="truncate">{{ formatDate(selectedDate) }}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent class="w-auto p-0" align="center">
          <Calendar
            :model-value="selectedCalendarDate"
            initial-focus
            v-bind="CHINESE_CALENDAR_LOCALE"
            @update:model-value="handleDateSelect"
          />
        </PopoverContent>
      </Popover>

      <Button variant="outline" size="icon" class="h-9 w-9 flex-shrink-0 cursor-pointer" @click="goToNextDay">
        <ChevronRight class="h-4 w-4" />
        <span class="sr-only">后一天</span>
      </Button>

      <Button
        v-if="!isToday"
        variant="ghost"
        size="sm"
        class="h-9 px-2.5 text-xs text-brand hover:text-brand flex-shrink-0 cursor-pointer"
        @click="goToToday"
      >
        今天
      </Button>
    </header>

    <!-- 移动端日期选择区域 -->
    <div v-if="isMobile" class="px-4 pt-3 pb-2.5 flex items-center justify-center gap-2 flex-shrink-0">
      <Button variant="outline" size="icon" class="h-10 w-10 flex-shrink-0" @click="goToPreviousDay">
        <ChevronLeft class="h-4 w-4" />
        <span class="sr-only">前一天</span>
      </Button>

      <Button
        variant="outline"
        class="flex-1 max-w-[260px] h-10 justify-center font-normal tabular-nums"
        @click="isPopoverOpen = true"
      >
        <CalendarIcon class="mr-2 h-4 w-4 flex-shrink-0 text-muted-foreground" />
        <span class="truncate">{{ formatDate(selectedDate) }}</span>
      </Button>

      <Button variant="outline" size="icon" class="h-10 w-10 flex-shrink-0" @click="goToNextDay">
        <ChevronRight class="h-4 w-4" />
        <span class="sr-only">后一天</span>
      </Button>
    </div>

    <!-- 分类过滤与刷新 -->
    <div class="px-4 py-2.5 flex items-center gap-2 flex-shrink-0 border-b border-border-subtle">
      <div class="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        <span v-if="categoryList.length === 0" class="text-xs text-muted-foreground">当日暂无分类筛选</span>
        <button
          v-for="category in categoryList"
          :key="category.id"
          type="button"
          class="flex-shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer"
          :class="
            selectedCategoryIds.includes(category.id.toString())
              ? 'bg-primary border-primary text-primary-foreground'
              : 'bg-card border-border text-muted-foreground hover:bg-subtle hover:text-foreground'
          "
          @click="toggleCategorySelection(category.id.toString())"
        >
          <span
            class="w-1.5 h-1.5 rounded-full shrink-0"
            :class="
              selectedCategoryIds.includes(category.id.toString())
                ? 'bg-white/80'
                : getCategoryDotClass(category.id)
            "
          />
          <span>{{ category.name }}</span>
        </button>
      </div>

      <Button
        variant="outline"
        size="icon"
        class="h-9 w-9 flex-shrink-0 cursor-pointer"
        title="刷新日程任务"
        :disabled="loading"
        @click="fetchTaskData"
      >
        <RefreshCw :class="['h-4 w-4', loading ? 'animate-spin' : '']" />
        <span class="sr-only">刷新</span>
      </Button>
    </div>

    <!-- 日程任务列表 -->
    <div :class="isDesktop ? 'flex-1 min-h-0 px-4 pt-3 pb-2 overflow-hidden' : 'px-4 pt-3 pb-4'">
      <component :is="isDesktop ? ScrollArea : 'div'" :class="isDesktop ? 'h-full' : 'w-full'">
        <div :class="isDesktop ? 'space-y-5 pr-1 sm:pr-3 pb-4' : 'space-y-5 pb-2'">
          <StateView
            v-if="loading && filteredScheduleTaskInfoList.length === 0"
            type="loading"
            title="加载日程中..."
          />

          <StateView
            v-else-if="error"
            type="error"
            title="获取日程失败"
            :description="error"
            action-label="重试"
            @action="fetchTaskData"
          />

          <StateView
            v-else-if="filteredScheduleTaskInfoList.length === 0"
            type="empty"
            :title="selectedCategoryIds.length === 0 ? '暂无日程中任务' : '无所选分类的日程任务'"
            :description="selectedCategoryIds.length === 0 ? '可以在计划详情中将任务安排到这一天' : '尝试勾选其他分类筛选'"
          >
            <template #icon>
              <CalendarIcon class="h-5 w-5" />
            </template>
          </StateView>

          <template v-else>
            <div
              v-for="timeGroup in filteredScheduleTaskInfoList"
              :key="timeGroup.scheduleTime"
              class="space-y-2.5"
            >
              <!-- 时间分组标题（不透明背景） -->
              <div
                class="flex items-center gap-2 sticky bg-background py-1.5 z-10"
                :class="isDesktop ? 'top-0' : 'top-[calc(3rem+env(safe-area-inset-top,0px))]'"
              >
                <div class="w-1 h-4 rounded-full" :class="getTimeStatusColor(timeGroup.scheduleTime)" />
                <h3 class="text-sm sm:text-base font-semibold text-foreground tabular-nums">
                  {{ formatTimeShort(timeGroup.scheduleTime * 1000) }}
                </h3>
              </div>

              <!-- 任务卡片 -->
              <div class="space-y-2">
                <SwipeActionCard
                  v-for="task in timeGroup.scheduleTaskList"
                  :key="task.id"
                  :disabled="!task.id"
                  :open="openSwipeTaskId === task.id"
                  :loading="isTaskCompleting(task.id)"
                  :tone="isTaskCompleted(task) ? 'amber' : 'emerald'"
                  :action-label="isTaskCompleted(task) ? '还原' : '完成'"
                  :release-label="isTaskCompleted(task) ? '松开还原' : '松开完成'"
                  :loading-label="isTaskCompleted(task) ? '还原中' : '完成中'"
                  @update:open="(val) => { openSwipeTaskId = val ? (task.id ?? null) : (openSwipeTaskId === task.id ? null : openSwipeTaskId) }"
                  @swipe-start="openSwipeTaskId = task.id ?? null"
                  @action="handleSwipeToggleStatus(task)"
                  @card-click="task.id && handleCardTap(task.id)"
                >
                  <div
                    role="button"
                    tabindex="0"
                    :class="[
                      'group p-3.5 sm:p-4 rounded-xl border cursor-pointer transition-all duration-150 w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      selectedTaskId === task.id && !isMobile
                        ? 'bg-subtle border-slate-300 dark:border-slate-600 shadow-2xs'
                        : 'bg-card border-border hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs active:bg-subtle/60',
                    ]"
                    @keydown.enter="task.id && handleTaskClick(task.id)"
                  >
                    <div class="flex items-start justify-between gap-3 w-full">
                      <div class="flex-1 min-w-0">
                        <h4
                          class="font-medium mb-1.5 break-words line-clamp-2"
                          :class="isTaskCompleted(task) ? 'text-muted-foreground line-through' : 'text-foreground'"
                        >
                          {{ task.title }}
                        </h4>
                        <div class="flex items-center gap-3 text-xs text-muted-foreground min-w-0">
                          <span class="flex items-center gap-1.5 flex-shrink-0">
                            <span :class="['w-2 h-2 rounded-full', getCategoryDotClass(task.categoryId)]" />
                            <span>{{ task.categoryName }}</span>
                          </span>
                          <button
                            v-if="task.planId && task.planTitle"
                            type="button"
                            class="inline-flex items-center gap-0.5 min-w-0 truncate text-muted-foreground hover:text-brand hover:underline underline-offset-2 transition-colors cursor-pointer"
                            :title="`查看计划：${task.planTitle}`"
                            @click.stop="goToPlanDetail(task.planId)"
                            @keydown.enter.stop="goToPlanDetail(task.planId)"
                          >
                            <span class="truncate">{{ task.planTitle }}</span>
                            <ArrowUpRight class="w-3 h-3 flex-shrink-0 opacity-60" />
                          </button>
                          <span v-else-if="task.planTitle" class="truncate">{{ task.planTitle }}</span>
                          <span
                            v-if="task.recurringId"
                            class="inline-flex items-center gap-0.5 flex-shrink-0 text-muted-foreground"
                            title="由循环任务自动生成"
                          >
                            <Repeat class="w-3 h-3" />
                          </span>
                        </div>
                      </div>

                      <div class="flex items-center gap-1 flex-shrink-0 mt-0.5">
                        <button
                          v-if="!isTaskCompleted(task)"
                          type="button"
                          title="重新安排时间"
                          aria-label="重新安排时间"
                          class="h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground/60 hover:text-foreground hover:bg-subtle transition-all cursor-pointer flex-shrink-0"
                          :class="
                            isDesktop
                              ? 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100'
                              : 'active:text-foreground active:bg-subtle'
                          "
                          @click.stop="openRescheduleModal(task)"
                          @keydown.enter.stop="openRescheduleModal(task)"
                        >
                          <CalendarClock class="w-3.5 h-3.5" />
                        </button>
                        <StatusBadge :tone="getTaskStatusMeta(task.status).tone">
                          {{ task.statusName || getTaskStatusMeta(task.status).label }}
                        </StatusBadge>
                      </div>
                    </div>
                  </div>
                </SwipeActionCard>
              </div>
            </div>
          </template>
        </div>
      </component>
    </div>

    <!-- 移动端日期选择抽屉 -->
    <AdaptiveModal
      v-if="isMobile"
      :open="isPopoverOpen"
      title="选择日期"
      @update:open="(val) => { isPopoverOpen = val }"
    >
      <div class="flex flex-col items-center gap-3 py-1">
        <Calendar
          :model-value="selectedCalendarDate"
          v-bind="CHINESE_CALENDAR_LOCALE"
          @update:model-value="handleDateSelect"
        />
        <Button variant="outline" class="w-full h-10" @click="goToTodayFromModal">
          回到今天
        </Button>
      </div>
    </AdaptiveModal>

    <!-- 重新安排时间弹窗 -->
    <TaskScheduleModal
      :task="reschedulingTask"
      title-prefix="重新安排"
      @close="reschedulingTask = null"
      @scheduled="handleTaskRescheduled"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowUpRight, CalendarClock, CalendarIcon, ChevronLeft, ChevronRight, RefreshCw, Repeat } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { CalendarDate, type DateValue } from '@internationalized/date'
import { toast } from 'vue-sonner'

import AdaptiveModal from '@/components/custom/AdaptiveModal.vue'
import StateView from '@/components/custom/StateView.vue'
import StatusBadge from '@/components/custom/StatusBadge.vue'
import SwipeActionCard from '@/components/custom/SwipeActionCard.vue'
import TaskScheduleModal from '@/components/custom/TaskScheduleModal.vue'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { CHINESE_CALENDAR_LOCALE, getCategoryDotClass, getTaskStatusMeta } from '@/constants/ui'
import { formatTimeShort } from '@/utils/index'
import { getTaskList, completeTask, cancelTask, type TaskQueryParam, type Task, type Category } from '@/api'

interface ScheduleGroup {
  scheduleTime: number
  scheduleTaskList: Task[]
}

interface Props {
  initialScheduleTime?: number | null
  initialTaskId?: number | null
  autoSelectFirst?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  initialScheduleTime: null,
  initialTaskId: null,
  autoSelectFirst: true,
})

const emit = defineEmits<{
  'select-change': [taskId: number | null]
  'date-change': [dayStartSeconds: number]
  'task-status-change': [payload: { taskId: number; status: number }]
}>()

const router = useRouter()
const { isDesktop, isMobile } = useLayoutMode()

function getDayStartSeconds(date: Date): number {
  const start = new Date(date)
  start.setHours(0, 0, 0, 0)
  return Math.floor(start.getTime() / 1000)
}

const selectedDate = ref<Date>(
  props.initialScheduleTime ? new Date(props.initialScheduleTime * 1000) : new Date(),
)
const isPopoverOpen = ref(false)
const selectedCategoryIds = ref<string[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

const taskList = ref<Task[]>([])
const categoryList = ref<Category[]>([])
const scheduleTaskInfoList = ref<ScheduleGroup[]>([])
const selectedTaskId = ref<number | null>(null)
const openSwipeTaskId = ref<number | null>(null)
const completingTaskIds = ref<Set<number>>(new Set())
const reschedulingTask = ref<Task | null>(null)

const isTaskCompleted = (task: Task): boolean => {
  const status = Number(task.status)
  return status === 1 || status === 5
}

const isTaskCompleting = (taskId?: number): boolean => {
  return !!taskId && completingTaskIds.value.has(taskId)
}

const selectedCalendarDate = computed(() => {
  const date = selectedDate.value
  return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
})

const isToday = computed(() => {
  return getDayStartSeconds(selectedDate.value) === getDayStartSeconds(new Date())
})

const extractCategories = (tasks: Task[]) => {
  const categoryMap = new Map<number, Category>()
  tasks.forEach((task) => {
    if (task.categoryId && task.categoryName) {
      categoryMap.set(task.categoryId, {
        id: task.categoryId,
        name: task.categoryName,
      })
    }
  })
  categoryList.value = Array.from(categoryMap.values())
  selectedCategoryIds.value = categoryList.value.map((cat) => cat.id.toString())
}

const groupTasksByTime = (tasks: Task[]) => {
  const timeGroupMap = new Map<number, Task[]>()
  tasks.forEach((task) => {
    if (task.scheduleTime) {
      const timeKey = task.scheduleTime
      if (!timeGroupMap.has(timeKey)) {
        timeGroupMap.set(timeKey, [])
      }
      timeGroupMap.get(timeKey)!.push({
        ...task,
        statusName: getTaskStatusMeta(task.status).label,
      })
    }
  })
  scheduleTaskInfoList.value = Array.from(timeGroupMap.entries())
    .sort(([timeA], [timeB]) => timeA - timeB)
    .map(([scheduleTime, scheduleTaskList]) => ({
      scheduleTime,
      scheduleTaskList,
    }))
}

const filteredScheduleTaskInfoList = computed(() => {
  if (selectedCategoryIds.value.length === 0) {
    return []
  }
  return scheduleTaskInfoList.value
    .map((timeGroup) => ({
      ...timeGroup,
      scheduleTaskList: timeGroup.scheduleTaskList.filter((task: Task) =>
        selectedCategoryIds.value.includes(task.categoryId?.toString() || ''),
      ),
    }))
    .filter((timeGroup) => timeGroup.scheduleTaskList.length > 0)
})

const autoSelectFirstTask = () => {
  if (!props.autoSelectFirst) return
  const firstTimeGroup = filteredScheduleTaskInfoList.value[0]
  if (firstTimeGroup && firstTimeGroup.scheduleTaskList.length > 0) {
    const firstTask = firstTimeGroup.scheduleTaskList[0]
    if (firstTask.id) {
      selectedTaskId.value = firstTask.id
      emit('select-change', firstTask.id)
    }
  } else {
    selectedTaskId.value = null
    emit('select-change', null)
  }
}

const selectTaskById = (taskId: number) => {
  for (const timeGroup of scheduleTaskInfoList.value) {
    const task = timeGroup.scheduleTaskList.find((t: Task) => t.id === taskId)
    if (task) {
      selectedTaskId.value = taskId
      emit('select-change', taskId)
      return
    }
  }
  if (props.autoSelectFirst) {
    autoSelectFirstTask()
  }
}

function applySelectionAfterLoad() {
  if (!props.autoSelectFirst) {
    selectedTaskId.value = props.initialTaskId
    return
  }
  if (props.initialTaskId) {
    selectTaskById(props.initialTaskId)
  } else {
    autoSelectFirstTask()
  }
}

function ensureSelection() {
  applySelectionAfterLoad()
}

const fetchTaskData = async () => {
  try {
    openSwipeTaskId.value = null
    loading.value = true
    error.value = null
    const startTimestamp = getDayStartSeconds(selectedDate.value)
    const queryParam: TaskQueryParam = { scheduleTime: startTimestamp }
    const response = await getTaskList(queryParam)

    if (response && response.code === 0 && response.data) {
      taskList.value = response.data
      const scheduledTasks = taskList.value.filter((task) => task.scheduleTime)
      extractCategories(scheduledTasks)
      groupTasksByTime(scheduledTasks)
      applySelectionAfterLoad()
    } else {
      error.value = response?.message || '获取任务数据失败'
      toast.error('获取任务数据失败: ' + (response?.message || '未知错误'))
      taskList.value = []
      categoryList.value = []
      scheduleTaskInfoList.value = []
      selectedCategoryIds.value = []
    }
  } catch (err) {
    error.value = '获取任务数据出错'
    console.error('获取任务数据出错:', err)
    toast.error('获取任务数据出错')
    taskList.value = []
    categoryList.value = []
    scheduleTaskInfoList.value = []
    selectedCategoryIds.value = []
  } finally {
    loading.value = false
  }
}

const getTimeStatusColor = (scheduleTime: number): string => {
  const nowDay = getDayStartSeconds(new Date())
  const selectedDay = getDayStartSeconds(selectedDate.value)
  if (selectedDay < nowDay) return 'bg-slate-400 dark:bg-slate-600'
  if (selectedDay > nowDay) return 'bg-brand-accent'

  const currentHour = new Date().getHours()
  const taskHour = new Date(scheduleTime * 1000).getHours()
  if (taskHour < currentHour) return 'bg-slate-400 dark:bg-slate-600'
  if (taskHour === currentHour) return 'bg-amber-500'
  return 'bg-brand-accent'
}

watch(
  () => props.initialScheduleTime,
  (newScheduleTime) => {
    if (newScheduleTime) {
      const incomingDay = getDayStartSeconds(new Date(newScheduleTime * 1000))
      if (incomingDay !== getDayStartSeconds(selectedDate.value)) {
        selectedDate.value = new Date(incomingDay * 1000)
      }
    }
  },
)

watch(
  () => props.initialTaskId,
  (newTaskId) => {
    if (newTaskId && props.autoSelectFirst && scheduleTaskInfoList.value.length > 0) {
      selectTaskById(newTaskId)
    }
  },
)

watch(selectedDate, (newDate) => {
  openSwipeTaskId.value = null
  emit('date-change', getDayStartSeconds(newDate))
  fetchTaskData()
})

onMounted(() => {
  fetchTaskData()
})

const formatDate = (date: Date): string => {
  const dateStr = date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const weekStr = date.toLocaleDateString('zh-CN', { weekday: 'short' })
  return `${dateStr} ${weekStr}`
}

const goToPreviousDay = () => {
  const newDate = new Date(selectedDate.value)
  newDate.setDate(newDate.getDate() - 1)
  selectedDate.value = newDate
}

const goToNextDay = () => {
  const newDate = new Date(selectedDate.value)
  newDate.setDate(newDate.getDate() + 1)
  selectedDate.value = newDate
}

const goToToday = () => {
  selectedDate.value = new Date()
}

const goToTodayFromModal = () => {
  selectedDate.value = new Date()
  isPopoverOpen.value = false
}

const handleDateSelect = (dateValue: DateValue | undefined) => {
  if (dateValue) {
    selectedDate.value = new Date(dateValue.year, dateValue.month - 1, dateValue.day)
    isPopoverOpen.value = false
  }
}

const handleTaskClick = (taskId: number) => {
  selectedTaskId.value = taskId
  emit('select-change', taskId)
}

const handleCardTap = (taskId: number) => {
  if (openSwipeTaskId.value !== null && openSwipeTaskId.value !== taskId) {
    openSwipeTaskId.value = null
  }
  handleTaskClick(taskId)
}

const goToPlanDetail = (planId: number) => {
  openSwipeTaskId.value = null
  router.push({
    name: 'PlanMode',
    params: { planId: String(planId) },
  })
}

const openRescheduleModal = (task: Task) => {
  openSwipeTaskId.value = null
  reschedulingTask.value = task
}

const handleTaskRescheduled = async () => {
  await fetchTaskData()
}

const handleSwipeToggleStatus = async (task: Task) => {
  const taskId = task.id
  if (!taskId || isTaskCompleting(taskId)) return

  const currentlyCompleted = isTaskCompleted(task)
  const nextLoading = new Set(completingTaskIds.value)
  nextLoading.add(taskId)
  completingTaskIds.value = nextLoading

  try {
    const response = currentlyCompleted ? await cancelTask(taskId) : await completeTask(taskId)
    if (response && response.code === 0) {
      const nextStatus = currentlyCompleted ? 2 : 5
      const nextStatusName = currentlyCompleted ? '日程中' : '已完成'
      const nextComplTime = currentlyCompleted ? undefined : Date.now()
      taskList.value = taskList.value.map((item) =>
        item.id === taskId
          ? { ...item, status: nextStatus, statusName: nextStatusName, complTime: nextComplTime }
          : item,
      )
      scheduleTaskInfoList.value = scheduleTaskInfoList.value.map((group) => ({
        ...group,
        scheduleTaskList: group.scheduleTaskList.map((item) =>
          item.id === taskId
            ? { ...item, status: nextStatus, statusName: nextStatusName, complTime: nextComplTime }
            : item,
        ),
      }))
      if (openSwipeTaskId.value === taskId) {
        openSwipeTaskId.value = null
      }
      toast.success(currentlyCompleted ? '已还原为日程中' : '任务已完成')
      emit('task-status-change', { taskId, status: nextStatus })
    } else {
      toast.error(
        (currentlyCompleted ? '还原任务失败: ' : '完成任务失败: ') + (response?.message || '未知错误'),
      )
      if (openSwipeTaskId.value === taskId) {
        openSwipeTaskId.value = null
      }
    }
  } catch (err) {
    console.error('更新任务状态时发生错误:', err)
    toast.error(currentlyCompleted ? '还原任务时发生错误' : '完成任务时发生错误')
    if (openSwipeTaskId.value === taskId) {
      openSwipeTaskId.value = null
    }
  } finally {
    const finishedLoading = new Set(completingTaskIds.value)
    finishedLoading.delete(taskId)
    completingTaskIds.value = finishedLoading
  }
}

const toggleCategorySelection = (categoryId: string) => {
  openSwipeTaskId.value = null
  const index = selectedCategoryIds.value.indexOf(categoryId)
  if (index > -1) {
    selectedCategoryIds.value.splice(index, 1)
  } else {
    selectedCategoryIds.value.push(categoryId)
  }
  if (props.autoSelectFirst) {
    const stillVisible = filteredScheduleTaskInfoList.value.some((group) =>
      group.scheduleTaskList.some((task) => task.id === selectedTaskId.value),
    )
    if (!stillVisible) {
      autoSelectFirstTask()
    }
  }
}

defineExpose({
  refreshTasks: fetchTaskData,
  ensureSelection,
})
</script>
