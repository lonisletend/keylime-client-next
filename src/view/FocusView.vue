<script setup lang="ts">
import PomodoroPanel from '@/components/custom/PomodoroPanel.vue'
import { useLayoutMode } from '@/composables/useLayoutMode'

const { isMobile, isDesktop } = useLayoutMode()
</script>

<template>
  <div
    :class="
      isDesktop
        ? 'flex-1 h-full bg-background rounded-2xl border border-border/80 shadow-2xs overflow-hidden flex flex-col min-w-0'
        : 'flex-1 w-full bg-background flex flex-col'
    "
  >
    <!-- 桌面顶栏（统一 56px 水平基线） -->
    <header
      v-if="isDesktop"
      class="h-14 px-6 border-b border-border-subtle flex items-center justify-between flex-shrink-0"
    >
      <h1 class="text-lg font-semibold text-foreground">番茄专注</h1>
    </header>

    <!-- 移动端顶部固定栏（不透明背景，消除 iOS 26 顶部模糊） -->
    <header
      v-if="isMobile"
      class="fixed top-0 inset-x-0 z-30 bg-background pt-safe border-b border-border-subtle"
    >
      <div class="max-w-3xl mx-auto h-12 px-4 flex items-center justify-between">
        <h1 class="text-base font-semibold text-foreground">专注</h1>
      </div>
    </header>

    <div
      :class="
        isDesktop
          ? 'flex-1 min-h-0 overflow-y-auto flex items-center justify-center p-6'
          : 'flex-1 flex flex-col items-center justify-center px-4 py-6'
      "
    >
      <div class="max-w-sm w-full">
        <PomodoroPanel />
      </div>
    </div>
  </div>
</template>
