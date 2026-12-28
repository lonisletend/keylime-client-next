<script setup lang="ts">
import { computed } from 'vue'
import {
  Circle,
  CircleCheckBig,
  CalendarClock,
  EllipsisVertical,
  Edit,
  Eye,
  ArrowRightLeft,
  Trash2,
  LoaderCircle,
  Repeat,
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatTime } from '@/utils/index'
import type { Task } from '@/api'

interface Props {
  task: Task
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'toggle-complete': [task: Task]
  edit: [task: Task]
  schedule: [task: Task]
  'view-schedule': [task: Task]
  transfer: [task: Task]
  delete: [task: Task]
}>()

const numericStatus = computed(() => {
  return typeof props.task.status === 'number'
    ? props.task.status
    : Number(props.task.status ?? 0)
})

const isFinished = computed(() => numericStatus.value === 5 || numericStatus.value === 1)
const isScheduling = computed(() => numericStatus.value === 2)

const formattedScheduleTime = computed(() => {
  if (!props.task.scheduleTime) return ''
  return formatTime(props.task.scheduleTime * 1000).slice(5, 16)
})

function handleRowClick() {
  if (props.task.scheduleTime && props.task.id) {
    emit('view-schedule', props.task)
  }
}
</script>

<template>
  <div
    class="flex items-center justify-between gap-2 px-2 sm:px-3 py-2 bg-card border border-border rounded-lg hover:bg-subtle/70 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
    :class="props.task.scheduleTime ? 'cursor-pointer' : ''"
    @click="handleRowClick"
  >
    <!-- 左侧 40x40 快捷完成热区 -->
    <button
      type="button"
      class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full transition-colors hover:bg-subtle active:bg-accent cursor-pointer"
      :title="isFinished ? '标记为未完成' : '标记为已完成'"
      :aria-label="isFinished ? '标记为未完成' : '标记为已完成'"
      @click.stop="emit('toggle-complete', props.task)"
    >
      <CircleCheckBig v-if="isFinished" class="h-5 w-5 text-brand" />
      <CalendarClock v-else-if="isScheduling" class="h-5 w-5 text-blue-600 dark:text-blue-400" />
      <Circle v-else class="h-5 w-5 text-amber-500" />
    </button>

    <!-- 中部标题与排期时间 -->
    <div class="flex-1 min-w-0 py-1">
      <div
        class="text-sm sm:text-[15px] leading-snug break-words line-clamp-2"
        :class="isFinished ? 'text-muted-foreground line-through' : 'text-foreground'"
      >
        {{ props.task.title }}
      </div>
      <div
        v-if="props.task.scheduleTime || props.task.recurringId"
        class="mt-0.5 flex items-center gap-2 text-xs tabular-nums"
      >
        <span
          v-if="props.task.scheduleTime"
          class="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400"
        >
          <CalendarClock class="h-3 w-3 flex-shrink-0" />
          <span>{{ formattedScheduleTime }}</span>
        </span>
        <span
          v-if="props.task.recurringId"
          class="inline-flex items-center gap-1 text-muted-foreground"
          title="由循环任务自动生成"
        >
          <Repeat class="h-3 w-3 flex-shrink-0" />
          <span>循环</span>
        </span>
      </div>
    </div>

    <!-- 右侧操作菜单 -->
    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button
          variant="ghost"
          size="icon"
          class="h-9 w-9 flex-shrink-0 text-muted-foreground hover:text-foreground cursor-pointer"
          @click.stop
        >
          <EllipsisVertical class="h-4 w-4" />
          <span class="sr-only">任务操作</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" class="w-40" @click.stop>
        <DropdownMenuItem @click="emit('toggle-complete', props.task)" class="cursor-pointer">
          <LoaderCircle v-if="isFinished" class="mr-2 h-4 w-4" />
          <CircleCheckBig v-else class="mr-2 h-4 w-4 text-brand" />
          {{ isFinished ? '标记未完成' : '标记已完成' }}
        </DropdownMenuItem>
        <DropdownMenuItem
          v-if="props.task.scheduleTime"
          @click="emit('view-schedule', props.task)"
          class="cursor-pointer"
        >
          <Eye class="mr-2 h-4 w-4" />
          查看日程
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem @click="emit('edit', props.task)" class="cursor-pointer">
          <Edit class="mr-2 h-4 w-4" />
          编辑标题
        </DropdownMenuItem>
        <DropdownMenuItem
          v-if="!isFinished"
          @click="emit('schedule', props.task)"
          class="cursor-pointer"
        >
          <CalendarClock class="mr-2 h-4 w-4" />
          {{ isScheduling ? '重新安排' : '安排日程' }}
        </DropdownMenuItem>
        <DropdownMenuItem @click="emit('transfer', props.task)" class="cursor-pointer">
          <ArrowRightLeft class="mr-2 h-4 w-4" />
          转移到其他计划
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          @click="emit('delete', props.task)"
          class="cursor-pointer text-rose-600 focus:text-rose-600 dark:text-rose-400 dark:focus:text-rose-400"
        >
          <Trash2 class="mr-2 h-4 w-4" />
          删除
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
</template>
