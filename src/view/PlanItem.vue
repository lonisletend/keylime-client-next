<template>
  <div class="w-full bg-white flex flex-col" :class="props.showBack ? '' : 'h-full overflow-hidden'">
    <!-- 移动端顶部固定返回栏（不透明纯白，消除 iOS 26 顶部模糊） -->
    <header
      v-if="props.showBack"
      class="fixed top-0 inset-x-0 z-30 bg-white pt-safe border-b border-slate-100"
    >
      <div class="max-w-3xl mx-auto h-12 px-3 flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          class="h-9 px-2 text-slate-600 flex-shrink-0"
          @click="emit('back')"
        >
          <ChevronLeft class="h-5 w-5 mr-0.5" />
          返回
        </Button>
        <div class="flex-1 min-w-0 text-sm font-semibold text-slate-900 truncate">
          {{ plan?.title || '计划详情' }}
        </div>
        <div v-if="plan" class="flex items-center gap-1 flex-shrink-0">
          <Badge variant="secondary" class="text-xs">
            {{ 'P' + plan.priority }}
          </Badge>
        </div>
      </div>
    </header>

    <!-- 加载状态 -->
    <div v-if="planLoading" class="flex items-center justify-center py-12 flex-1">
      <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600" />
      <span class="ml-3 text-slate-600 text-sm">加载中...</span>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="planError" class="text-center py-12 px-4 flex-1">
      <div class="text-red-500 text-sm mb-3">{{ planError }}</div>
      <Button v-if="props.planId" variant="outline" size="sm" @click="reloadAll(props.planId)">
        重试
      </Button>
    </div>

    <!-- 无数据状态 -->
    <div v-else-if="!plan" class="flex items-center justify-center flex-1 text-slate-400 text-sm">
      请选择一个计划查看详情
    </div>

    <!-- 计划详情 -->
    <template v-else>
      <div class="px-4 sm:px-6 pt-3 sm:pt-5 pb-3 flex-shrink-0 space-y-3 border-b border-slate-100">
        <!-- 标题与徽章 -->
        <div class="flex items-start justify-between gap-3">
          <h1 class="text-xl sm:text-2xl font-semibold text-slate-900 leading-snug break-words">
            {{ plan.title }}
          </h1>
          <div class="flex items-center gap-1.5 flex-shrink-0 mt-0.5">
            <Badge variant="secondary" class="text-xs sm:text-sm">
              {{ plan.categoryName }}
            </Badge>
            <Badge v-if="!props.showBack" variant="secondary" class="text-xs sm:text-sm">
              {{ 'P' + plan.priority }}
            </Badge>
          </div>
        </div>

        <!-- 计划描述 -->
        <p v-if="plan.description" class="text-sm text-slate-600 leading-relaxed line-clamp-3">
          {{ plan.description }}
        </p>

        <!-- 计划指标（移动端 2 列 / 桌面 4 列） -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-5 pt-1">
          <div class="rounded-lg bg-slate-50 px-3 py-2">
            <div class="text-xs text-slate-500">开始时间</div>
            <div class="text-sm sm:text-base font-semibold text-slate-800 mt-0.5">
              {{ plan.startTime ? formatDate(plan.startTime) : '未设置' }}
            </div>
          </div>
          <div class="rounded-lg bg-slate-50 px-3 py-2">
            <div class="text-xs text-slate-500">结束时间</div>
            <div class="text-sm sm:text-base font-semibold text-slate-800 mt-0.5">
              {{ plan.endTime ? formatDate(plan.endTime) : '未设置' }}
            </div>
          </div>
          <div class="rounded-lg bg-slate-50 px-3 py-2">
            <div class="text-xs text-slate-500">当前天数</div>
            <div class="text-sm sm:text-base font-semibold text-slate-800 mt-0.5">
              {{ plan.currDay || 0 }} / {{ plan.expDay || 0 }}
              <span class="text-xs font-normal text-[#FFA62F]">({{ plan.currDayRatio || 0 }}%)</span>
            </div>
          </div>
          <div class="rounded-lg bg-slate-50 px-3 py-2">
            <div class="text-xs text-slate-500">当前进度</div>
            <div class="text-sm sm:text-base font-semibold text-slate-800 mt-0.5">
              {{ plan.complNum || 0 }} / {{ plan.expNum || 0 }}
              <span class="text-xs font-normal text-[#42B983]">({{ plan.complNumRatio || 0 }}%)</span>
            </div>
          </div>
        </div>

        <ProgressBar
          :actualRatio="plan.complNumRatio || 0"
          :expectRatio="plan.currDayRatio || 0"
          class="w-full"
        />
      </div>

      <!-- 任务信息部分 -->
      <div :class="isDesktop ? 'px-4 sm:px-6 pt-3 pb-2 flex flex-col flex-1 min-h-0' : 'px-4 sm:px-6 pt-3 pb-6 flex flex-col'">
        <div class="flex items-center justify-between gap-2 mb-3 flex-shrink-0">
          <h2 class="flex items-center gap-2 text-base sm:text-lg font-semibold text-slate-800">
            <ListTodo class="h-5 w-5 text-[#42B983]" />
            <span>任务列表</span>
            <span class="text-xs font-normal text-slate-400">
              ({{ awaitTaskList.length + schedulingTaskList.length + finishedTaskList.length }})
            </span>
          </h2>
          <Button
            variant="outline"
            size="icon"
            class="h-9 w-9 flex-shrink-0 cursor-pointer"
            title="新增任务"
            :disabled="!props.planId"
            @click="startAddTask"
          >
            <Plus class="h-4 w-4" />
            <span class="sr-only">新增任务</span>
          </Button>
        </div>

        <!-- 任务加载状态 -->
        <div v-if="tasksLoading" class="flex items-center justify-center py-8 flex-1">
          <div class="animate-spin rounded-full h-5 w-5 border-b-2 border-green-600" />
          <span class="ml-2 text-slate-600 text-sm">加载任务中...</span>
        </div>

        <!-- 任务错误状态 -->
        <div v-else-if="tasksError" class="text-center py-8 flex-1">
          <div class="text-red-500 text-sm mb-2">{{ tasksError }}</div>
          <Button v-if="props.planId" variant="outline" size="sm" @click="fetchTaskData(props.planId)">
            重试
          </Button>
        </div>

        <!-- 任务分组列表 -->
        <component
          :is="isDesktop ? ScrollArea : 'div'"
          v-else
          :class="isDesktop ? 'flex-1 min-h-0' : 'w-full'"
        >
          <div :class="isDesktop ? 'space-y-5 pr-1 sm:pr-3 pb-4' : 'space-y-5 pb-2'">
            <!-- 未完成 -->
            <section class="space-y-2">
              <div class="flex items-center gap-2 text-xs font-medium text-[#d98a16] px-1">
                <span>未完成</span>
                <span class="rounded-full bg-amber-50 px-2 py-0.5 text-[11px]">{{ awaitTaskList.length }}</span>
              </div>
              <div v-if="awaitTaskList.length === 0" class="text-center py-2 text-slate-400 text-xs">
                暂无未完成任务
              </div>
              <TaskRow
                v-for="task in awaitTaskList"
                :key="task.id"
                :task="task"
                @toggle-complete="toggleTaskComplete"
                @edit="startEditTask"
                @schedule="startScheduleTask"
                @view-schedule="viewSchedule"
                @delete="handleDeleteTask"
              />
            </section>

            <!-- 日程中 -->
            <section class="space-y-2">
              <div class="flex items-center gap-2 text-xs font-medium text-blue-600 px-1">
                <span>日程中</span>
                <span class="rounded-full bg-blue-50 px-2 py-0.5 text-[11px]">{{ schedulingTaskList.length }}</span>
              </div>
              <div v-if="schedulingTaskList.length === 0" class="text-center py-2 text-slate-400 text-xs">
                暂无日程中任务
              </div>
              <TaskRow
                v-for="task in schedulingTaskList"
                :key="task.id"
                :task="task"
                @toggle-complete="toggleTaskComplete"
                @edit="startEditTask"
                @schedule="startScheduleTask"
                @view-schedule="viewSchedule"
                @delete="handleDeleteTask"
              />
            </section>

            <!-- 已完成 -->
            <section class="space-y-2">
              <div class="flex items-center gap-2 text-xs font-medium text-[#2f9b6d] px-1">
                <span>已完成</span>
                <span class="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px]">{{ finishedTaskList.length }}</span>
              </div>
              <div v-if="finishedTaskList.length === 0" class="text-center py-2 text-slate-400 text-xs">
                暂无已完成任务
              </div>
              <TaskRow
                v-for="task in finishedTaskList"
                :key="task.id"
                :task="task"
                @toggle-complete="toggleTaskComplete"
                @edit="startEditTask"
                @schedule="startScheduleTask"
                @view-schedule="viewSchedule"
                @delete="handleDeleteTask"
              />
            </section>
          </div>
        </component>
      </div>
    </template>

    <!-- 新增任务弹窗 -->
    <AdaptiveModal
      :open="addTaskModalOpen"
      title="新增任务"
      max-width-class="sm:max-w-sm"
      @update:open="(open) => { if (!open && !addingTask) cancelAddTask() }"
    >
      <div class="space-y-2 py-1">
        <label for="new-task-title" class="text-sm font-medium text-slate-700">任务标题</label>
        <Input
          id="new-task-title"
          ref="newTaskInput"
          v-model="newTaskTitle"
          placeholder="输入任务标题..."
          class="h-10"
          :disabled="addingTask"
          @keyup.enter="createTask"
          @keyup.esc="cancelAddTask"
        />
      </div>
      <template #footer>
        <Button variant="outline" class="h-10" :disabled="addingTask" @click="cancelAddTask">取消</Button>
        <Button
          class="h-10"
          :disabled="addingTask || !newTaskTitle.trim()"
          @click="createTask"
        >
          {{ addingTask ? '添加中...' : '添加' }}
        </Button>
      </template>
    </AdaptiveModal>

    <!-- 编辑任务标题弹窗 -->
    <AdaptiveModal
      :open="Boolean(editingTask)"
      title="编辑任务标题"
      max-width-class="sm:max-w-sm"
      @update:open="(open) => { if (!open) cancelEditTask() }"
    >
      <div class="space-y-2 py-1">
        <label for="edit-task-title" class="text-sm font-medium text-slate-700">任务标题</label>
        <Input
          id="edit-task-title"
          v-model="editTaskTitle"
          placeholder="输入任务标题..."
          class="h-10"
          :disabled="updatingTask"
          @keyup.enter="updateExistingTask"
          @keyup.esc="cancelEditTask"
        />
      </div>
      <template #footer>
        <Button variant="outline" class="h-10" @click="cancelEditTask">取消</Button>
        <Button class="h-10" :disabled="updatingTask" @click="updateExistingTask">
          {{ updatingTask ? '保存中...' : '保存' }}
        </Button>
      </template>
    </AdaptiveModal>

    <!-- 安排日程弹窗（替代双层嵌套 Popover） -->
    <AdaptiveModal
      :open="Boolean(schedulingTask)"
      :title="schedulingTask ? `安排日程：${schedulingTask.title}` : '安排日程'"
      max-width-class="sm:max-w-sm"
      @update:open="(open) => { if (!open) cancelScheduleTask() }"
    >
      <div class="space-y-4 py-1">
        <!-- 快捷日期 -->
        <div class="space-y-2">
          <div class="text-sm font-medium text-slate-700">快捷选择</div>
          <div class="grid grid-cols-4 gap-2">
            <Button type="button" variant="outline" size="sm" class="h-9 text-xs" @click="selectQuickDate(0)">
              今天
            </Button>
            <Button type="button" variant="outline" size="sm" class="h-9 text-xs" @click="selectQuickDate(1)">
              明天
            </Button>
            <Button type="button" variant="outline" size="sm" class="h-9 text-xs" @click="selectQuickDate(7)">
              下周
            </Button>
            <Button type="button" variant="outline" size="sm" class="h-9 text-xs" @click="selectQuickDate(30)">
              下月
            </Button>
          </div>
        </div>

        <!-- 日期显示与内联日历 -->
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-sm font-medium text-slate-700">选择日期</span>
            <span class="text-xs text-slate-500">
              {{ scheduleDate ? formatScheduleDate(scheduleDate) : '未选择' }}
            </span>
          </div>
          <div class="rounded-lg border border-slate-200 p-2 flex justify-center bg-slate-50/40">
            <Calendar v-model="scheduleDate" v-bind="chineseLocale" />
          </div>
        </div>

        <!-- 时间选择 -->
        <div class="space-y-2">
          <label class="text-sm font-medium text-slate-700">选择时间</label>
          <Select v-model="scheduleTime">
            <SelectTrigger class="w-full h-10">
              <SelectValue placeholder="选择时间..." />
            </SelectTrigger>
            <SelectContent class="max-h-[220px] overflow-y-auto">
              <SelectItem v-for="time in timeOptions" :key="time" :value="time">
                {{ time }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <template #footer>
        <Button variant="outline" class="h-10" @click="cancelScheduleTask">取消</Button>
        <Button
          class="h-10"
          :disabled="!scheduleDate || !scheduleTime || submittingSchedule"
          @click="submitSchedule"
        >
          {{ submittingSchedule ? '提交中...' : '确认安排' }}
        </Button>
      </template>
    </AdaptiveModal>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { CalendarDate } from '@internationalized/date'
import { ChevronLeft, ListTodo, Plus } from 'lucide-vue-next'
import { toast } from 'vue-sonner'

import AdaptiveModal from '@/components/custom/AdaptiveModal.vue'
import ProgressBar from '@/components/custom/ProgressBar.vue'
import TaskRow from '@/components/custom/TaskRow.vue'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { formatDate } from '@/utils/index'
import {
  type Task,
  type Plan,
  type TaskQueryParam,
  getPlan,
  getTaskList,
  addTask,
  updateTask,
  scheduleTask,
  completeTask,
  cancelTask,
  deleteTask,
} from '@/api'

interface Props {
  planId?: number | null
  showBack?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  planId: null,
  showBack: false,
})

