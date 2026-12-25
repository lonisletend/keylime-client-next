<template>
  <!-- 桌面 / Pad 横屏：左右可调整双栏 -->
  <div v-if="isDesktop" class="flex-1 h-full flex min-w-0 gap-3">
    <ResizablePanelGroup direction="horizontal" class="flex-1 h-full min-w-0">
      <ResizablePanel
        :minSize="28"
        :defaultSize="40"
        class="h-full bg-background rounded-2xl border border-border/80 shadow-2xs min-w-0 overflow-hidden"
      >
        <ScheduleView
          ref="scheduleViewRef"
          :initial-schedule-time="scheduleTime"
          :initial-task-id="taskId"
          :auto-select-first="true"
          @select-change="handleScheduleSelectChange"
          @date-change="handleDateChange"
          @task-status-change="handleListTaskStatusChange"
        />
      </ResizablePanel>
      <ResizableHandle class="w-2.5 bg-transparent hover:bg-border/80 transition-colors rounded-full mx-0.5" />
      <ResizablePanel
        :minSize="32"
        :defaultSize="60"
        class="flex-1 h-full bg-background rounded-2xl border border-border/80 shadow-2xs min-w-0 overflow-hidden"
      >
        <ScheduleItem
          ref="scheduleItemRef"
          :task-id="taskId"
          :show-back="false"
          @task-completed="handleTaskCompleted"
        />
      </ResizablePanel>
    </ResizablePanelGroup>
  </div>

  <!-- 移动 / Pad 竖屏：单屏钻取（列表 <-> 详情） -->
  <div v-else class="flex-1 w-full min-w-0 bg-background">
    <div class="max-w-3xl mx-auto w-full flex-1 flex flex-col">
      <ScheduleItem
        v-if="taskId"
        :task-id="taskId"
        :show-back="true"
        @back="handleBackToList"
        @task-completed="handleTaskCompleted"
      />
      <ScheduleView
        v-else
        ref="scheduleViewRef"
        :initial-schedule-time="scheduleTime"
        :initial-task-id="null"
        :auto-select-first="false"
        @select-change="handleScheduleSelectChange"
        @date-change="handleDateChange"
        @task-status-change="handleListTaskStatusChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ScheduleView from './ScheduleView.vue'
import ScheduleItem from './ScheduleItem.vue'
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable'
import { useLayoutMode } from '@/composables/useLayoutMode'

const route = useRoute()
const router = useRouter()
const { isDesktop } = useLayoutMode()

const scheduleViewRef = ref<InstanceType<typeof ScheduleView> | null>(null)
const scheduleItemRef = ref<InstanceType<typeof ScheduleItem> | null>(null)

const scheduleTime = computed<number | null>(() => {
  const raw = route.query.date
  if (!raw || Array.isArray(raw)) return null
  const num = Number(raw)
  return Number.isNaN(num) ? null : num
})

const taskId = computed<number | null>(() => {
  const raw = route.params.taskId
  if (!raw || Array.isArray(raw)) return null
  const num = Number(raw)
  return Number.isNaN(num) ? null : num
})

function buildQuery(nextDate: number | null) {
  const query: Record<string, string> = {}
  if (nextDate !== null) {
    query.date = String(nextDate)
  }
  return query
}

function handleDateChange(newDayStartSeconds: number) {
  if (newDayStartSeconds === scheduleTime.value) return
  router.replace({
    name: 'ScheduleMode',
    params: isDesktop.value && taskId.value !== null ? { taskId: String(taskId.value) } : {},
    query: buildQuery(newDayStartSeconds),
  }).catch(() => {})
}

function handleScheduleSelectChange(newTaskId: number | null) {
  const nextQuery = buildQuery(scheduleTime.value)

  if (isDesktop.value) {
    if (newTaskId === taskId.value) return
    router.replace({
      name: 'ScheduleMode',
      params: newTaskId !== null ? { taskId: String(newTaskId) } : {},
      query: nextQuery,
    }).catch(() => {})
  } else if (newTaskId !== null) {
    router.push({
      name: 'ScheduleMode',
      params: { taskId: String(newTaskId) },
      query: nextQuery,
    }).catch(() => {})
  }
}

function handleBackToList() {
  router.push({
    name: 'ScheduleMode',
    query: buildQuery(scheduleTime.value),
  }).catch(() => {})
}

function handleTaskCompleted() {
  scheduleViewRef.value?.refreshTasks()
}

function handleListTaskStatusChange(payload: { taskId: number; status: number }) {
  scheduleItemRef.value?.syncTaskStatus(payload.taskId, payload.status)
}

// 从移动端列表页切换到桌面双栏时自动补选首项
watch(isDesktop, async (desktop) => {
  if (desktop && !taskId.value) {
    await nextTick()
    scheduleViewRef.value?.ensureSelection()
  }
})
</script>
