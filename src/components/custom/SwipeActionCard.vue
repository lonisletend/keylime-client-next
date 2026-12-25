<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { CheckCircle2, Loader2, RotateCcw } from 'lucide-vue-next'

interface Props {
  disabled?: boolean
  open?: boolean
  loading?: boolean
  tone?: 'emerald' | 'amber'
  actionWidth?: number
  autoTriggerRatio?: number
  actionLabel?: string
  releaseLabel?: string
  loadingLabel?: string
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  open: false,
  loading: false,
  tone: 'emerald',
  actionWidth: 84,
  autoTriggerRatio: 0.48,
  actionLabel: '完成',
  releaseLabel: '松开完成',
  loadingLabel: '完成中',
})

const emit = defineEmits<{
  'update:open': [value: boolean]
  'swipe-start': []
  action: []
  'card-click': []
}>()

const containerRef = ref<HTMLElement | null>(null)
const offsetX = ref(0)
const isDragging = ref(false)
const isTransitioning = ref(false)
const isActionVisible = ref(false)
const cardWidth = ref(340)

// 在收起动画结束前锁定操作区配色与文案，避免状态切换时闪色
const displayConfig = ref({
  tone: props.tone,
  actionLabel: props.actionLabel,
  releaseLabel: props.releaseLabel,
  loadingLabel: props.loadingLabel,
})

function syncDisplayConfig() {
  displayConfig.value = {
    tone: props.tone,
    actionLabel: props.actionLabel,
    releaseLabel: props.releaseLabel,
    loadingLabel: props.loadingLabel,
  }
}

let startX = 0
let startY = 0
let startOffset = 0
let startTime = 0
let gestureLock: 'none' | 'horizontal' | 'vertical' = 'none'
let didHorizontalSwipe = false
let suppressClickUntil = 0
let hideTimer: number | null = null

const autoTriggerDistance = computed(() =>
  Math.max(150, Math.round(cardWidth.value * props.autoTriggerRatio)),
)

const maxDragDistance = computed(() =>
  Math.max(autoTriggerDistance.value + 40, Math.round(cardWidth.value * 0.72)),
)

const willAutoComplete = computed(
  () =>
    !props.disabled &&
    !props.loading &&
    isDragging.value &&
    offsetX.value <= -autoTriggerDistance.value,
)

const actionPanelWidth = computed(
  () => Math.max(props.actionWidth, Math.ceil(Math.abs(offsetX.value))) + 16,
)

function clearHideTimer() {
  if (hideTimer !== null) {
    window.clearTimeout(hideTimer)
    hideTimer = null
  }
}

function finishCloseTransition() {
  clearHideTimer()
  isTransitioning.value = false
  if (offsetX.value === 0 && !isDragging.value && !props.loading) {
    isActionVisible.value = false
    syncDisplayConfig()
  }
}

function snapTo(target: number, emitOpen?: boolean) {
  isDragging.value = false
  isTransitioning.value = true
  offsetX.value = target

  if (target < 0) {
    isActionVisible.value = true
    clearHideTimer()
  } else {
    clearHideTimer()
    hideTimer = window.setTimeout(() => {
      finishCloseTransition()
    }, 240)
  }

  if (emitOpen !== undefined && emitOpen !== props.open) {
    emit('update:open', emitOpen)
  }
}

function onTouchStart(e: TouchEvent) {
  if (props.disabled || props.loading) return

  if (e.touches.length !== 1) {
    gestureLock = 'none'
    isDragging.value = false
    snapTo(props.open ? -props.actionWidth : 0)
    return
  }

  const touch = e.touches[0]
  if (offsetX.value === 0) {
    syncDisplayConfig()
  }
  cardWidth.value = containerRef.value?.offsetWidth || 340
  startX = touch.clientX
  startY = touch.clientY
  startOffset = offsetX.value
  startTime = Date.now()
  gestureLock = 'none'
  didHorizontalSwipe = false
  isTransitioning.value = false
  clearHideTimer()
}

function onTouchMove(e: TouchEvent) {
  if (props.disabled || props.loading || e.touches.length !== 1) return

  const touch = e.touches[0]
  const dx = touch.clientX - startX
  const dy = touch.clientY - startY

  if (gestureLock === 'none') {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
    if (Math.abs(dy) >= Math.abs(dx)) {
      gestureLock = 'vertical'
      return
    }
    if (startOffset === 0 && dx > 0) {
      gestureLock = 'vertical'
      return
    }
    gestureLock = 'horizontal'
    isDragging.value = true
    isActionVisible.value = true
    didHorizontalSwipe = true
    emit('swipe-start')
  }

  if (gestureLock !== 'horizontal') return

  if (e.cancelable) {
    e.preventDefault()
  }

  let next = startOffset + dx
  if (next > 0) {
    next = 0
  } else if (next < -autoTriggerDistance.value) {
    next = -autoTriggerDistance.value + (next + autoTriggerDistance.value) * 0.45
    if (next < -maxDragDistance.value) {
      next = -maxDragDistance.value
    }
  }
  offsetX.value = next
}