const emit = defineEmits<{
  back: []
  planUpdated: []
}>()

const router = useRouter()
const { isDesktop } = useLayoutMode()

const plan = ref<Plan | null>(null)
const planLoading = ref(false)
const planError = ref<string | null>(null)

const awaitTaskList = ref<Task[]>([])
const schedulingTaskList = ref<Task[]>([])
const finishedTaskList = ref<Task[]>([])
const tasksLoading = ref(false)
const tasksError = ref<string | null>(null)

const addTaskModalOpen = ref(false)
const newTaskTitle = ref('')
const addingTask = ref(false)
const newTaskInput = ref<InstanceType<typeof Input> | null>(null)

const editingTask = ref<Task | null>(null)
const editTaskTitle = ref('')
const updatingTask = ref(false)

const schedulingTask = ref<Task | null>(null)
const scheduleDate = ref<CalendarDate>()
const scheduleTime = ref('')
const submittingSchedule = ref(false)

const timeOptions = computed(() => {
  const options: string[] = []
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      options.push(`${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`)
    }
  }
  return options
})

const chineseLocale = {
  locale: 'zh-CN',
  weekStartsOn: 1 as const,
}

const formatScheduleDate = (date: CalendarDate): string => {
  const jsDate = new Date(date.year, date.month - 1, date.day)
  const dateStr = jsDate.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const weekStr = jsDate.toLocaleDateString('zh-CN', { weekday: 'short' })
  return `${dateStr} ${weekStr}`
}

