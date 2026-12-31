<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CalendarDate } from '@internationalized/date'
import { toast } from 'vue-sonner'
import AdaptiveModal from '@/components/custom/AdaptiveModal.vue'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CHINESE_CALENDAR_LOCALE } from '@/constants/ui'
import { scheduleTask, type Task } from '@/api'

interface Props {
  task: Task | null
  titlePrefix?: string
}

const props = withDefaults(defineProps<Props>(), {
  titlePrefix: '安排日程',
})

const emit = defineEmits<{
  close: []
  scheduled: [payload: { taskId: number; scheduleTime: number }]
}>()

const scheduleDate = ref<CalendarDate>()
const scheduleTime = ref('')
const submitting = ref(false)

const modalTitle = computed(() => {
  return props.task ? `${props.titlePrefix}：${props.task.title}` : props.titlePrefix
})

const timeOptions = computed(() => {
  const options: string[] = []
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      options.push(`${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`)
    }
  }
  if (scheduleTime.value && !options.includes(scheduleTime.value)) {
    options.push(scheduleTime.value)
    options.sort()
  }
  return options
})

function getTodayDate(): CalendarDate {
  const now = new Date()
  return new CalendarDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

function getNextAvailableTime(): string {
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

function formatScheduleDate(date: CalendarDate): string {
  const jsDate = new Date(date.year, date.month - 1, date.day)
  const dateStr = jsDate.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const weekStr = jsDate.toLocaleDateString('zh-CN', { weekday: 'short' })
  return `${dateStr} ${weekStr}`
}

function selectQuickDate(daysOffset: number) {
  const targetDate = new Date()
  targetDate.setDate(targetDate.getDate() + daysOffset)
  scheduleDate.value = new CalendarDate(
    targetDate.getFullYear(),
    targetDate.getMonth() + 1,
    targetDate.getDate(),
  )
}

watch(
  () => props.task,
  (nextTask) => {
    if (!nextTask) {
      scheduleDate.value = undefined
      scheduleTime.value = ''
      return
    }
    if (nextTask.scheduleTime) {
      const existing = new Date(nextTask.scheduleTime * 1000)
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
  },
  { immediate: true },
)

function handleOpenChange(open: boolean) {
  if (!open && !submitting.value) {
    emit('close')
  }
}

async function submitSchedule() {
  if (!props.task?.id || !scheduleDate.value || !scheduleTime.value) {
    toast.error('请选择日期和时间')
    return
  }

  try {
    submitting.value = true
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
      id: props.task.id,
      title: props.task.title,
      scheduleTime: scheduleTimeStamp,
    })

    if (response && response.code === 0) {
      const month = String(scheduleDate.value.month).padStart(2, '0')
      const day = String(scheduleDate.value.day).padStart(2, '0')
      toast.success(`已安排至 ${month}-${day} ${scheduleTime.value}`)
      emit('scheduled', { taskId: props.task.id, scheduleTime: scheduleTimeStamp })
      emit('close')
    } else {
      toast.error('安排任务日程失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('安排任务日程出错:', error)
    toast.error('安排任务日程出错')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AdaptiveModal
    :open="Boolean(props.task)"
    :title="modalTitle"
    max-width-class="sm:max-w-sm"
    @update:open="handleOpenChange"
  >
    <div class="space-y-4 py-1">
      <!-- 快捷日期 -->
      <div class="space-y-2">
        <Label>快捷选择</Label>
        <div class="grid grid-cols-4 gap-2">
          <Button type="button" variant="outline" size="sm" class="h-9 text-xs cursor-pointer" @click="selectQuickDate(0)">
            今天
          </Button>
          <Button type="button" variant="outline" size="sm" class="h-9 text-xs cursor-pointer" @click="selectQuickDate(1)">
            明天
          </Button>
          <Button type="button" variant="outline" size="sm" class="h-9 text-xs cursor-pointer" @click="selectQuickDate(7)">
            下周
          </Button>
          <Button type="button" variant="outline" size="sm" class="h-9 text-xs cursor-pointer" @click="selectQuickDate(30)">
            下月
          </Button>
        </div>
      </div>

      <!-- 日期显示与内联日历 -->
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <Label>选择日期</Label>
          <span class="text-xs text-muted-foreground tabular-nums">
            {{ scheduleDate ? formatScheduleDate(scheduleDate) : '未选择' }}
          </span>
        </div>
        <div class="rounded-lg border border-border p-2 flex justify-center bg-subtle/50">
          <Calendar v-model="scheduleDate" v-bind="CHINESE_CALENDAR_LOCALE" />
        </div>
      </div>

      <!-- 时间选择 -->
      <div class="space-y-2">
        <Label>选择时间</Label>
        <Select v-model="scheduleTime">
          <SelectTrigger class="w-full h-10 cursor-pointer">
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
      <Button variant="outline" class="h-10 cursor-pointer" :disabled="submitting" @click="emit('close')">
        取消
      </Button>
      <Button
        class="h-10 cursor-pointer"
        :disabled="!scheduleDate || !scheduleTime || submitting"
        @click="submitSchedule"
      >
        {{ submitting ? '提交中...' : '确认安排' }}
      </Button>
    </template>
  </AdaptiveModal>
</template>