function onTouchEnd(e: TouchEvent) {
  if (gestureLock !== 'horizontal') {
    gestureLock = 'none'
    isDragging.value = false
    return
  }

  if (didHorizontalSwipe) {
    suppressClickUntil = Date.now() + 350
  }

  const endX = e.changedTouches[0]?.clientX ?? startX
  const elapsed = Math.max(1, Date.now() - startTime)
  const velocityLeft = -(endX - startX) / elapsed

  if (willAutoComplete.value) {
    try {
      navigator.vibrate?.(10)
    } catch {
      // 忽略不支持振动的设备
    }
    snapTo(-props.actionWidth, true)
    emit('action')
  } else if (startOffset < 0) {
    if (offsetX.value > -(props.actionWidth * 0.55) || (endX - startX > 20 && velocityLeft < -0.35)) {
      snapTo(0, false)
    } else {
      snapTo(-props.actionWidth, true)
    }
  } else {
    if (offsetX.value <= -(props.actionWidth * 0.45) || (endX - startX < -24 && velocityLeft > 0.35)) {
      snapTo(-props.actionWidth, true)
    } else {
      snapTo(0, false)
    }
  }

  gestureLock = 'none'
  didHorizontalSwipe = false
}

function onTouchCancel() {
  gestureLock = 'none'
  didHorizontalSwipe = false
  isDragging.value = false
  snapTo(props.open ? -props.actionWidth : 0)
}

function handleTransitionEnd(e: TransitionEvent) {
  if (e.propertyName === 'transform') {
    finishCloseTransition()
  }
}

function handleContentClick() {
  if (Date.now() < suppressClickUntil) return
  if (props.open || offsetX.value < 0) {
    snapTo(0, false)
    return
  }
  emit('card-click')
}

function handleActionClick() {
  if (props.disabled || props.loading) return
  emit('action')
}

watch(
  [() => props.tone, () => props.actionLabel, () => props.releaseLabel, () => props.loadingLabel],
  () => {
    if (!isActionVisible.value && !props.loading && offsetX.value === 0) {
      syncDisplayConfig()
    }
  },
)

watch(
  () => props.open,
  (isOpen) => {
    if (!isDragging.value) {
      if (isOpen && !props.disabled && offsetX.value === 0) {
        syncDisplayConfig()
      }
      snapTo(isOpen && !props.disabled ? -props.actionWidth : 0)
    }
  },
)

watch(
  () => props.disabled,
  (isDisabled) => {
    if (isDisabled) {
      isDragging.value = false
      gestureLock = 'none'
      didHorizontalSwipe = false
      snapTo(0, false)
    }
  },
)

onBeforeUnmount(() => {
  clearHideTimer()
})
</script>

<template>
  <div ref="containerRef" class="relative overflow-hidden rounded-xl">
    <!-- 右侧底层操作区（向左多延伸 16px 覆盖前景圆角边缘，避免露缝） -->
    <div
      v-if="!disabled && (isActionVisible || loading)"
      class="absolute inset-y-0 right-0 flex items-stretch justify-end select-none transition-colors duration-150"
      :class="
        displayConfig.tone === 'amber'
          ? willAutoComplete
            ? 'bg-amber-600'
            : 'bg-amber-500'
          : willAutoComplete
            ? 'bg-emerald-600'
            : 'bg-emerald-500'
      "
      :style="{ width: `${actionPanelWidth}px` }"
    >
      <button
        type="button"
        :disabled="loading"
        class="w-full h-full pl-4 flex flex-col items-center justify-center gap-1 text-white cursor-pointer disabled:cursor-wait"
        :class="displayConfig.tone === 'amber' ? 'active:bg-amber-600/80' : 'active:bg-emerald-600/80'"
        @touchstart.stop
        @click.stop="handleActionClick"
      >
        <Loader2 v-if="loading" class="w-5 h-5 animate-spin" />
        <RotateCcw
          v-else-if="displayConfig.tone === 'amber'"
          :class="['w-5 h-5 transition-transform duration-150', willAutoComplete ? '-rotate-45 scale-110' : '']"
        />
        <CheckCircle2
          v-else
          :class="['w-5 h-5 transition-transform duration-150', willAutoComplete ? 'scale-110' : '']"
        />
        <span class="text-xs font-medium leading-none whitespace-nowrap">
          {{ loading ? displayConfig.loadingLabel : willAutoComplete ? displayConfig.releaseLabel : displayConfig.actionLabel }}
        </span>
      </button>
    </div>

    <!-- 前景滑动卡片 -->
    <div
      :class="[
        'relative z-10',
        !disabled ? 'touch-pan-y' : '',
        isTransitioning ? 'transition-transform duration-200 ease-out' : '',
      ]"
      :style="
        offsetX !== 0 || isDragging || isTransitioning
          ? { transform: `translate3d(${offsetX}px, 0, 0)` }
          : undefined
      "
      @touchstart="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
      @touchcancel="onTouchCancel"
      @transitionend="handleTransitionEnd"
      @click="handleContentClick"
    >
      <slot />
    </div>
  </div>
</template>
