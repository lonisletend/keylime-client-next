<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw, Timer } from 'lucide-vue-next'
import PomodoroPanel from '@/components/custom/PomodoroPanel.vue'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { usePomodoro } from '@/composables/usePomodoro'

interface Props {
  collapsed?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  collapsed: false,
})

const EXPANDED_STORAGE_KEY = 'keylime:pomodoro:sidebar-expanded'

function loadExpandedState(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(EXPANDED_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function saveExpandedState(expanded: boolean) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(EXPANDED_STORAGE_KEY, String(expanded))
  } catch {
    // 忽略隐私模式或存储空间不足导致的异常
  }
}

const pomodoro = usePomodoro()
const { setSidebarCollapsed } = useLayoutMode()
const panelExpanded = ref<boolean>(loadExpandedState())

const isBreak = computed(() => pomodoro.mode.value === 'break')

const statusText = computed(() => {
  if (pomodoro.isRunning.value) {
    return isBreak.value ? '休息中' : '专注中'
  }
  return '已暂停'
})

const progressPercent = computed(() => `${Math.round(pomodoro.progress.value * 100)}%`)

function togglePanel() {
  panelExpanded.value = !panelExpanded.value
  saveExpandedState(panelExpanded.value)
}

function handleCollapsedSidebarClick() {
  panelExpanded.value = true
  saveExpandedState(true)
  setSidebarCollapsed(false)
}
</script>

