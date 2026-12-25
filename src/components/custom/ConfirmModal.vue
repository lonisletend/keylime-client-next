<script setup lang="ts">
import { Button } from '@/components/ui/button'
import AdaptiveModal from '@/components/custom/AdaptiveModal.vue'

interface Props {
  open: boolean
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  destructive?: boolean
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  description: '',
  confirmText: '确认',
  cancelText: '取消',
  destructive: false,
  loading: false,
})

const emit = defineEmits<{
  'update:open': [value: boolean]
  confirm: []
  cancel: []
}>()

function handleOpenChange(open: boolean) {
  if (!open && props.loading) return
  emit('update:open', open)
  if (!open) {
    emit('cancel')
  }
}

function handleCancel() {
  if (props.loading) return
  emit('update:open', false)
  emit('cancel')
}
</script>

<template>
  <AdaptiveModal
    :open="props.open"
    :title="props.title"
    max-width-class="sm:max-w-sm"
    @update:open="handleOpenChange"
  >
    <p v-if="props.description" class="text-sm text-muted-foreground leading-relaxed py-1">
      {{ props.description }}
    </p>
    <slot />
    <template #footer>
      <Button
        type="button"
        variant="outline"
        class="h-10"
        :disabled="props.loading"
        @click="handleCancel"
      >
        {{ props.cancelText }}
      </Button>
      <Button
        type="button"
        :variant="props.destructive ? 'destructive' : 'default'"
        class="h-10"
        :disabled="props.loading"
        @click="emit('confirm')"
      >
        {{ props.confirmText }}
      </Button>
    </template>
  </AdaptiveModal>
</template>
