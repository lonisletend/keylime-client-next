<template>
  <!-- 桌面 / Pad 横屏：可折叠左侧栏 + 双栏工作台 -->
  <div v-if="isDesktop" class="w-full h-dvh overflow-hidden bg-canvas p-3 xl:p-4 flex gap-3 min-w-0">
    <div
      class="h-full flex-shrink-0 transition-[width] duration-200 ease-out"
      :class="sidebarCollapsed ? 'w-[64px]' : 'w-[240px] xl:w-[260px]'"
    >
      <MenuBar :collapsed="sidebarCollapsed" />
    </div>
    <div class="flex-1 h-full min-w-0 flex">
      <router-view />
    </div>
  </div>

  <!-- 移动 / Pad 竖屏：单屏内容 + 详情页活跃番茄钟条 + 底部 4-Tab 栏 -->
  <div
    v-else
    class="w-full min-h-dvh flex flex-col pt-mobile-header"
    :class="[
      isProfileTabActive ? 'bg-canvas' : 'bg-background',
      !isMobileDetailActive ? 'pb-mobile-tabbar' : 'pb-safe',
    ]"
  >
    <!-- 详情页按需显示的活跃番茄钟状态条 -->
    <div
      v-if="showGlobalPomodoroBanner"
      class="flex items-center justify-between gap-2 px-3 py-2 border-b text-foreground flex-shrink-0"
      :class="
        isBreak
          ? 'bg-sky-50 dark:bg-sky-500/12 border-sky-500/20'
          : 'bg-brand-soft border-emerald-500/20'
      "
      @click="goToFocus"
    >
      <div class="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
        <Timer
          class="h-4 w-4 flex-shrink-0"
          :class="[
            isBreak ? 'text-sky-600 dark:text-sky-400' : 'text-brand',
            pomodoro.isRunning.value ? 'animate-pulse' : '',
          ]"
        />
        <span
          class="font-mono text-sm font-bold flex-shrink-0 tabular-nums"
          :class="isBreak ? 'text-sky-600 dark:text-sky-400' : 'text-brand'"
        >
          {{ pomodoro.formattedTime.value }}
        </span>
        <span class="text-xs text-muted-foreground truncate">
          {{ bannerLabel }}
        </span>
      </div>
      <div class="flex items-center gap-1 flex-shrink-0">
        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center rounded-full hover:bg-background/60 active:bg-background/80 transition-colors"
          :aria-label="pomodoro.isRunning.value ? '暂停番茄钟' : '继续番茄钟'"
          @click.stop="pomodoro.toggleTimer()"
        >
          <Pause v-if="pomodoro.isRunning.value" class="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <Play
            v-else
            class="h-4 w-4"
            :class="isBreak ? 'text-sky-600 dark:text-sky-400' : 'text-brand'"
          />
        </button>
        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center rounded-full hover:bg-background/60 active:bg-background/80 transition-colors text-muted-foreground"
          aria-label="重置番茄钟"
          @click.stop="pomodoro.stopTimer()"
        >
          <RotateCcw class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>

    <!-- 主内容区域 -->
    <div class="flex-1 w-full flex flex-col min-w-0">
      <router-view />
    </div>

    <!-- 底部 4-Tab 导航栏（不透明背景，进入详情页自动隐藏） -->
    <nav
      v-if="!isMobileDetailActive"
      class="fixed bottom-0 inset-x-0 z-30 bg-background border-t border-border pb-safe"
      aria-label="主导航"
    >
      <div class="max-w-3xl mx-auto grid grid-cols-4">
        <button
          type="button"
          class="flex flex-col items-center justify-center gap-1 min-h-[54px] transition-colors"
          :class="isPlanTabActive ? 'text-brand font-medium' : 'text-muted-foreground'"
          @click="goTab('PlanMode')"
        >
          <ListTodo class="h-5 w-5" />
          <span class="text-[11px] leading-none">计划</span>
        </button>
        <button
          type="button"
          class="flex flex-col items-center justify-center gap-1 min-h-[54px] transition-colors"
          :class="isScheduleTabActive ? 'text-brand font-medium' : 'text-muted-foreground'"
          @click="goTab('ScheduleMode')"
        >
          <CalendarCheck class="h-5 w-5" />
          <span class="text-[11px] leading-none">日程</span>
        </button>
        <button
          type="button"
          class="flex flex-col items-center justify-center gap-1 min-h-[54px] transition-colors"
          :class="focusTabColorClass"
          @click="goTab('FocusMode')"
        >
          <span class="relative inline-flex">
            <Timer class="h-5 w-5" />
            <span
              v-if="!isFocusTabActive && pomodoro.isRunning.value"
              class="absolute -top-0.5 -right-1 h-2 w-2 rounded-full animate-pulse"
              :class="isBreak ? 'bg-sky-500 dark:bg-sky-400' : 'bg-brand'"
            />
          </span>
          <span
            v-if="!isFocusTabActive && pomodoro.hasActiveSession.value"
            class="text-[11px] leading-none font-mono font-semibold tabular-nums"
          >
            {{ pomodoro.formattedTime.value }}
          </span>
          <span v-else class="text-[11px] leading-none">专注</span>
        </button>
        <button
          type="button"
          class="flex flex-col items-center justify-center gap-1 min-h-[54px] transition-colors"
          :class="isProfileTabActive ? 'text-brand font-medium' : 'text-muted-foreground'"
          @click="goTab('ProfileMode')"
        >
          <UserRound class="h-5 w-5" />
          <span class="text-[11px] leading-none">我的</span>
        </button>
      </div>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ListTodo, CalendarCheck, UserRound, Timer, Pause, Play, RotateCcw } from 'lucide-vue-next'
import MenuBar from './MenuBar.vue'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { usePomodoro } from '@/composables/usePomodoro'

const route = useRoute()
const router = useRouter()
const { isDesktop, sidebarCollapsed } = useLayoutMode()
const pomodoro = usePomodoro()

const isMobileDetailActive = computed(() => {
  return Boolean(route.params.planId || route.params.taskId)
})

const isPlanTabActive = computed(() => route.name === 'PlanMode')
const isScheduleTabActive = computed(() => route.name === 'ScheduleMode')
const isFocusTabActive = computed(() => route.name === 'FocusMode')
const isProfileTabActive = computed(() => route.name === 'ProfileMode')

const isBreak = computed(() => pomodoro.mode.value === 'break')

const focusTabColorClass = computed(() => {
  if (isFocusTabActive.value) {
    return isBreak.value ? 'text-sky-600 dark:text-sky-400 font-medium' : 'text-brand font-medium'
  }
  if (pomodoro.hasActiveSession.value) {
    return isBreak.value ? 'text-sky-600 dark:text-sky-400' : 'text-brand'
  }
  return 'text-muted-foreground'
})

const bannerLabel = computed(() => {
  if (pomodoro.note.value.trim()) {
    return pomodoro.note.value
  }
  if (pomodoro.isRunning.value) {
    return isBreak.value ? '休息中' : '专注中'
  }
  return '已暂停'
})

const showGlobalPomodoroBanner = computed(() => {
  return isMobileDetailActive.value && pomodoro.hasActiveSession.value
})

function goTab(name: 'PlanMode' | 'ScheduleMode' | 'FocusMode' | 'ProfileMode') {
  if (route.name === name && !isMobileDetailActive.value) return
  router.push({ name })
}

function goToFocus() {
  router.push({ name: 'FocusMode' })
}
</script>
