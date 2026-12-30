<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { CalendarDate, type DateValue } from '@internationalized/date'
import { Bell, Calendar as CalendarIcon, Clock, Repeat, Sparkles, X } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import AdaptiveModal from '@/components/custom/AdaptiveModal.vue'
import { Button } from '@/components/ui/button'
import { Calendar as CalendarComponent } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  NumberField,
  NumberFieldContent,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
} from '@/components/ui/number-field'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { CHINESE_CALENDAR_LOCALE } from '@/constants/ui'
import {
  LUNAR_DAY_LABELS,
  LUNAR_MONTH_LABELS,
  formatMonthlyDayToken,
  formatYearlyDateToken,
  getSolarMonthMaxDays,
} from '@/constants/recurring'
import {
  addRecurringTask,
  updateRecurringTask,
  type RecurringTask,
} from '@/api'

interface Props {
  open: boolean
  planId: number
  editingRule?: RecurringTask | null
}

const props = withDefaults(defineProps<Props>(), {
  editingRule: null,
})

const emit = defineEmits<{
  'update:open': [value: boolean]
  saved: []
}>()

const { isDesktop } = useLayoutMode()

const REPEAT_TYPE_OPTIONS = [
  { value: 1, label: '每天' },
  { value: 2, label: '工作日' },
  { value: 3, label: '每周' },
  { value: 4, label: '每月' },
  { value: 5, label: '每年' },
]

const CALENDAR_TYPE_OPTIONS = [
  { value: 0, label: '公历' },
  { value: 1, label: '农历' },
]

const WEEKDAY_OPTIONS = [
  { value: 1, label: '一' },
  { value: 2, label: '二' },
  { value: 3, label: '三' },
  { value: 4, label: '四' },
  { value: 5, label: '五' },
  { value: 6, label: '六' },
  { value: 7, label: '日' },
]

const SOLAR_MONTHLY_DAYS = Array.from({ length: 31 }, (_, i) => i + 1)
const LUNAR_MONTHLY_DAYS = Array.from({ length: 30 }, (_, i) => i + 1)
const MONTH_NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1)

const GENERATE_CYCLE_OPTIONS = [
  { value: 1, label: '按天' },
  { value: 2, label: '按周' },
  { value: 3, label: '按月' },
  { value: 4, label: '按年' },
]

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'))
const BASE_MINUTE_OPTIONS = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

const saving = ref(false)
const scheduleHour = ref('')
const scheduleMinute = ref('')
const startDateValue = ref<DateValue>()
const endDateValue = ref<DateValue>()
const desktopStartPopoverOpen = ref(false)
const desktopEndPopoverOpen = ref(false)
const mobileOpenDatePicker = ref<'start' | 'end' | null>(null)
const userTouchedGenerateCycle = ref(false)

const form = reactive({
  title: '',
  content: '',
  repeatType: 2,
  repeatInterval: 1,
  calendarType: 0, // 0-公历 1-农历
  workdayCnLegal: true, // true=1 中国法定工作日（含调休），false=0 仅周一至周五
  weeklyDays: [1, 2, 3, 4, 5] as number[],
  monthlyDays: [1] as number[],
  monthlyLastDay: false,
  yearlyMonth: 1,
  yearlyDay: '1', // '1'~'31' or 'L'
  scheduleTimeOfDay: '',
  remindEnabled: true,
  generateCycle: 2,
})

const isEditing = computed(() => Boolean(props.editingRule?.id))
const isLunar = computed(() => form.calendarType === 1)

const activeMonthlyDaysGrid = computed(() => (isLunar.value ? LUNAR_MONTHLY_DAYS : SOLAR_MONTHLY_DAYS))

const yearlyDayOptions = computed(() => {
  if (isLunar.value) {
    const items = Array.from({ length: 30 }, (_, i) => ({
      value: String(i + 1),
      label: LUNAR_DAY_LABELS[i + 1],
    }))
    items.push({ value: 'L', label: '月末（廿九/三十）' })
    return items
  }
  const maxDay = getSolarMonthMaxDays(form.yearlyMonth)
  return Array.from({ length: maxDay }, (_, i) => ({
    value: String(i + 1),
    label: `${i + 1} 日`,
  }))
})

const minuteOptions = computed(() => {
  if (scheduleMinute.value && !BASE_MINUTE_OPTIONS.includes(scheduleMinute.value)) {
    return [...BASE_MINUTE_OPTIONS, scheduleMinute.value].sort()
  }
  return BASE_MINUTE_OPTIONS
})

