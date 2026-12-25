<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  actualRatio?: number
  expectRatio?: number
}

const props = withDefaults(defineProps<Props>(), {
  actualRatio: 0,
  expectRatio: 0,
})

const clampedActual = computed(() => Math.min(100, Math.max(0, props.actualRatio || 0)))
const clampedExpect = computed(() => Math.min(100, Math.max(0, props.expectRatio || 0)))
</script>

<template>
  <div class="relative w-full h-2 rounded-full bg-subtle overflow-hidden">
    <!-- 预期进度 -->
    <div
      class="absolute inset-y-0 left-0 rounded-full bg-amber-400 dark:bg-amber-500/80 transition-[width] duration-300"
      :style="{ width: `${clampedExpect}%` }"
    />
    <!-- 实际进度 -->
    <div
      class="absolute inset-y-0 left-0 rounded-full bg-brand-accent transition-[width] duration-300"
      :style="{ width: `${clampedActual}%` }"
    />
  </div>
</template>
