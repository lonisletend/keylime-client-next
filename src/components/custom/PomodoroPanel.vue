<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Coffee, Pause, PenLine, Play, RotateCcw, Timer, X } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  BREAK_PRESETS,
  FOCUS_PRESETS,
  usePomodoro,
  type PomodoroMode,
} from '@/composables/usePomodoro'

interface Props {
  compact?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  compact: false,
})

const pomodoro = usePomodoro()

const RING_RADIUS = 96
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

const isBreak = computed(() => pomodoro.mode.value === 'break')
const ringOffset = computed(() => RING_CIRCUMFERENCE * (1 - pomodoro.progress.value))

const presets = computed<readonly number[]>(() => {
  return isBreak.value ? BREAK_PRESETS : FOCUS_PRESETS
})

const maxMinutes = computed(() => (isBreak.value ? 60 : 180))

const statusLabel = computed(() => {
  if (pomodoro.isRunning.value) {
    return isBreak.value ? '休息中' : '专注中'
  }
  if (pomodoro.hasActiveSession.value) {
    return '已暂停'
  }
  return isBreak.value ? '准备休息' : '准备专注'
})

const primaryActionLabel = computed(() => {
  if (pomodoro.isRunning.value) return '暂停'
  if (pomodoro.hasActiveSession.value) return '继续'
  return isBreak.value ? '开始休息' : '开始专注'
})

const showCustomInput = ref(false)
const draftMinutes = ref(String(pomodoro.currentDurationMinutes.value))

const isCustomDuration = computed(() => {
  return !presets.value.includes(pomodoro.currentDurationMinutes.value)
})

watch(
  () => pomodoro.mode.value,
  () => {
    showCustomInput.value = false
    draftMinutes.value = String(pomodoro.currentDurationMinutes.value)
  },
)

watch(
  () => pomodoro.currentDurationMinutes.value,
  (val) => {
    draftMinutes.value = String(val)
  },
)

function switchMode(nextMode: PomodoroMode) {
  if (pomodoro.mode.value === nextMode) return
  pomodoro.setMode(nextMode)
}

function selectPreset(minutes: number) {
  showCustomInput.value = false
  pomodoro.setMinutes(minutes)
}

function toggleCustomInput() {
  showCustomInput.value = !showCustomInput.value
  if (showCustomInput.value) {
    draftMinutes.value = String(pomodoro.currentDurationMinutes.value)
  }
}

function applyCustomMinutes() {
  const num = Number(draftMinutes.value)
  if (!Number.isFinite(num) || num <= 0) return
  pomodoro.setMinutes(num)
  showCustomInput.value = false
}
</script>

