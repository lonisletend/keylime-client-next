<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { Bell, Clock, Repeat, Sparkles, X } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import AdaptiveModal from '@/components/custom/AdaptiveModal.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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

const REPEAT_TYPE_OPTIONS = [
  { value: 1, label: '每天' },
  { value: 2, label: '工作日' },
  { value: 3, label: '每周' },
  { value: 4, label: '每月' },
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

const MONTHLY_QUICK_DAYS = [1, 5, 10, 15, 20, 25, 28]

const GENERATE_CYCLE_OPTIONS = [
  { value: 1, label: '按天' },
  { value: 2, label: '按周（推荐）' },
  { value: 3, label: '按月' },
]

const saving = ref(false)

const form = reactive({
  title: '',
  content: '',
  repeatType: 2,
  repeatInterval: 1,
  weeklyDays: [1, 2, 3, 4, 5] as number[],
  monthlyDays: [1] as number[],
  monthlyLastDay: false,
  scheduleTimeOfDay: '',
  remindEnabled: true,
  generateCycle: 2,
  startDateStr: '',
  endDateStr: '',
})

const isEditing = computed(() => Boolean(props.editingRule?.id))

function todayDateStr(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function intToDateStr(dateInt?: number): string {
  if (!dateInt || dateInt <= 0) return ''
  const s = String(dateInt)
  if (s.length !== 8) return ''
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
}

function dateStrToInt(str: string): number {
  if (!str) return 0
  const digits = str.replace(/-/g, '')
  const num = Number(digits)
  return Number.isFinite(num) && digits.length === 8 ? num : 0
}

function getBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Shanghai'
  } catch {
    return 'Asia/Shanghai'
  }
}

function resetFromProps() {
  const rule = props.editingRule
  if (rule && rule.id) {
    form.title = rule.title || ''
    form.content = rule.content || ''
    form.repeatType = Number(rule.repeatType) || 2
    form.repeatInterval = Math.max(1, Number(rule.repeatInterval) || 1)
    form.scheduleTimeOfDay = rule.scheduleTimeOfDay || ''
    form.remindEnabled = rule.remindEnabled !== 0
    form.generateCycle = Number(rule.generateCycle) || 2
    form.startDateStr = intToDateStr(rule.startDate) || todayDateStr()
    form.endDateStr = intToDateStr(rule.endDate)

    if (form.repeatType === 3) {
      const days = (rule.repeatDays || '')
        .split(',')
        .map((v) => Number(v.trim()))
        .filter((v) => v >= 1 && v <= 7)
      form.weeklyDays = days.length > 0 ? Array.from(new Set(days)).sort((a, b) => a - b) : [1]
      form.monthlyDays = [1]
      form.monthlyLastDay = false
    } else if (form.repeatType === 4) {
      const tokens = (rule.repeatDays || '').split(',').map((v) => v.trim().toUpperCase())
      form.monthlyLastDay = tokens.includes('L')
      const days = tokens
        .filter((t) => t !== 'L' && t !== '')
        .map((t) => Number(t))
        .filter((v) => v >= 1 && v <= 31)
      form.monthlyDays = Array.from(new Set(days)).sort((a, b) => a - b)
      if (form.monthlyDays.length === 0 && !form.monthlyLastDay) {
        form.monthlyDays = [1]
      }
      form.weeklyDays = [1, 2, 3, 4, 5]
    } else {
      form.weeklyDays = [1, 2, 3, 4, 5]
      form.monthlyDays = [1]
      form.monthlyLastDay = false
    }
  } else {
    form.title = ''
    form.content = ''
    form.repeatType = 2
    form.repeatInterval = 1
    form.weeklyDays = [1, 2, 3, 4, 5]
    form.monthlyDays = [1]
    form.monthlyLastDay = false
    form.scheduleTimeOfDay = '09:00'
    form.remindEnabled = true
    form.generateCycle = 2
    form.startDateStr = todayDateStr()
    form.endDateStr = ''
  }
}

