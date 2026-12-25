<script setup lang="ts">
import { AlertCircle, Inbox, Loader2 } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'

interface Props {
  type: 'loading' | 'empty' | 'error'
  title?: string
  description?: string
  actionLabel?: string
  compact?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  description: '',
  actionLabel: '',
  compact: false,
})

const emit = defineEmits<{
  action: []
}>()
</script>

<template>
  <div
    class="flex flex-col items-center justify-center text-center"
    :class="props.compact ? 'py-6 px-3 gap-2' : 'py-12 px-4 gap-3'"
  >
    <template v-if="props.type === 'loading'">
      <Loader2 :class="['animate-spin text-brand', props.compact ? 'h-5 w-5' : 'h-6 w-6']" />
      <p class="text-sm text-muted-foreground">
        {{ props.title || '加载中...' }}
      </p>
    </template>

    <template v-else-if="props.type === 'error'">
      <div
        class="flex items-center justify-center rounded-full bg-rose-50 text-rose-500 dark:bg-rose-500/15 dark:text-rose-400"
        :class="props.compact ? 'h-9 w-9' : 'h-11 w-11'"
      >
        <AlertCircle :class="props.compact ? 'h-4 w-4' : 'h-5 w-5'" />
      </div>
      <div class="space-y-1 max-w-xs">
        <p class="text-sm font-medium text-rose-600 dark:text-rose-400">
          {{ props.title || '加载失败' }}
        </p>
        <p v-if="props.description" class="text-xs text-muted-foreground leading-relaxed">
          {{ props.description }}
        </p>
      </div>
      <Button
        v-if="props.actionLabel"
        variant="outline"
        size="sm"
        class="mt-1"
        @click="emit('action')"
      >
        {{ props.actionLabel }}
      </Button>
    </template>

    <template v-else>
      <div
        class="flex items-center justify-center rounded-full bg-subtle text-muted-foreground"
        :class="props.compact ? 'h-9 w-9' : 'h-11 w-11'"
      >
        <slot name="icon">
          <Inbox :class="props.compact ? 'h-4 w-4' : 'h-5 w-5'" />
        </slot>
      </div>
      <div class="space-y-1 max-w-xs">
        <p class="text-sm font-medium text-foreground/85">
          {{ props.title || '暂无数据' }}
        </p>
        <p v-if="props.description" class="text-xs text-muted-foreground leading-relaxed">
          {{ props.description }}
        </p>
      </div>
      <Button
        v-if="props.actionLabel"
        variant="outline"
        size="sm"
        class="mt-1"
        @click="emit('action')"
      >
        {{ props.actionLabel }}
      </Button>
    </template>
  </div>
</template>