const selectQuickDate = (daysOffset: number) => {
  const targetDate = new Date()
  targetDate.setDate(targetDate.getDate() + daysOffset)
  scheduleDate.value = new CalendarDate(
    targetDate.getFullYear(),
    targetDate.getMonth() + 1,
    targetDate.getDate(),
  )
}

function focusNewTaskInput() {
  setTimeout(() => {
    const el = newTaskInput.value?.$el as HTMLElement | undefined
    const inputElement = el?.querySelector('input') || (el instanceof HTMLInputElement ? el : null)
    inputElement?.focus()
  }, 80)
}

const getNextAvailableTime = (): string => {
  const now = new Date()
  let nextHour = now.getHours()
  let nextMinute: number
  if (now.getMinutes() <= 0) {
    nextMinute = 0
  } else if (now.getMinutes() <= 30) {
    nextMinute = 30
  } else {
    nextMinute = 0
    nextHour = (nextHour + 1) % 24
  }
  return `${nextHour.toString().padStart(2, '0')}:${nextMinute.toString().padStart(2, '0')}`
}

const getTodayDate = (): CalendarDate => {
  const now = new Date()
  return new CalendarDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

async function fetchPlanData(planId: number) {
  try {
    planLoading.value = true
    planError.value = null
    const response = await getPlan(planId)
    if (response && response.code === 0 && response.data) {
      plan.value = response.data
    } else {
      planError.value = response?.message || '获取计划数据失败'
    }
  } catch (error) {
    console.error('获取计划数据出错:', error)
    planError.value = '获取计划数据出错'
  } finally {
    planLoading.value = false
  }
}

async function fetchTaskData(planId: number) {
  try {
    tasksLoading.value = true
    tasksError.value = null
    const queryParam: TaskQueryParam = { planId }
    const response = await getTaskList(queryParam)
    if (response && response.code === 0 && response.data) {
      const tasks = response.data
      awaitTaskList.value = tasks.filter((task) => Number(task.status) === 0)
      schedulingTaskList.value = tasks.filter((task) => Number(task.status) === 2)
      finishedTaskList.value = tasks.filter((task) => Number(task.status) === 5 || Number(task.status) === 1)
    } else {
      tasksError.value = response?.message || '获取任务数据失败'
      awaitTaskList.value = []
      schedulingTaskList.value = []
      finishedTaskList.value = []
    }
  } catch (error) {
    console.error('获取任务数据出错:', error)
    tasksError.value = '获取任务数据出错'
    awaitTaskList.value = []
    schedulingTaskList.value = []
    finishedTaskList.value = []
  } finally {
    tasksLoading.value = false
  }
}

async function reloadAll(planId: number) {
  await Promise.all([fetchPlanData(planId), fetchTaskData(planId)])
}

function startAddTask() {
  if (!props.planId) return
  newTaskTitle.value = ''
  addTaskModalOpen.value = true
  focusNewTaskInput()
}

function cancelAddTask() {
  addTaskModalOpen.value = false
  newTaskTitle.value = ''
}

async function createTask() {
  if (!newTaskTitle.value.trim()) {
    toast.error('请输入任务名称')
    return
  }
  if (!props.planId) {
    toast.error('没有选中的计划')
    return
  }

  try {
    addingTask.value = true
    const response = await addTask({
      planId: props.planId,
      title: newTaskTitle.value.trim(),
    })

    if (response && response.code === 0) {
      toast.success('任务创建成功')
      cancelAddTask()
      await fetchTaskData(props.planId)
    } else {
      toast.error('创建任务失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('创建任务出错:', error)
    toast.error('创建任务出错')
  } finally {
    addingTask.value = false
  }
}

async function toggleTaskComplete(task: Task) {
  if (!task.id || !props.planId) return
  const status = Number(task.status ?? 0)
  const isFinished = status === 5 || status === 1

  try {
    const response = isFinished ? await cancelTask(task.id) : await completeTask(task.id)
    if (response && response.code === 0) {
      toast.success(isFinished ? '已恢复为未完成' : '任务已完成')
      await reloadAll(props.planId)
      emit('planUpdated')
    } else {
      toast.error((isFinished ? '取消完成' : '完成任务') + '失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('切换任务状态出错:', error)
    toast.error('更新任务状态出错')
  }
}

async function updateExistingTask() {
  if (!editTaskTitle.value.trim()) {
    toast.error('请输入任务名称')
    return
  }
  if (!editingTask.value?.id) return

  try {
    updatingTask.value = true
    const response = await updateTask({
      id: editingTask.value.id,
      title: editTaskTitle.value.trim(),
    })
    if (response && response.code === 0) {
      toast.success('任务更新成功')
      cancelEditTask()
      if (props.planId) {
        await fetchTaskData(props.planId)
      }
    } else {
      toast.error('更新任务失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('更新任务出错:', error)
    toast.error('更新任务出错')
  } finally {
    updatingTask.value = false
  }
}

function startEditTask(task: Task) {
  editingTask.value = task
  editTaskTitle.value = task.title
}

function cancelEditTask() {
  editingTask.value = null
  editTaskTitle.value = ''
}

function startScheduleTask(task: Task) {
  schedulingTask.value = task
  if (task.scheduleTime) {
    const existing = new Date(task.scheduleTime * 1000)
    scheduleDate.value = new CalendarDate(
      existing.getFullYear(),
      existing.getMonth() + 1,
      existing.getDate(),
    )
    scheduleTime.value = `${existing.getHours().toString().padStart(2, '0')}:${existing.getMinutes().toString().padStart(2, '0')}`
  } else {
    scheduleDate.value = getTodayDate()
    scheduleTime.value = getNextAvailableTime()
  }
}

function cancelScheduleTask() {
  schedulingTask.value = null
  scheduleDate.value = undefined
  scheduleTime.value = ''
}

async function submitSchedule() {
  if (!schedulingTask.value?.id || !scheduleDate.value || !scheduleTime.value) {
    toast.error('请选择日期和时间')
    return
  }

  try {
    submittingSchedule.value = true
    const [hourStr, minuteStr] = scheduleTime.value.split(':')
    const jsDate = new Date(
      scheduleDate.value.year,
      scheduleDate.value.month - 1,
      scheduleDate.value.day,
      parseInt(hourStr, 10),
      parseInt(minuteStr, 10),
      0,
      0,
    )
    const scheduleTimeStamp = Math.floor(jsDate.getTime() / 1000)

    const response = await scheduleTask({
      id: schedulingTask.value.id,
      title: schedulingTask.value.title,
      scheduleTime: scheduleTimeStamp,
    })

    if (response && response.code === 0) {
      toast.success('任务日程安排成功')
      cancelScheduleTask()
      if (props.planId) {
        await fetchTaskData(props.planId)
      }
    } else {
      toast.error('安排任务日程失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('安排任务日程出错:', error)
    toast.error('安排任务日程出错')
  } finally {
    submittingSchedule.value = false
  }
}

async function handleDeleteTask(task: Task) {
  if (!task.id || !props.planId) return
  if (!confirm(`确定要删除任务「${task.title}」吗？`)) return

  try {
    const response = await deleteTask(task.id)
    if (response && response.code === 0) {
      toast.success('任务已删除')
      await reloadAll(props.planId)
      emit('planUpdated')
    } else {
      toast.error('删除任务失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('删除任务出错:', error)
    toast.error('删除任务出错')
  }
}

function viewSchedule(task: Task) {
  if (!task.scheduleTime || !task.id) {
    toast.error('该任务尚未安排日程或缺少任务ID')
    return
  }
  const day = new Date(task.scheduleTime * 1000)
  day.setHours(0, 0, 0, 0)
  const dayStartSeconds = Math.floor(day.getTime() / 1000)

  router.push({
    name: 'ScheduleMode',
    params: { taskId: String(task.id) },
    query: { date: String(dayStartSeconds) },
  })
}

watch(
  () => props.planId,
  async (newPlanId) => {
    if (newPlanId) {
      await reloadAll(newPlanId)
    } else {
      plan.value = null
      awaitTaskList.value = []
      schedulingTaskList.value = []
      finishedTaskList.value = []
    }
  },
  { immediate: true },
)
</script>