function todayDateValue(): CalendarDate {
  const now = new Date()
  return new CalendarDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

function intToDateValue(dateInt?: number): CalendarDate | undefined {
  if (!dateInt || dateInt <= 0) return undefined
  const s = String(dateInt)
  if (s.length !== 8) return undefined
  const y = Number(s.slice(0, 4))
  const m = Number(s.slice(4, 6))
  const d = Number(s.slice(6, 8))
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return undefined
  return new CalendarDate(y, m, d)
}

function dateValueToInt(val: DateValue | undefined): number {
  if (!val) return 0
  return val.year * 10000 + val.month * 100 + val.day
}

function formatDateValueDisplay(val: DateValue | undefined): string {
  if (!val) return ''
  const m = String(val.month).padStart(2, '0')
  const d = String(val.day).padStart(2, '0')
  return `${val.year}-${m}-${d}`
}

function getBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Shanghai'
  } catch {
    return 'Asia/Shanghai'
  }
}

function syncScheduleTimeString() {
  if (scheduleHour.value && scheduleMinute.value) {
    form.scheduleTimeOfDay = `${scheduleHour.value}:${scheduleMinute.value}`
  } else {
    form.scheduleTimeOfDay = ''
  }
}

function applyScheduleTimeFromString(timeStr?: string) {
  const raw = (timeStr || '').trim()
  if (/^\d{2}:\d{2}$/.test(raw)) {
    const [h, m] = raw.split(':')
    scheduleHour.value = h
    scheduleMinute.value = m
    form.scheduleTimeOfDay = raw
  } else {
    scheduleHour.value = ''
    scheduleMinute.value = ''
    form.scheduleTimeOfDay = ''
  }
}

function handleHourChange(val: unknown) {
  const h = val ? String(val) : ''
  scheduleHour.value = h
  if (h && !scheduleMinute.value) {
    scheduleMinute.value = '00'
  }
  syncScheduleTimeString()
}

function handleMinuteChange(val: unknown) {
  const m = val ? String(val) : ''
  scheduleMinute.value = m
  if (m && !scheduleHour.value) {
    scheduleHour.value = '09'
  }
  syncScheduleTimeString()
}

function clearScheduleTime() {
  scheduleHour.value = ''
  scheduleMinute.value = ''
  form.scheduleTimeOfDay = ''
}

function updateStartDate(val: DateValue | undefined) {
  if (val) {
    startDateValue.value = val
  }
}

function updateEndDate(val: DateValue | undefined) {
  endDateValue.value = val
}

function clearEndDate() {
  endDateValue.value = undefined
  desktopEndPopoverOpen.value = false
  if (mobileOpenDatePicker.value === 'end') {
    mobileOpenDatePicker.value = null
  }
}

function resetPickers() {
  desktopStartPopoverOpen.value = false
  desktopEndPopoverOpen.value = false
  mobileOpenDatePicker.value = null
}

function clampYearlyDay() {
  if (isLunar.value) {
    if (form.yearlyDay !== 'L') {
      const num = Number(form.yearlyDay)
      if (!Number.isInteger(num) || num < 1) {
        form.yearlyDay = '1'
      } else if (num > 30) {
        form.yearlyDay = '30'
      }
    }
  } else {
    const maxDay = getSolarMonthMaxDays(form.yearlyMonth)
    if (form.yearlyDay === 'L') {
      form.yearlyDay = String(maxDay)
    } else {
      const num = Number(form.yearlyDay)
      if (!Number.isInteger(num) || num < 1) {
        form.yearlyDay = '1'
      } else if (num > maxDay) {
        form.yearlyDay = String(maxDay)
      }
    }
  }
}

function handleRepeatTypeSelect(nextType: number) {
  form.repeatType = nextType
  if (nextType !== 4 && nextType !== 5) {
    form.calendarType = 0
  }
  if (!isEditing.value && !userTouchedGenerateCycle.value) {
    if (nextType === 5) {
      form.generateCycle = 4
    } else if (nextType === 4) {
      form.generateCycle = 3
    } else {
      form.generateCycle = 2
    }
  }
}

function handleCalendarTypeSelect(nextCal: number) {
  form.calendarType = nextCal
  if (nextCal === 1 && form.repeatType === 4) {
    const filtered = form.monthlyDays.filter((d) => d <= 30)
    if (filtered.length === 0 && !form.monthlyLastDay) {
      form.monthlyDays = [30]
    } else {
      form.monthlyDays = filtered
    }
  }
  if (form.repeatType === 5) {
    clampYearlyDay()
  }
}

function handleYearlyMonthChange(val: unknown) {
  const m = Number(val)
  if (Number.isInteger(m) && m >= 1 && m <= 12) {
    form.yearlyMonth = m
    clampYearlyDay()
  }
}

function handleYearlyDayChange(val: unknown) {
  if (val === 'L') {
    form.yearlyDay = 'L'
    return
  }
  const d = Number(val)
  if (Number.isInteger(d) && d >= 1) {
    form.yearlyDay = String(d)
    clampYearlyDay()
  }
}