watch(
  () => [props.open, props.editingRule] as const,
  ([isOpen]) => {
    if (isOpen) {
      resetFromProps()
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

const monthlyCustomDayInput = ref('')

function addCustomMonthlyDay() {
  const num = Number(monthlyCustomDayInput.value.trim())
  if (!Number.isInteger(num) || num < 1 || num > 31) {
    toast.error('请输入 1~31 之间的日期')
    return
  }
  if (!form.monthlyDays.includes(num)) {
    form.monthlyDays = [...form.monthlyDays, num].sort((a, b) => a - b)
  }
  monthlyCustomDayInput.value = ''
}

const serializedRepeatDays = computed(() => {
  if (form.repeatType === 3) {
    return form.weeklyDays.join(',')
  }
  if (form.repeatType === 4) {
    const parts = form.monthlyDays.map(String)
    if (form.monthlyLastDay) parts.push('L')
    return parts.join(',')
  }
  return ''
})

const previewText = computed(() => {
  const interval = Math.max(1, Number(form.repeatInterval) || 1)
  let freqDesc = ''
  if (form.repeatType === 1) {
    freqDesc = interval === 1 ? '每天' : `每 ${interval} 天`
  } else if (form.repeatType === 2) {
    freqDesc = '每个工作日（周一至周五）'
  } else if (form.repeatType === 3) {
    const labels = form.weeklyDays
      .map((d) => WEEKDAY_OPTIONS.find((opt) => opt.value === d)?.label || '')
      .filter(Boolean)
      .map((l) => `周${l}`)
      .join('、')
    freqDesc = interval === 1 ? `每${labels}` : `每 ${interval} 周的${labels}`
  } else if (form.repeatType === 4) {
    const parts = form.monthlyDays.map((d) => `${d}号`)
    if (form.monthlyLastDay) parts.push('月末')
    freqDesc = interval === 1 ? `每月 ${parts.join('、')}` : `每 ${interval} 个月的 ${parts.join('、')}`
  }

  const timeDesc = form.scheduleTimeOfDay
    ? `${form.scheduleTimeOfDay} 排入日程${form.remindEnabled ? '（开启推送提醒）' : '（不提醒）'}`
    : '生成为未完成待办'

  const cycleDesc =
    form.generateCycle === 1
      ? '每天自动生成当日任务'
      : form.generateCycle === 3
        ? '每月自动生成本月任务'
        : '每周自动生成本周任务'

  return `${freqDesc}${form.scheduleTimeOfDay ? ' ' : '，'}${timeDesc}；${cycleDesc}。`
})

function closeModal() {
  if (saving.value) return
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
  const startDate = dateStrToInt(form.startDateStr)
  const endDate = dateStrToInt(form.endDateStr)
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
          placeholder="例如：上班打卡"
          class="h-10"
          :disabled="saving"
        />
        <p class="text-[11px] text-muted-foreground">
          生成的实例将自动附带日期后缀，如「{{ form.title.trim() || '上班打卡' }} (12-28)」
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
        <div class="grid grid-cols-4 gap-1 rounded-lg bg-subtle p-1">
          <button
            v-for="opt in REPEAT_TYPE_OPTIONS"
            :key="opt.value"
            type="button"
            class="h-8 rounded-md text-xs font-medium transition-all cursor-pointer"
            :class="
              form.repeatType === opt.value
                ? 'bg-background text-brand shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            "
            @click="form.repeatType = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>

        <!-- 周期步长（每天/每周/每月） -->
        <div v-if="form.repeatType !== 2" class="flex items-center gap-2 text-xs text-muted-foreground pt-0.5">
          <span>每</span>
          <Input
            v-model.number="form.repeatInterval"
            type="number"
            min="1"
            max="365"
            class="h-8 w-16 text-center tabular-nums"
          />
          <span>{{ form.repeatType === 1 ? '天执行一次' : form.repeatType === 3 ? '周' : '个月' }}</span>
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

        <!-- 每月日期 -->
        <div v-if="form.repeatType === 4" class="space-y-2 pt-1">
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="d in MONTHLY_QUICK_DAYS"
              :key="d"
              type="button"
              class="h-8 px-2.5 rounded-lg border text-xs font-medium tabular-nums transition-colors cursor-pointer"
              :class="
                form.monthlyDays.includes(d)
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              "
              @click="toggleMonthlyDay(d)"
            >
              {{ d }}号
            </button>
            <button
              type="button"
              class="h-8 px-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
              :class="
                form.monthlyLastDay
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              "
              @click="toggleMonthlyLastDay"
            >
              月末
            </button>
          </div>

          <div class="flex items-center gap-2">
            <Input
              v-model="monthlyCustomDayInput"
              type="number"
              min="1"
              max="31"
              placeholder="添加其他日期 (1-31)"
              class="h-8 text-xs flex-1 tabular-nums"
              @keyup.enter="addCustomMonthlyDay"
            />
            <Button type="button" variant="outline" size="sm" class="h-8 px-2.5 text-xs cursor-pointer" @click="addCustomMonthlyDay">
              添加
            </Button>
          </div>

          <div v-if="form.monthlyDays.length > 0 || form.monthlyLastDay" class="text-[11px] text-muted-foreground tabular-nums">
            已选：
            {{
              [...form.monthlyDays.map((d) => `${d}号`), ...(form.monthlyLastDay ? ['月末'] : [])].join('、')
            }}
          </div>
        </div>
      </div>

      <!-- 日程时间与提醒 -->
      <div class="space-y-2">
        <Label for="recurring-time">日程时间（可选）</Label>
        <div class="flex items-center gap-2">
          <div class="relative flex-1 flex items-center">
            <Clock class="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
            <input
              id="recurring-time"
              v-model="form.scheduleTimeOfDay"
              type="time"
              class="h-10 w-full rounded-md border border-input bg-transparent pl-9 pr-3 text-sm tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <Button
            v-if="form.scheduleTimeOfDay"
            type="button"
            variant="ghost"
            size="icon"
            class="h-10 w-10 text-muted-foreground hover:text-foreground cursor-pointer"
            title="清空时间（仅生成待办）"
            @click="form.scheduleTimeOfDay = ''"
          >
            <X class="h-4 w-4" />
          </Button>
        </div>
        <div
          v-if="form.scheduleTimeOfDay"
          class="flex items-center justify-between rounded-lg border border-border bg-subtle/50 px-3 py-2"
        >
          <span class="flex items-center gap-2 text-xs text-foreground">
            <Bell class="h-3.5 w-3.5 text-brand" />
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
        <Label>创建周期（何时预生成实例）</Label>
        <div class="grid grid-cols-3 gap-1 rounded-lg bg-subtle p-1">
          <button
            v-for="opt in GENERATE_CYCLE_OPTIONS"
            :key="opt.value"
            type="button"
            class="h-8 rounded-md text-xs font-medium transition-all cursor-pointer"
            :class="
              form.generateCycle === opt.value
                ? 'bg-background text-brand shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            "
            @click="form.generateCycle = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <!-- 起止日期 -->
      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1.5">
          <Label for="recurring-start">开始日期</Label>
          <input
            id="recurring-start"
            v-model="form.startDateStr"
            type="date"
            class="h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div class="space-y-1.5">
          <Label for="recurring-end">结束日期（留空永久）</Label>
          <input
            id="recurring-end"
            v-model="form.endDateStr"
            type="date"
            class="h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      <!-- 规则预览 -->
      <div class="flex items-start gap-2 rounded-lg border border-emerald-500/25 bg-brand-soft px-3 py-2.5 text-xs leading-relaxed text-foreground">
        <Sparkles class="h-4 w-4 text-brand flex-shrink-0 mt-0.5" />
        <span>{{ previewText }}</span>
      </div>
    </div>

    <template #footer>
      <Button variant="outline" class="h-10" :disabled="saving" @click="closeModal">
        取消
      </Button>
      <Button class="h-10" :disabled="saving" @click="handleSubmit">
        <Repeat class="h-4 w-4 mr-1.5" />
        {{ saving ? '保存中...' : isEditing ? '保存修改' : '创建并生成' }}
      </Button>
    </template>
  </AdaptiveModal>
</template>