<template>
  <div :class="props.compact ? 'space-y-4' : 'space-y-6'">
    <!-- 模式切换 -->
    <div class="grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1">
      <button
        type="button"
        class="flex items-center justify-center gap-1.5 h-9 rounded-md text-xs sm:text-sm font-medium transition-all cursor-pointer"
        :class="
          !isBreak
            ? 'bg-background text-brand shadow-xs'
            : 'text-muted-foreground hover:text-foreground'
        "
        @click="switchMode('focus')"
      >
        <Timer class="h-4 w-4 shrink-0" />
        <span>专注</span>
      </button>
      <button
        type="button"
        class="flex items-center justify-center gap-1.5 h-9 rounded-md text-xs sm:text-sm font-medium transition-all cursor-pointer"
        :class="
          isBreak
            ? 'bg-background text-sky-600 dark:text-sky-400 shadow-xs'
            : 'text-muted-foreground hover:text-foreground'
        "
        @click="switchMode('break')"
      >
        <Coffee class="h-4 w-4 shrink-0" />
        <span>休息</span>
      </button>
    </div>

    <!-- 环形进度与倒计时 -->
    <div class="flex justify-center">
      <div
        class="relative flex items-center justify-center"
        :class="props.compact ? 'w-[184px] h-[184px]' : 'w-[224px] h-[224px]'"
      >
        <svg viewBox="0 0 220 220" class="w-full h-full">
          <circle
            cx="110"
            cy="110"
            :r="RING_RADIUS"
            fill="none"
            stroke-width="6"
            class="stroke-border"
          />
          <circle
            cx="110"
            cy="110"
            :r="RING_RADIUS"
            fill="none"
            stroke-width="6"
            stroke-linecap="round"
            transform="rotate(-90 110 110)"
            :stroke-dasharray="RING_CIRCUMFERENCE"
            :stroke-dashoffset="ringOffset"
            class="transition-[stroke-dashoffset] duration-300 ease-linear"
            :class="isBreak ? 'stroke-sky-500 dark:stroke-sky-400' : 'stroke-brand'"
          />
        </svg>

        <div class="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <div
            class="inline-flex items-center gap-1.5 text-xs font-medium mb-1.5"
            :class="isBreak ? 'text-sky-600 dark:text-sky-400' : 'text-brand'"
          >
            <span
              class="h-1.5 w-1.5 rounded-full"
              :class="[
                isBreak ? 'bg-sky-500 dark:bg-sky-400' : 'bg-brand',
                pomodoro.isRunning.value ? 'animate-pulse' : 'opacity-60',
              ]"
            />
            <span>{{ statusLabel }}</span>
          </div>

          <div
            class="font-mono font-bold tabular-nums tracking-tight text-foreground leading-none"
            :class="props.compact ? 'text-4xl' : 'text-5xl'"
          >
            {{ pomodoro.formattedTime.value }}
          </div>

          <div
            v-if="pomodoro.note.value.trim()"
            class="mt-2 text-xs text-muted-foreground max-w-[148px] truncate"
            :title="pomodoro.note.value"
          >
            {{ pomodoro.note.value }}
          </div>
        </div>
      </div>
    </div>

    <!-- 完成后的快捷衔接提示 -->
    <div
      v-if="pomodoro.completedCycle.value"
      class="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs"
      :class="
        pomodoro.completedCycle.value === 'focus'
          ? 'border-emerald-500/25 bg-brand-soft text-foreground'
          : 'border-sky-500/25 bg-sky-50 dark:bg-sky-500/10 text-foreground'
      "
    >
      <div class="min-w-0 flex-1">
        <span class="font-medium">
          {{ pomodoro.completedCycle.value === 'focus' ? '本轮专注完成' : '休息已结束' }}
        </span>
      </div>
      <div class="flex items-center gap-1 flex-shrink-0">
        <Button
          v-if="pomodoro.completedCycle.value === 'focus'"
          size="sm"
          class="h-7 px-2.5 text-xs bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
          @click="pomodoro.setMode('break', true)"
        >
          休息 {{ pomodoro.breakMinutes.value }} 分钟
        </Button>
        <Button
          v-else
          size="sm"
          class="h-7 px-2.5 text-xs cursor-pointer"
          @click="pomodoro.setMode('focus', true)"
        >
          专注 {{ pomodoro.focusMinutes.value }} 分钟
        </Button>
        <Button
          variant="ghost"
          size="icon"
          class="h-7 w-7 text-muted-foreground hover:text-foreground cursor-pointer"
          aria-label="关闭提示"
          @click="pomodoro.dismissCompletedCycle()"
        >
          <X class="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>

    <!-- 主控制按钮 -->
    <div class="flex items-center justify-center gap-2.5">
      <Button
        :variant="pomodoro.isRunning.value ? 'outline' : 'default'"
        class="rounded-full h-11 px-7 cursor-pointer"
        :class="
          pomodoro.isRunning.value
            ? 'border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10'
            : isBreak
              ? 'bg-sky-600 hover:bg-sky-700 text-white'
              : ''
        "
        @click="pomodoro.toggleTimer()"
      >
        <Pause v-if="pomodoro.isRunning.value" class="h-4 w-4 mr-1.5" />
        <Play v-else class="h-4 w-4 mr-1.5" />
        <span>{{ primaryActionLabel }}</span>
      </Button>

      <Button
        variant="outline"
        size="icon"
        class="h-11 w-11 rounded-full cursor-pointer text-muted-foreground hover:text-foreground"
        :disabled="!pomodoro.hasActiveSession.value"
        title="重置"
        aria-label="重置"
        @click="pomodoro.stopTimer()"
      >
        <RotateCcw class="h-4 w-4" />
      </Button>
    </div>

    <!-- 快捷时长预设 + 自定义 -->
    <div class="space-y-2.5">
      <div class="flex flex-wrap items-center justify-center gap-1.5">
        <button
          v-for="preset in presets"
          :key="preset"
          type="button"
          class="h-8 px-3 rounded-lg border text-xs font-medium tabular-nums transition-colors cursor-pointer"
          :class="
            pomodoro.currentDurationMinutes.value === preset && !showCustomInput
              ? isBreak
                ? 'border-sky-500/40 bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                : 'border-emerald-500/40 bg-brand-soft text-brand'
              : 'border-border bg-background text-muted-foreground hover:text-foreground hover:bg-subtle'
          "
          @click="selectPreset(preset)"
        >
          {{ preset }}分
        </button>

        <button
          type="button"
          class="h-8 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
          :class="
            showCustomInput || isCustomDuration
              ? isBreak
                ? 'border-sky-500/40 bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                : 'border-emerald-500/40 bg-brand-soft text-brand'
              : 'border-border bg-background text-muted-foreground hover:text-foreground hover:bg-subtle'
          "
          @click="toggleCustomInput"
        >
          自定义
        </button>
      </div>

      <div v-if="showCustomInput" class="flex items-center gap-2 pt-0.5">
        <Input
          v-model="draftMinutes"
          type="number"
          min="1"
          :max="maxMinutes"
          class="h-9 flex-1 tabular-nums text-sm"
          :placeholder="isBreak ? '5' : '25'"
          @keydown.enter="applyCustomMinutes"
        />
        <span class="text-xs text-muted-foreground flex-shrink-0">分钟</span>
        <Button size="sm" class="h-9 px-3 cursor-pointer" @click="applyCustomMinutes">
          应用
        </Button>
      </div>
    </div>

    <!-- 可选专注主题 -->
    <div class="relative flex items-center">
      <PenLine class="absolute left-3 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
      <Input
        :model-value="pomodoro.note.value"
        type="text"
        maxlength="60"
        placeholder="本次专注主题（可选）"
        class="h-9 pl-8 pr-8 text-xs sm:text-sm bg-subtle/60 border-border-subtle focus-visible:bg-background"
        @update:model-value="pomodoro.setNote(String($event ?? ''))"
      />
      <button
        v-if="pomodoro.note.value"
        type="button"
        class="absolute right-2 h-6 w-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-subtle cursor-pointer"
        aria-label="清除备注"
        @click="pomodoro.setNote('')"
      >
        <X class="h-3.5 w-3.5" />
      </button>
    </div>
  </div>
</template>