function handleGenerateCycleSelect(val: number) {
  userTouchedGenerateCycle.value = true
  form.generateCycle = val
}

function resetFromProps() {
  resetPickers()
  userTouchedGenerateCycle.value = false
  const today = todayDateValue()
  const rule = props.editingRule
  if (rule && rule.id) {
    form.title = rule.title || ''
    form.content = rule.content || ''
    form.repeatType = Number(rule.repeatType) || 2
    form.repeatInterval = Math.max(1, Number(rule.repeatInterval) || 1)
    form.calendarType =
      (form.repeatType === 4 || form.repeatType === 5) && Number(rule.calendarType) === 1 ? 1 : 0
    form.workdayCnLegal = rule.workdayMode !== 0
    applyScheduleTimeFromString(rule.scheduleTimeOfDay)
    form.remindEnabled = rule.remindEnabled !== 0
    form.generateCycle = Number(rule.generateCycle) || 2
    startDateValue.value = intToDateValue(rule.startDate) || today
    endDateValue.value = intToDateValue(rule.endDate)

    form.weeklyDays = [1, 2, 3, 4, 5]
    form.monthlyDays = [1]
    form.monthlyLastDay = false
    form.yearlyMonth = today.month
    form.yearlyDay = String(today.day)

    if (form.repeatType === 3) {
      const days = (rule.repeatDays || '')
        .split(',')
        .map((v) => Number(v.trim()))
        .filter((v) => v >= 1 && v <= 7)
      form.weeklyDays = days.length > 0 ? Array.from(new Set(days)).sort((a, b) => a - b) : [1]
    } else if (form.repeatType === 4) {
      const maxDay = form.calendarType === 1 ? 30 : 31
      const tokens = (rule.repeatDays || '').split(',').map((v) => v.trim().toUpperCase())
      form.monthlyLastDay = tokens.includes('L')
      const days = tokens
        .filter((t) => t !== 'L' && t !== '')
        .map((t) => Number(t))
        .filter((v) => v >= 1 && v <= maxDay)
      form.monthlyDays = Array.from(new Set(days)).sort((a, b) => a - b)
      if (form.monthlyDays.length === 0 && !form.monthlyLastDay) {
        form.monthlyDays = [1]
      }
    } else if (form.repeatType === 5) {
      const firstToken = (rule.repeatDays || '').split(',')[0]?.trim().toUpperCase() || ''
      const md = firstToken.split('-')
      if (md.length === 2) {
        const m = Number(md[0])
        if (Number.isInteger(m) && m >= 1 && m <= 12) {
          form.yearlyMonth = m
        }
        if (md[1] === 'L') {
          form.yearlyDay = 'L'
        } else {
          const d = Number(md[1])
          if (Number.isInteger(d) && d >= 1) {
            form.yearlyDay = String(d)
          }
        }
      }
      clampYearlyDay()
    }
  } else {
    form.title = ''
    form.content = ''
    form.repeatType = 2
    form.repeatInterval = 1
    form.calendarType = 0
    form.workdayCnLegal = true
    form.weeklyDays = [1, 2, 3, 4, 5]
    form.monthlyDays = [1]
    form.monthlyLastDay = false
    form.yearlyMonth = today.month
    form.yearlyDay = String(today.day)
    applyScheduleTimeFromString('09:00')
    form.remindEnabled = true
    form.generateCycle = 2
    startDateValue.value = today
    endDateValue.value = undefined
  }
}

watch(
  () => [props.open, props.editingRule] as const,
  ([isOpen]) => {
    if (isOpen) {
      resetFromProps()
    } else {
      resetPickers()
    }
  },
  { immediate: true },
)

function toggleWeeklyDay(day: number) {
  const idx = form.weeklyDays.indexOf(day)
  if (idx >= 0) {
    if (form.weeklyDays.length === 1) return
    form.weeklyDays = form.weeklyDays.filter((d) => d !== day)
  } else {
    form.weeklyDays = [...form.weeklyDays, day].sort((a, b) => a - b)
  }
}

function toggleMonthlyDay(day: number) {
  const idx = form.monthlyDays.indexOf(day)
  if (idx >= 0) {
    if (form.monthlyDays.length === 1 && !form.monthlyLastDay) return
    form.monthlyDays = form.monthlyDays.filter((d) => d !== day)
  } else {
    form.monthlyDays = [...form.monthlyDays, day].sort((a, b) => a - b)
  }
}

function toggleMonthlyLastDay() {
  if (form.monthlyLastDay && form.monthlyDays.length === 0) return
  form.monthlyLastDay = !form.monthlyLastDay
}

