<script setup lang="ts">
import { BADGE_DOT_CLASSES, BADGE_TONE_CLASSES, type BadgeTone } from '@/constants/ui'
import { cn } from '@/lib/utils'

interface Props {
  tone?: BadgeTone
  size?: 'xs' | 'sm'
  dot?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  tone: 'slate',
  size: 'xs',
  dot: false,
})
</script>

<template>
  <span
    :class="
      cn(
        'inline-flex items-center gap-1 rounded-full border font-medium whitespace-nowrap shrink-0 tabular-nums',
        props.size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-2 py-0.5 text-[11px] leading-tight',
        BADGE_TONE_CLASSES[props.tone],
      )
    "
  >
    <span v-if="props.dot" :class="['h-1.5 w-1.5 rounded-full shrink-0', BADGE_DOT_CLASSES[props.tone]]" />
    <slot />
  </span>
</template>