<template>
  <!-- 窄图标侧边栏模式：点击自动展开侧边栏并展示内嵌番茄钟卡片 -->
  <button
    v-if="props.collapsed"
    type="button"
    class="transition-colors cursor-pointer flex items-center justify-center"
    :class="
      pomodoro.hasActiveSession.value
        ? [
            'w-11 py-1.5 rounded-xl border flex-col gap-0.5',
            isBreak
              ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-500/30 text-sky-600 dark:text-sky-400'
              : 'bg-brand-soft border-emerald-500/30 text-brand',
          ]
        : 'h-10 w-10 rounded-lg hover:bg-subtle text-muted-foreground hover:text-foreground'
    "
    :title="
      pomodoro.hasActiveSession.value
        ? `${statusText} · ${pomodoro.formattedTime.value}（点击展开）`
        : '展开番茄钟'
    "
    :aria-label="
      pomodoro.hasActiveSession.value
        ? `${statusText} ${pomodoro.formattedTime.value}，点击展开番茄钟`
        : '展开番茄钟'
    "
    @click="handleCollapsedSidebarClick"
  >
    <template v-if="pomodoro.hasActiveSession.value">
      <Timer class="w-3.5 h-3.5 flex-shrink-0" :class="pomodoro.isRunning.value ? 'animate-pulse' : ''" />
      <span class="font-mono text-[10px] font-bold tabular-nums leading-none">
        {{ pomodoro.formattedTime.value }}
      </span>
    </template>
    <Timer v-else class="w-4 h-4 flex-shrink-0" />
  </button>

  <!-- 展开侧边栏 · 内嵌展开态 -->
  <div
    v-else-if="panelExpanded"
    data-slot="sidebar-pomodoro-card"
    class="w-full rounded-xl border overflow-hidden transition-colors"
    :class="
      pomodoro.hasActiveSession.value
        ? isBreak
          ? 'bg-sky-50/60 dark:bg-sky-500/10 border-sky-500/25'
          : 'bg-brand-soft/60 border-emerald-500/25'
        : 'bg-subtle/50 border-border-subtle'
    "
  >
    <button
      type="button"
      class="w-full flex items-center justify-between gap-2 px-2.5 py-2 hover:bg-subtle/80 transition-colors cursor-pointer select-none"
      :aria-expanded="true"
      title="收起番茄钟"
      aria-label="收起番茄钟"
      @click="togglePanel"
    >
      <div class="flex items-center gap-1.5 min-w-0">
        <Timer
          class="w-4 h-4 flex-shrink-0"
          :class="isBreak ? 'text-sky-600 dark:text-sky-400' : 'text-brand'"
        />
        <span class="text-xs font-semibold text-foreground truncate">番茄钟</span>
        <span
          v-if="pomodoro.hasActiveSession.value"
          class="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium flex-shrink-0"
          :class="
            isBreak
              ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
              : 'bg-emerald-500/15 text-brand'
          "
        >
          <span
            class="h-1.5 w-1.5 rounded-full"
            :class="[
              isBreak ? 'bg-sky-500 dark:bg-sky-400' : 'bg-brand',
              pomodoro.isRunning.value ? 'animate-pulse' : 'opacity-60',
            ]"
          />
          {{ statusText }}
        </span>
      </div>
      <ChevronDown class="w-4 h-4 text-muted-foreground flex-shrink-0" />
    </button>

    <div class="px-2.5 pb-2.5 pt-1 max-h-[58dvh] overflow-y-auto">
      <PomodoroPanel :compact="true" />
    </div>
  </div>

  <!-- 展开侧边栏 · 折叠态：空闲 -->
  <div
    v-else-if="!pomodoro.hasActiveSession.value"
    role="button"
    tabindex="0"
    :aria-expanded="false"
    data-slot="sidebar-pomodoro-card"
    class="w-full flex items-center justify-between gap-1.5 rounded-xl px-2.5 py-2 hover:bg-subtle transition-colors cursor-pointer select-none"
    @click="togglePanel"
    @keydown.enter.prevent="togglePanel"
    @keydown.space.prevent="togglePanel"
  >
    <div class="flex items-center gap-2 min-w-0">
      <Timer class="w-4 h-4 text-brand flex-shrink-0" />
      <span class="text-sm font-medium text-foreground truncate">番茄钟</span>
      <span class="text-xs font-mono text-muted-foreground tabular-nums">
        {{ pomodoro.formattedTime.value }}
      </span>
      <span
        v-if="pomodoro.completedCycle.value"
        class="h-1.5 w-1.5 rounded-full flex-shrink-0"
        :class="pomodoro.completedCycle.value === 'focus' ? 'bg-brand' : 'bg-sky-500 dark:bg-sky-400'"
        title="上一轮已完成"
      />
    </div>
    <div class="flex items-center gap-0.5 flex-shrink-0">
      <button
        type="button"
        class="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-brand-soft text-brand transition-colors cursor-pointer flex-shrink-0"
        title="快速开始"
        aria-label="快速开始番茄钟"
        @click.stop="pomodoro.startTimer()"
      >
        <Play class="w-3.5 h-3.5" />
      </button>
      <ChevronUp class="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
    </div>
  </div>

  <!-- 展开侧边栏 · 折叠态：运行 / 暂停迷你卡 -->
  <div
    v-else
    role="button"
    tabindex="0"
    :aria-expanded="false"
    data-slot="sidebar-pomodoro-card"
    class="w-full rounded-xl border p-2.5 transition-colors cursor-pointer text-left select-none"
    :class="
      isBreak
        ? 'bg-sky-50/80 dark:bg-sky-500/12 border-sky-500/25 hover:bg-sky-50 dark:hover:bg-sky-500/18'
        : 'bg-brand-soft border-emerald-500/25 hover:bg-emerald-50 dark:hover:bg-emerald-500/20'
    "
    @click="togglePanel"
    @keydown.enter.prevent="togglePanel"
    @keydown.space.prevent="togglePanel"
  >
    <div class="flex items-center justify-between gap-1.5">
      <div
        class="flex items-center gap-1.5 text-[11px] font-medium min-w-0"
        :class="isBreak ? 'text-sky-700 dark:text-sky-300' : 'text-brand'"
      >
        <span
          class="h-1.5 w-1.5 rounded-full flex-shrink-0"
          :class="[
            isBreak ? 'bg-sky-500 dark:bg-sky-400' : 'bg-brand',
            pomodoro.isRunning.value ? 'animate-pulse' : 'opacity-60',
          ]"
        />
        <span class="truncate">{{ statusText }}</span>
      </div>

      <div class="flex items-center gap-0.5 flex-shrink-0">
        <button
          type="button"
          class="h-6 w-6 flex items-center justify-center rounded-md hover:bg-background/70 transition-colors cursor-pointer"
          :class="
            pomodoro.isRunning.value
              ? 'text-amber-600 dark:text-amber-400'
              : isBreak
                ? 'text-sky-600 dark:text-sky-400'
                : 'text-brand'
          "
          :title="pomodoro.isRunning.value ? '暂停' : '继续'"
          :aria-label="pomodoro.isRunning.value ? '暂停番茄钟' : '继续番茄钟'"
          @click.stop="pomodoro.toggleTimer()"
        >
          <Pause v-if="pomodoro.isRunning.value" class="w-3.5 h-3.5" />
          <Play v-else class="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          class="h-6 w-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-background/70 transition-colors cursor-pointer"
          title="重置"
          aria-label="重置番茄钟"
          @click.stop="pomodoro.stopTimer()"
        >
          <RotateCcw class="w-3 h-3" />
        </button>
        <ChevronUp class="w-3.5 h-3.5 text-muted-foreground ml-0.5 flex-shrink-0" />
      </div>
    </div>

    <div class="mt-1 flex items-baseline justify-between gap-2 min-w-0">
      <span
        class="font-mono text-lg font-bold tabular-nums leading-tight flex-shrink-0"
        :class="isBreak ? 'text-sky-700 dark:text-sky-300' : 'text-brand'"
      >
        {{ pomodoro.formattedTime.value }}
      </span>
      <span
        v-if="pomodoro.note.value.trim()"
        class="text-[11px] text-muted-foreground truncate"
      >
        {{ pomodoro.note.value }}
      </span>
    </div>

    <div class="h-1 w-full rounded-full bg-border/60 overflow-hidden mt-2">
      <div
        class="h-full rounded-full transition-[width] duration-300 ease-linear"
        :class="isBreak ? 'bg-sky-500 dark:bg-sky-400' : 'bg-brand'"
        :style="{ width: progressPercent }"
      />
    </div>
  </div>
</template>