const monthlySelectedSummary = computed(() => {
  const parts = form.monthlyDays.map((d) => formatMonthlyDayToken(String(d), isLunar.value))
  if (form.monthlyLastDay) parts.push('月末')
  return parts.join('、')
})

const serializedYearlyToken = computed(() => {
  const mm = String(form.yearlyMonth).padStart(2, '0')
  if (form.yearlyDay === 'L') return `${mm}-L`
  const dd = String(Number(form.yearlyDay) || 1).padStart(2, '0')
  return `${mm}-${dd}`
})

const serializedRepeatDays = computed(() => {
  if (form.repeatType === 3) {
    return form.weeklyDays.join(',')
  }
  if (form.repeatType === 4) {
    const parts = form.monthlyDays.map(String)
    if (form.monthlyLastDay) parts.push('L')
    return parts.join(',')
  }
  if (form.repeatType === 5) {
    return serializedYearlyToken.value
  }
  return ''
})

const intervalUnitLabel = computed(() => {
  if (form.repeatType === 1) return '天执行一次'
  if (form.repeatType === 3) return '周'
  if (form.repeatType === 4) return isLunar.value ? '个农历月' : '个月'
  if (form.repeatType === 5) return isLunar.value ? '个农历年' : '年'
  return ''
})

const previewText = computed(() => {
  const interval = Math.max(1, Number(form.repeatInterval) || 1)
  let freqDesc = ''
  if (form.repeatType === 1) {
    freqDesc = interval === 1 ? '每天' : `每 ${interval} 天`
  } else if (form.repeatType === 2) {
    freqDesc = form.workdayCnLegal
      ? '每个中国法定工作日（跳过节假日，含调休补班）'
      : '每个工作日（周一至周五）'
  } else if (form.repeatType === 3) {
    const labels = form.weeklyDays
      .map((d) => WEEKDAY_OPTIONS.find((opt) => opt.value === d)?.label || '')
      .filter(Boolean)
      .map((l) => `周${l}`)
      .join('、')
    freqDesc = interval === 1 ? `每${labels}` : `每 ${interval} 周的${labels}`
  } else if (form.repeatType === 4) {
    const calPrefix = isLunar.value ? '农历' : ''
    freqDesc =
      interval === 1
        ? `${calPrefix}每月 ${monthlySelectedSummary.value}`
        : `${calPrefix}每 ${interval} 个月的 ${monthlySelectedSummary.value}`
  } else if (form.repeatType === 5) {
    const calPrefix = isLunar.value ? '农历' : ''
    const dateLabel = formatYearlyDateToken(serializedYearlyToken.value, isLunar.value)
    freqDesc =
      interval === 1
        ? `${calPrefix}每年 ${dateLabel}`
        : `${calPrefix}每 ${interval} 年的 ${dateLabel}`
  }

  const timeDesc = form.scheduleTimeOfDay
    ? `${form.scheduleTimeOfDay} 排入日程${form.remindEnabled ? '（开启推送提醒）' : '（不提醒）'}`
    : '生成为未完成待办'

  const cycleDesc =
    form.generateCycle === 1
      ? '每天自动生成当日任务'
      : form.generateCycle === 3
        ? '每月自动生成本月任务'
        : form.generateCycle === 4
          ? '每年自动生成本年任务'
          : '每周自动生成本周任务'

  return `${freqDesc}${form.scheduleTimeOfDay ? ' ' : '，'}${timeDesc}；${cycleDesc}。`
})

function closeModal() {
  if (saving.value) return
  resetPickers()
  emit('update:open', false)
}

