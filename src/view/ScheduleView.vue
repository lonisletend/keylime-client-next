<template>
  <div class="w-full bg-white flex flex-col min-w-0" :class="isDesktop ? 'h-full' : ''">
    <!-- 移动端顶部固定栏（不透明纯白，消除 iOS 26 顶部模糊） -->
    <header v-if="isMobile" class="fixed top-0 inset-x-0 z-30 bg-white pt-safe border-b border-slate-100">
      <div class="max-w-3xl mx-auto h-12 px-4 flex items-center justify-between">
        <h1 class="text-lg font-semibold text-slate-900">日程</h1>
        <Button
          v-if="!isToday"
          variant="ghost"
          size="sm"
          class="h-8 text-xs text-emerald-700"
          @click="goToToday"
        >
          回到今天
        </Button>
      </div>
    </header>

    <!-- 日期选择区域 -->
    <div class="px-4 pt-3 lg:pt-4 pb-3 flex items-center justify-center gap-2 flex-shrink-0">
      <Button variant="outline" size="icon" class="h-10 w-10 flex-shrink-0" @click="goToPreviousDay">
        <ChevronLeft class="h-4 w-4" />
        <span class="sr-only">前一天</span>
      </Button>

      <!-- 桌面端 Popover 日历 -->
      <Popover v-if="isDesktop" v-model:open="isPopoverOpen">
        <PopoverTrigger as-child>
          <Button variant="outline" class="flex-1 max-w-[240px] h-10 justify-center font-normal">
            <CalendarIcon class="mr-2 h-4 w-4 flex-shrink-0" />
            <span class="truncate">{{ formatDate(selectedDate) }}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent class="w-auto p-0" align="center">
          <Calendar
            :model-value="selectedCalendarDate"
            initial-focus
            v-bind="chineseLocale"
            @update:model-value="handleDateSelect"
          />
        </PopoverContent>
      </Popover>

      <!-- 移动端底部抽屉日历 -->
      <Button
        v-else
        variant="outline"
        class="flex-1 max-w-[260px] h-10 justify-center font-normal"
        @click="isPopoverOpen = true"
      >
        <CalendarIcon class="mr-2 h-4 w-4 flex-shrink-0" />
        <span class="truncate">{{ formatDate(selectedDate) }}</span>
      </Button>

      <Button variant="outline" size="icon" class="h-10 w-10 flex-shrink-0" @click="goToNextDay">
        <ChevronRight class="h-4 w-4" />
        <span class="sr-only">后一天</span>
      </Button>

      <Button
        v-if="isDesktop && !isToday"
        variant="ghost"
        size="sm"
        class="h-10 px-2.5 text-xs text-emerald-700 flex-shrink-0"
        @click="goToToday"
      >
        今天
      </Button>
    </div>

    <!-- 分类过滤与刷新 -->
    <div class="px-4 pb-3 flex items-center gap-2 flex-shrink-0 border-b border-slate-100">
      <div class="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        <span v-if="categoryList.length === 0" class="text-xs text-slate-400">当日暂无分类筛选</span>
        <button
          v-for="category in categoryList"
          :key="category.id"
          type="button"
          class="flex-shrink-0 rounded-full px-3.5 py-1.5 text-xs sm:text-sm border transition-colors whitespace-nowrap"
          :class="
            selectedCategoryIds.includes(category.id.toString())
              ? 'bg-slate-900 border-slate-900 text-white font-medium'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          "
          @click="toggleCategorySelection(category.id.toString())"
        >
          {{ category.name }}
        </button>
      </div>

      <Button
        variant="outline"
        size="icon"
        class="h-9 w-9 flex-shrink-0"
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
          <div v-if="loading && filteredScheduleTaskInfoList.length === 0" class="flex items-center justify-center py-12">
            <div class="animate-spin rounded-full h-5 w-5 border-b-2 border-green-600" />
            <span class="ml-2 text-slate-600 text-sm">加载中...</span>
          </div>

          <div v-else-if="error" class="text-center py-10">
            <div class="text-red-500 text-sm mb-3">{{ error }}</div>
            <Button variant="outline" size="sm" @click="fetchTaskData">重试</Button>
          </div>

          <div v-else-if="filteredScheduleTaskInfoList.length === 0" class="text-center text-slate-400 py-12 text-sm">
            <div class="text-2xl mb-2">📅</div>
            <p v-if="selectedCategoryIds.length === 0">暂无日程中任务</p>
            <p v-else>无所选分类的日程任务</p>
          </div>

          <template v-else>
            <div
              v-for="timeGroup in filteredScheduleTaskInfoList"
              :key="timeGroup.scheduleTime"
              class="space-y-2.5"
            >
              <!-- 时间分组标题 -->
              <div
                class="flex items-center gap-2 sticky bg-white py-1.5 z-10"
                :class="isDesktop ? 'top-0' : 'top-[calc(3rem+env(safe-area-inset-top,0px))]'"
              >
                <div class="w-1 h-4 rounded-sm" :class="getTimeStatusColor(timeGroup.scheduleTime)" />
                <h3 class="text-base sm:text-lg font-semibold text-slate-800">
                  {{ formatTimeShort(timeGroup.scheduleTime * 1000) }}
                </h3>
              </div>

              <!-- 任务卡片 -->
              <div class="space-y-2">
                <div
                  v-for="task in timeGroup.scheduleTaskList"
                  :key="task.id"
                  role="button"
                  tabindex="0"
                  :class="[
                    'p-3.5 sm:p-4 rounded-xl border cursor-pointer transition-all duration-150 w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selectedTaskId === task.id && !isMobile
                      ? 'bg-slate-100/90 border-slate-300 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs active:bg-slate-50',
                  ]"
                  @click="task.id && handleTaskClick(task.id)"
                  @keydown.enter="task.id && handleTaskClick(task.id)"
                >
                  <div class="flex items-start justify-between gap-3 w-full">
                    <div class="flex-1 min-w-0">
                      <h4 class="font-medium text-slate-900 mb-1.5 break-words line-clamp-2">
                        {{ task.title }}
                      </h4>
                      <div class="flex items-center gap-3 text-xs sm:text-sm text-slate-500 min-w-0">
                        <span class="flex items-center gap-1.5 flex-shrink-0">
                          <span
                            class="w-2 h-2 rounded-full"
                            :class="
                              task.categoryId === 1
                                ? 'bg-green-500'
                                : task.categoryId === 2
                                  ? 'bg-purple-500'
                                  : 'bg-orange-500'
                            "
                          />
                          <span>{{ task.categoryName }}</span>
                        </span>
                        <span class="truncate">{{ task.planTitle }}</span>
                      </div>
                    </div>

                    <span
                      class="px-2 py-0.5 text-xs font-medium rounded-full flex-shrink-0 mt-0.5"
                      :class="
                        Number(task.status) === 1 || Number(task.status) === 5
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      "
                    >
                      {{ task.statusName }}
                    </span>
                  </div>
                </div>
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
          v-bind="chineseLocale"
          @update:model-value="handleDateSelect"
        />
        <Button variant="outline" class="w-full h-10" @click="goToTodayFromModal">
          回到今天
        </Button>
      </div>
    </AdaptiveModal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { CalendarIcon, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { CalendarDate, type DateValue } from '@internationalized/date'
import { toast } from 'vue-sonner'

import AdaptiveModal from '@/components/custom/AdaptiveModal.vue'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { formatTimeShort } from '@/utils/index'
import { getTaskList, type TaskQueryParam, type Task, type Category } from '@/api'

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
}>()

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

const chineseLocale = {
  locale: 'zh-CN',
  weekStartsOn: 1 as const,
}

const selectedCalendarDate = computed(() => {
  const date = selectedDate.value
  return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
})

const isToday = computed(() => {
  return getDayStartSeconds(selectedDate.value) === getDayStartSeconds(new Date())
})

const getStatusName = (status: string | number | undefined): string => {
  switch (Number(status)) {
    case 0:
      return '未完成'
    case 1:
    case 5:
      return '已完成'
    case 2:
      return '日程中'
    default:
      return '未知状态'
  }
}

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
        statusName: getStatusName(task.status),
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
  if (selectedDay < nowDay) return 'bg-slate-400'
  if (selectedDay > nowDay) return 'bg-emerald-500'

  const currentHour = new Date().getHours()
  const taskHour = new Date(scheduleTime * 1000).getHours()
  if (taskHour < currentHour) return 'bg-slate-400'
  if (taskHour === currentHour) return 'bg-orange-500'
  return 'bg-emerald-500'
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

const toggleCategorySelection = (categoryId: string) => {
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
