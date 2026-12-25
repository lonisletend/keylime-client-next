<template>
  <div class="inline-flex items-center gap-1.5 rounded-lg border border-border bg-subtle px-2.5 py-1">
    <!-- 时间显示 -->
    <div class="text-base sm:text-lg font-mono font-bold text-brand min-w-[54px] text-center tabular-nums">
      {{ pomodoro.formatTime(pomodoro.remainingTime.value) }}
    </div>

    <!-- 控制按钮（触控友好热区） -->
    <div class="flex items-center gap-0.5">
      <Button
        variant="ghost"
        size="icon"
        class="h-8 w-8 cursor-pointer"
        :title="pomodoro.isRunning.value ? '暂停' : '开始'"
        @click="handleToggle"
      >
        <Pause v-if="pomodoro.isRunning.value" class="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <Play v-else class="h-4 w-4 text-brand" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        class="h-8 w-8 cursor-pointer"
        title="重置"
        @click="pomodoro.stopTimer()"
      >
        <Square class="h-3.5 w-3.5 text-rose-500" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        class="h-8 w-8 cursor-pointer"
        title="设置倒计时"
        @click="openSettings"
      >
        <Settings class="h-4 w-4 text-muted-foreground" />
      </Button>
    </div>

    <!-- 倒计时设置弹窗（桌面 Dialog / 移动 Bottom Drawer） -->
    <AdaptiveModal
      :open="isSettingsOpen"
      title="番茄钟时长设置"
      max-width-class="sm:max-w-xs"
      @update:open="(open) => { isSettingsOpen = open }"
    >
      <div class="space-y-4 py-1">
        <div class="grid grid-cols-4 gap-2">
          <Button
            v-for="preset in presets"
            :key="preset"
            type="button"
            :variant="draftMinutes === preset ? 'default' : 'outline'"
            size="sm"
            class="h-9 text-xs tabular-nums"
            @click="draftMinutes = preset"
          >
            {{ preset }} 分
          </Button>
        </div>

        <div class="flex items-center gap-2">
          <Input
            v-model.number="draftMinutes"
            type="number"
            min="1"
            max="180"
            class="h-10 flex-1 tabular-nums"
            placeholder="25"
            @keydown.enter="confirmSettings"
          />
          <span class="text-sm text-muted-foreground flex-shrink-0">分钟</span>
        </div>
      </div>

      <template #footer>
        <Button variant="outline" class="h-10" @click="isSettingsOpen = false">取消</Button>
        <Button class="h-10" @click="confirmSettings">开始专注</Button>
      </template>
    </AdaptiveModal>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Play, Pause, Square, Settings } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import AdaptiveModal from '@/components/custom/AdaptiveModal.vue'
import { usePomodoro } from '@/composables/usePomodoro'

interface Props {
  taskId?: number | null
  taskTitle?: string
}

const props = withDefaults(defineProps<Props>(), {
  taskId: null,
  taskTitle: '',
})

const pomodoro = usePomodoro()
const presets = [15, 25, 45, 60]
const isSettingsOpen = ref(false)
const draftMinutes = ref(pomodoro.inputMinutes.value)

function handleToggle() {
  pomodoro.toggleTimer({
    taskId: props.taskId,
    taskTitle: props.taskTitle,
  })
}

function openSettings() {
  draftMinutes.value = pomodoro.inputMinutes.value
  isSettingsOpen.value = true
}

function confirmSettings() {
  const minutes = Number(draftMinutes.value)
  if (!Number.isFinite(minutes) || minutes <= 0) return
  pomodoro.setMinutesAndStart(minutes, {
    taskId: props.taskId,
    taskTitle: props.taskTitle,
  })
  isSettingsOpen.value = false
}
</script>