async function handleSubmit() {
  const title = form.title.trim()
  if (!title) {
    toast.error('请输入循环任务标题')
    return
  }
  if (form.repeatType === 3 && form.weeklyDays.length === 0) {
    toast.error('请至少选择一个星期')
    return
  }
  if (form.repeatType === 4 && form.monthlyDays.length === 0 && !form.monthlyLastDay) {
    toast.error('请至少选择一个日期或月末')
    return
  }
  const startDate = dateValueToInt(startDateValue.value)
  const endDate = dateValueToInt(endDateValue.value)
  if (!startDate) {
    toast.error('请选择开始日期')
    return
  }
  if (endDate > 0 && endDate < startDate) {
    toast.error('结束日期不能早于开始日期')
    return
  }

  const payload: RecurringTask = {
    id: props.editingRule?.id,
    planId: props.planId,
    title,
    content: form.content,
    repeatType: form.repeatType,
    repeatInterval: form.repeatType === 2 ? 1 : Math.min(365, Math.max(1, Number(form.repeatInterval) || 1)),
    repeatDays: serializedRepeatDays.value,
    calendarType: form.repeatType === 4 || form.repeatType === 5 ? form.calendarType : 0,
    workdayMode: form.repeatType === 2 ? (form.workdayCnLegal ? 1 : 0) : 0,
    scheduleTimeOfDay: form.scheduleTimeOfDay || '',
    remindEnabled: form.scheduleTimeOfDay && form.remindEnabled ? 1 : 0,
    generateCycle: form.generateCycle,
    timezone: props.editingRule?.timezone || getBrowserTimezone(),
    startDate,
    endDate,
  }

  try {
    saving.value = true
    const response = isEditing.value
      ? await updateRecurringTask(payload)
      : await addRecurringTask(payload)

    if (response && response.code === 0) {
      const count = response.data?.generatedCount ?? 0
      if (count > 0) {
        toast.success(`循环任务已${isEditing.value ? '更新' : '创建'}，已生成 ${count} 条当前周期实例`)
      } else {
        toast.success(`循环任务已${isEditing.value ? '更新' : '创建'}`)
      }
      resetPickers()
      emit('update:open', false)
      emit('saved')
    } else {
      toast.error(response?.message || `${isEditing.value ? '更新' : '创建'}循环任务失败`)
    }
  } catch (error) {
    console.error('保存循环任务失败:', error)
    toast.error(`${isEditing.value ? '更新' : '创建'}循环任务出错`)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AdaptiveModal
    :open="props.open"
    :title="isEditing ? '编辑循环任务' : '新增循环任务'"
    max-width-class="sm:max-w-lg"
    @update:open="(val) => { if (!val) closeModal() }"
  >
    <div class="space-y-4 py-1">
      <!-- 标题 -->
      <div class="space-y-1.5">
        <Label for="recurring-title">任务标题模板</Label>
        <Input
          id="recurring-title"
          v-model="form.title"
          maxlength="128"
          :placeholder="form.repeatType === 5 ? '例如：妈妈生日 / 结婚纪念日' : '例如：上班打卡'"
          class="h-10"
          :disabled="saving"
        />
        <p class="text-[11px] text-muted-foreground">
          生成的实例将自动附带日期后缀，如「{{ form.title.trim() || (form.repeatType === 5 ? '妈妈生日' : '上班打卡') }} ({{ formatDateValueDisplay(startDateValue) || formatDateValueDisplay(todayDateValue()) }})」
        </p>
      </div>

      <!-- 默认内容模板 -->
      <div class="space-y-1.5">
        <Label for="recurring-content">默认内容模板（可选）</Label>
        <Textarea
          id="recurring-content"
          v-model="form.content"
          rows="2"
          placeholder="支持 Markdown，每次生成新实例时自动带入..."
          class="text-base md:text-sm"
          :disabled="saving"
        />
      </div>

      <!-- 任务周期 -->
      <div class="space-y-2">
        <Label>任务周期</Label>
        <div class="grid grid-cols-5 gap-1 rounded-lg bg-subtle p-1">
          <button
            v-for="opt in REPEAT_TYPE_OPTIONS"
            :key="opt.value"
            type="button"
            class="h-9 rounded-md text-xs sm:text-sm font-medium transition-all cursor-pointer"
            :class="
              form.repeatType === opt.value
                ? 'bg-background text-brand shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            "
            @click="handleRepeatTypeSelect(opt.value)"
          >
            {{ opt.label }}
          </button>
        </div>

        <!-- 工作日：中国法定节假日调休开关 -->
        <div
          v-if="form.repeatType === 2"
          class="flex items-center justify-between gap-3 rounded-lg border border-border bg-subtle/50 px-3 py-2.5"
        >
          <div class="space-y-0.5 min-w-0">
            <div class="text-xs font-medium text-foreground">遵循中国法定节假日调休</div>
            <p class="text-[11px] text-muted-foreground leading-snug">
              {{
                form.workdayCnLegal
                  ? '自动跳过春节、国庆等法定节假日，并在调休补班周末生成任务'
                  : '仅按周一至周五生成，忽略法定节假日与补班调休'
              }}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="form.workdayCnLegal"
            class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer"
            :class="form.workdayCnLegal ? 'bg-primary' : 'bg-muted-foreground/30'"
            @click="form.workdayCnLegal = !form.workdayCnLegal"
          >
            <span
              class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
              :class="form.workdayCnLegal ? 'translate-x-4' : 'translate-x-0.5'"
            />
          </button>
        </div>

        <!-- 周期步长（每天/每周/每月/每年） + 历法切换（每月/每年） -->
        <div v-if="form.repeatType !== 2" class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div class="flex items-center gap-2 text-xs text-muted-foreground">
            <span>每</span>
            <NumberField v-model="form.repeatInterval" :min="1" :max="365" class="w-28">
              <NumberFieldContent>
                <NumberFieldDecrement class="p-2 cursor-pointer text-muted-foreground hover:text-foreground" />
                <NumberFieldInput class="h-9 text-center tabular-nums" />
                <NumberFieldIncrement class="p-2 cursor-pointer text-muted-foreground hover:text-foreground" />
              </NumberFieldContent>
            </NumberField>
            <span>{{ intervalUnitLabel }}</span>
          </div>

          <!-- 公历 / 农历 切换（仅每月 / 每年） -->
          <div
            v-if="form.repeatType === 4 || form.repeatType === 5"
            class="inline-flex items-center rounded-lg bg-subtle p-0.5 border border-border-subtle"
          >
            <button
              v-for="cal in CALENDAR_TYPE_OPTIONS"
              :key="cal.value"
              type="button"
              class="h-7 px-3 rounded-md text-xs font-medium transition-all cursor-pointer"
              :class="
                form.calendarType === cal.value
                  ? 'bg-background text-brand shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="handleCalendarTypeSelect(cal.value)"
            >
              {{ cal.label }}
            </button>
          </div>
        </div>

        <!-- 每周多选 -->
        <div v-if="form.repeatType === 3" class="grid grid-cols-7 gap-1.5 pt-1">
          <button
            v-for="day in WEEKDAY_OPTIONS"
            :key="day.value"
            type="button"
            class="h-9 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
            :class="
              form.weeklyDays.includes(day.value)
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            "
            @click="toggleWeeklyDay(day.value)"
          >
            {{ day.label }}
          </button>
        </div>

        <!-- 每月日期网格（公历 1~31 / 农历 初一~三十 + 月末） -->
        <div v-if="form.repeatType === 4" class="rounded-lg border border-border bg-subtle/40 p-2 space-y-2">
          <div class="grid gap-1" :class="isLunar ? 'grid-cols-6' : 'grid-cols-7'">
            <button
              v-for="d in activeMonthlyDaysGrid"
              :key="d"
              type="button"
              class="h-8 sm:h-9 rounded-md border text-xs font-medium tabular-nums transition-colors cursor-pointer"
              :class="
                form.monthlyDays.includes(d)
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-transparent bg-card/80 text-muted-foreground hover:text-foreground hover:border-border'
              "
              @click="toggleMonthlyDay(d)"
            >
              {{ isLunar ? LUNAR_DAY_LABELS[d] : d }}
            </button>
          </div>
          <div class="flex items-center justify-between gap-2 pt-1 border-t border-border-subtle">
            <button
              type="button"
              class="h-8 px-3 rounded-md border text-xs font-medium transition-colors cursor-pointer flex-shrink-0"
              :class="
                form.monthlyLastDay
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              "
              @click="toggleMonthlyLastDay"
            >
              {{ isLunar ? '月末（廿九/三十）' : '月末（最后一天）' }}
            </button>
            <span v-if="monthlySelectedSummary" class="text-[11px] text-muted-foreground truncate tabular-nums">
              已选：{{ monthlySelectedSummary }}
            </span>
          </div>
        </div>

        <!-- 每年日期选择（公历月日 / 农历月日） -->
        <div v-if="form.repeatType === 5" class="rounded-lg border border-border bg-subtle/40 p-3 space-y-2">
          <div class="grid grid-cols-2 gap-2">
            <Select
              :key="`yearly-month-${form.calendarType}`"
              :model-value="String(form.yearlyMonth)"
              @update:model-value="handleYearlyMonthChange"
            >
              <SelectTrigger class="w-full h-10 cursor-pointer">
                <span class="truncate">
                  {{ isLunar ? LUNAR_MONTH_LABELS[form.yearlyMonth] : `${form.yearlyMonth} 月` }}
                </span>
              </SelectTrigger>
              <SelectContent class="max-h-[220px] overflow-y-auto">
                <SelectItem
                  v-for="m in MONTH_NUMBERS"
                  :key="m"
                  :value="String(m)"
                >
                  {{ isLunar ? LUNAR_MONTH_LABELS[m] : `${m} 月` }}
                </SelectItem>
              </SelectContent>
            </Select>

            <Select
              :key="`yearly-day-${form.calendarType}`"
              :model-value="form.yearlyDay"
              @update:model-value="handleYearlyDayChange"
            >
              <SelectTrigger class="w-full h-10 cursor-pointer tabular-nums">
                <span class="truncate">
                  {{
                    form.yearlyDay === 'L'
                      ? '月末（廿九/三十）'
                      : isLunar
                        ? LUNAR_DAY_LABELS[Number(form.yearlyDay)] || `${form.yearlyDay}日`
                        : `${form.yearlyDay} 日`
                  }}
                </span>
              </SelectTrigger>
              <SelectContent class="max-h-[220px] overflow-y-auto">
                <SelectItem
                  v-for="opt in yearlyDayOptions"
                  :key="opt.value"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p v-if="isLunar" class="text-[11px] text-muted-foreground leading-snug">
            按农历自动换算为对应公历日期；遇小月（29天）时「三十」将在廿九触发，闰月年仅在正历月触发一次。
          </p>
          <p
            v-else-if="form.yearlyMonth === 2 && form.yearlyDay === '29'"
            class="text-[11px] text-muted-foreground leading-snug"
          >
            公历 2 月 29 日在非闰年将自动于 2 月 28 日触发。
          </p>
        </div>
      </div>

      <!-- 日程时间与提醒（项目 Select 组件） -->
      <div class="space-y-2">
        <Label>日程时间（可选）</Label>
        <div class="flex items-center gap-2">
          <Select :model-value="scheduleHour || undefined" @update:model-value="handleHourChange">
            <SelectTrigger class="flex-1 h-10 tabular-nums cursor-pointer">
              <div class="flex items-center gap-1.5 min-w-0">
                <Clock class="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <SelectValue placeholder="时" />
              </div>
            </SelectTrigger>
            <SelectContent class="max-h-[220px] overflow-y-auto">
              <SelectItem v-for="h in HOUR_OPTIONS" :key="h" :value="h" class="tabular-nums">
                {{ h }} 时
              </SelectItem>
            </SelectContent>
          </Select>

          <span class="text-sm font-semibold text-muted-foreground select-none">:</span>

          <Select :model-value="scheduleMinute || undefined" @update:model-value="handleMinuteChange">
            <SelectTrigger class="flex-1 h-10 tabular-nums cursor-pointer">
              <SelectValue placeholder="分" />
            </SelectTrigger>
            <SelectContent class="max-h-[220px] overflow-y-auto">
              <SelectItem v-for="m in minuteOptions" :key="m" :value="m" class="tabular-nums">
                {{ m }} 分
              </SelectItem>
            </SelectContent>
          </Select>

          <Button
            v-if="form.scheduleTimeOfDay"
            type="button"
            variant="ghost"
            size="icon"
            class="h-10 w-10 flex-shrink-0 text-muted-foreground hover:text-foreground cursor-pointer"
            title="清空时间（仅生成待办）"
            aria-label="清空日程时间"
            @click="clearScheduleTime"
          >
            <X class="h-4 w-4" />
          </Button>
        </div>

        <p v-if="!form.scheduleTimeOfDay" class="text-[11px] text-muted-foreground">
          不选择时间将仅生成为「未完成」待办，不排入日程。
        </p>

        <div
          v-else
          class="flex items-center justify-between gap-2 rounded-lg border border-border bg-subtle/50 px-3 py-2.5"
        >
          <span class="flex items-center gap-2 text-xs text-foreground">
            <Bell class="h-3.5 w-3.5 text-brand flex-shrink-0" />
            <span>提前推送日程提醒（Web Push）</span>
          </span>
          <button
            type="button"
            role="switch"
            :aria-checked="form.remindEnabled"
            class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer"
            :class="form.remindEnabled ? 'bg-primary' : 'bg-muted-foreground/30'"
            @click="form.remindEnabled = !form.remindEnabled"
          >
            <span
              class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
              :class="form.remindEnabled ? 'translate-x-4' : 'translate-x-0.5'"
            />
          </button>
        </div>
      </div>

      <!-- 创建周期 -->
      <div class="space-y-1.5">
        <Label>
          创建周期
          <span class="text-xs font-normal text-muted-foreground">
            {{ form.repeatType === 5 ? '（年度提醒推荐按月或按年预生成）' : '（推荐按周预生成）' }}
          </span>
        </Label>
        <div class="grid grid-cols-4 gap-1 rounded-lg bg-subtle p-1">
          <button
            v-for="opt in GENERATE_CYCLE_OPTIONS"
            :key="opt.value"
            type="button"
            class="h-9 rounded-md text-xs sm:text-sm font-medium transition-all cursor-pointer"
            :class="
              form.generateCycle === opt.value
                ? 'bg-background text-brand shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            "
            @click="handleGenerateCycleSelect(opt.value)"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <!-- 起止日期（移动端单列 / 桌面双列；项目 Calendar 组件） -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <!-- 开始日期 -->
        <div class="space-y-1.5">
          <Label>开始日期</Label>
          <Popover v-if="isDesktop" v-model:open="desktopStartPopoverOpen">
            <PopoverTrigger as-child>
              <Button
                type="button"
                variant="outline"
                class="w-full h-10 justify-start text-left font-normal tabular-nums cursor-pointer"
                :class="!startDateValue && 'text-muted-foreground'"
              >
                <CalendarIcon class="mr-2 h-4 w-4 text-muted-foreground flex-shrink-0" />
                <span class="truncate">
                  {{ startDateValue ? formatDateValueDisplay(startDateValue) : '请选择开始日期' }}
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent class="w-auto p-0" align="start">
              <CalendarComponent
                :model-value="startDateValue"
                mode="single"
                :initial-focus="true"
                v-bind="CHINESE_CALENDAR_LOCALE"
                @update:model-value="(val) => { updateStartDate(val); desktopStartPopoverOpen = false }"
              />
            </PopoverContent>
          </Popover>

          <template v-else>
            <Button
              type="button"
              variant="outline"
              class="w-full h-10 justify-start text-left font-normal tabular-nums"
              :class="!startDateValue && 'text-muted-foreground'"
              @click="mobileOpenDatePicker = mobileOpenDatePicker === 'start' ? null : 'start'"
            >
              <CalendarIcon class="mr-2 h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span class="truncate">
                {{ startDateValue ? formatDateValueDisplay(startDateValue) : '请选择开始日期' }}
              </span>
            </Button>
            <div
              v-if="mobileOpenDatePicker === 'start'"
              class="rounded-lg border border-border p-2 flex justify-center bg-subtle/60"
            >
              <CalendarComponent
                :model-value="startDateValue"
                mode="single"
                v-bind="CHINESE_CALENDAR_LOCALE"
                @update:model-value="(val) => { updateStartDate(val); mobileOpenDatePicker = null }"
              />
            </div>
          </template>
        </div>

        <!-- 结束日期 -->
        <div class="space-y-1.5">
          <Label>结束日期（可选）</Label>
          <div class="flex items-center gap-1.5">
            <Popover v-if="isDesktop" v-model:open="desktopEndPopoverOpen">
              <PopoverTrigger as-child>
                <Button
                  type="button"
                  variant="outline"
                  class="flex-1 min-w-0 h-10 justify-start text-left font-normal tabular-nums cursor-pointer"
                  :class="!endDateValue && 'text-muted-foreground'"
                >
                  <CalendarIcon class="mr-2 h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <span class="truncate">
                    {{ endDateValue ? formatDateValueDisplay(endDateValue) : '长期有效（留空）' }}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent class="w-auto p-0" align="start">
                <CalendarComponent
                  :model-value="endDateValue"
                  mode="single"
                  :initial-focus="true"
                  v-bind="CHINESE_CALENDAR_LOCALE"
                  @update:model-value="(val) => { updateEndDate(val); desktopEndPopoverOpen = false }"
                />
              </PopoverContent>
            </Popover>

            <Button
              v-else
              type="button"
              variant="outline"
              class="flex-1 min-w-0 h-10 justify-start text-left font-normal tabular-nums"
              :class="!endDateValue && 'text-muted-foreground'"
              @click="mobileOpenDatePicker = mobileOpenDatePicker === 'end' ? null : 'end'"
            >
              <CalendarIcon class="mr-2 h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span class="truncate">
                {{ endDateValue ? formatDateValueDisplay(endDateValue) : '长期有效（留空）' }}
              </span>
            </Button>

            <Button
              v-if="endDateValue"
              type="button"
              variant="ghost"
              size="icon"
              class="h-10 w-10 flex-shrink-0 text-muted-foreground hover:text-foreground cursor-pointer"
              title="清除结束日期（改为长期有效）"
              aria-label="清除结束日期"
              @click="clearEndDate"
            >
              <X class="h-4 w-4" />
            </Button>
          </div>

          <div
            v-if="!isDesktop && mobileOpenDatePicker === 'end'"
            class="rounded-lg border border-border p-2 flex justify-center bg-subtle/60"
          >
            <CalendarComponent
              :model-value="endDateValue"
              mode="single"
              v-bind="CHINESE_CALENDAR_LOCALE"
              @update:model-value="(val) => { updateEndDate(val); mobileOpenDatePicker = null }"
            />
          </div>
        </div>
      </div>

      <!-- 规则预览 -->
      <div class="flex items-start gap-2 rounded-lg border border-emerald-500/25 bg-brand-soft px-3 py-2.5 text-xs leading-relaxed text-foreground">
        <Sparkles class="h-4 w-4 text-brand flex-shrink-0 mt-0.5" />
        <span>{{ previewText }}</span>
      </div>
    </div>

    <template #footer>
      <Button variant="outline" class="h-10 flex-1 sm:flex-initial cursor-pointer" :disabled="saving" @click="closeModal">
        取消
      </Button>
      <Button class="h-10 flex-1 sm:flex-initial cursor-pointer" :disabled="saving" @click="handleSubmit">
        <Repeat class="h-4 w-4 mr-1.5" />
        {{ saving ? '保存中...' : isEditing ? '保存修改' : '创建并生成' }}
      </Button>
    </template>
  </AdaptiveModal>
</template>
