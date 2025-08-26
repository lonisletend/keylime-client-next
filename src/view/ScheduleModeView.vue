<template>
    <div class="flex-1 h-full bg-gray-50 flex min-w-0">
        <ResizablePanelGroup direction="horizontal" class="flex-1 h-full min-w-0">
            <ResizablePanel :minSize="30" :defaultSize="40" class="h-full bg-white min-w-0">
                <ScheduleView ref="scheduleViewRef" 
                    :initial-schedule-time="scheduleTime"
                    :initial-task-id="taskId"
                    @select-change="handleScheduleSelectChange" />
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel :minSize="30" :defaultSize="60" class="flex-1 h-full bg-gray-50 min-w-0">
                <ScheduleItem :taskId="taskId" @taskCompleted="handleTaskCompleted" />
            </ResizablePanel>
        </ResizablePanelGroup>
    </div>
</template>

<script setup lang="ts">
import ScheduleView from './ScheduleView.vue'
import ScheduleItem from './ScheduleItem.vue'
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable'
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

// 获取 ScheduleView 组件的引用
const scheduleViewRef = ref()

// 从路由参数中获取 scheduleTime 和 taskId
const scheduleTime = ref<number | null>(
    route.params.scheduleTime ? Number(route.params.scheduleTime) : null
)

const taskId = ref<number | null>(
    route.params.taskId ? Number(route.params.taskId) : null
)

// 监听路由参数变化
watch(() => route.params, (newParams) => {
    scheduleTime.value = newParams.scheduleTime ? Number(newParams.scheduleTime) : null
    taskId.value = newParams.taskId ? Number(newParams.taskId) : null
}, { deep: true })

function handleScheduleSelectChange(newTaskId: number | null) {
    console.log('Schedule task selected:', newTaskId)
    taskId.value = newTaskId
    
    // 更新路由参数，保持 scheduleTime
    const params: any = {}
    if (scheduleTime.value !== null) {
        params.scheduleTime = scheduleTime.value.toString()
    }
    if (newTaskId !== null) {
        params.taskId = newTaskId.toString()
    }
    
    router.replace({ 
        name: 'ScheduleMode', 
        params 
    }).catch(() => {
        // 忽略导航错误（通常是重复导航）
    })
}

// 处理任务完成事件
function handleTaskCompleted(completedTaskId: number) {
    console.log('Task completed:', completedTaskId)
    // 刷新任务列表
    if (scheduleViewRef.value && scheduleViewRef.value.refreshTasks) {
        scheduleViewRef.value.refreshTasks()
    }
}
</script>

<style scoped>
</style>
