<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  DialogRoot,
  DialogPortal,
  DialogOverlay,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from 'reka-ui'
import { X } from 'lucide-vue-next'
import {
  Dialog,
  DialogContent as DesktopDialogContent,
  DialogHeader,
  DialogTitle as DesktopDialogTitle,
  DialogDescription as DesktopDialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { cn } from '@/lib/utils'

interface Props {
  open: boolean
  title?: string
  description?: string
  maxWidthClass?: string
  contentClass?: string
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  description: '',
  maxWidthClass: 'sm:max-w-md',
  contentClass: '',
})

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const { isDesktop } = useLayoutMode()

const dragOffsetY = ref(0)
const isDragging = ref(false)
let touchStartY = 0

const drawerStyle = computed(() => {
  if (dragOffsetY.value <= 0) return undefined
  return {
    transform: `translateY(${dragOffsetY.value}px)`,
    transition: isDragging.value ? 'none' : 'transform 180ms ease-out',
  }
})

function handleOpenChange(value: boolean) {
  dragOffsetY.value = 0
  isDragging.value = false
  emit('update:open', value)
}

function onTouchStart(event: TouchEvent) {
  if (event.touches.length !== 1) return
  touchStartY = event.touches[0].clientY
  isDragging.value = true
}

function onTouchMove(event: TouchEvent) {
  if (!isDragging.value || event.touches.length !== 1) return
  const deltaY = event.touches[0].clientY - touchStartY
  dragOffsetY.value = deltaY > 0 ? deltaY : 0
}

function onTouchEnd() {
  if (!isDragging.value) return
  isDragging.value = false
  if (dragOffsetY.value > 80) {
    handleOpenChange(false)
  } else {
    dragOffsetY.value = 0
  }
}
</script>

<template>
  <!-- 桌面 / Pad 横屏：居中 Dialog -->
  <Dialog v-if="isDesktop" :open="props.open" @update:open="handleOpenChange">
    <DesktopDialogContent
      :class="cn('flex max-h-[85dvh] flex-col gap-0 p-0 overflow-hidden rounded-xl border-border bg-background', props.maxWidthClass, props.contentClass)"
    >
      <DialogHeader v-if="props.title || props.description" class="px-6 pt-6 pb-3 flex-shrink-0">
        <DesktopDialogTitle v-if="props.title">{{ props.title }}</DesktopDialogTitle>
        <DesktopDialogDescription v-if="props.description">
          {{ props.description }}
        </DesktopDialogDescription>
        <DesktopDialogDescription v-else class="sr-only">
          {{ props.title || '弹窗内容' }}
        </DesktopDialogDescription>
      </DialogHeader>
      <DesktopDialogDescription v-else class="sr-only">弹窗内容</DesktopDialogDescription>

      <div class="flex-1 min-h-0 overflow-y-auto px-6 py-2">
        <slot />
      </div>

      <DialogFooter
        v-if="$slots.footer"
        class="px-6 py-4 border-t border-border bg-background flex-shrink-0"
      >
        <slot name="footer" />
      </DialogFooter>
    </DesktopDialogContent>
  </Dialog>

  <!-- 移动 / Pad 竖屏：底部手势抽屉 Drawer -->
  <DialogRoot v-else :open="props.open" @update:open="handleOpenChange">
    <DialogPortal>
      <DialogOverlay
        class="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 duration-200"
      />
      <DialogContent
        :style="drawerStyle"
        :class="cn(
          'fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col rounded-t-2xl border-t bg-background shadow-xl outline-none pb-[calc(env(safe-area-inset-bottom)+0.75rem)]',
          'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom duration-200',
          props.contentClass,
        )"
      >
        <!-- 拖拽关闭手柄 -->
        <div
          class="flex justify-center pt-2.5 pb-1.5 flex-shrink-0 touch-none cursor-grab active:cursor-grabbing"
          @touchstart.passive="onTouchStart"
          @touchmove.passive="onTouchMove"
          @touchend="onTouchEnd"
          @touchcancel="onTouchEnd"
        >
          <div class="h-1.5 w-10 rounded-full bg-muted-foreground/30" />
        </div>

        <div
          v-if="props.title || props.description"
          class="flex items-start justify-between gap-3 px-4 pb-3 pt-1 border-b border-border/70 flex-shrink-0"
        >
          <div class="min-w-0 flex-1">
            <DialogTitle v-if="props.title" class="text-base font-semibold leading-snug text-foreground truncate">
              {{ props.title }}
            </DialogTitle>
            <DialogDescription v-if="props.description" class="text-xs text-muted-foreground mt-0.5">
              {{ props.description }}
            </DialogDescription>
            <DialogDescription v-else class="sr-only">
              {{ props.title || '底部抽屉内容' }}
            </DialogDescription>
          </div>
          <DialogClose
            class="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <X class="h-4 w-4" />
            <span class="sr-only">关闭</span>
          </DialogClose>
        </div>
        <DialogDescription v-else class="sr-only">底部抽屉内容</DialogDescription>

        <div class="flex-1 min-h-0 overflow-y-auto px-4 py-3 overscroll-contain">
          <slot />
        </div>

        <div
          v-if="$slots.footer"
          class="flex items-center justify-end gap-2 px-4 pt-3 pb-1 border-t border-border/70 bg-background flex-shrink-0"
        >
          <slot name="footer" />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
