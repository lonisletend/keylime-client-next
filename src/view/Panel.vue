<template>
    <div class="w-full h-screen overflow-hidden bg-white p-5 flex min-w-0">
        <div class="w-[280px] h-full bg-white flex-shrink-0">
            <MenuBar @onSelectChange="handleMenuChange" />
        </div>
        <div class="flex-1 h-full bg-gray-50 flex min-w-0" v-if="pageInfo.mode === 'plan'">
            <ResizablePanelGroup direction="horizontal" class="flex-1 h-full min-w-0">
                <ResizablePanel :minSize="30" :defaultSize="45" class="h-full bg-white min-w-0">
                    <PlanView v-model:categoryId="pageInfo.categoryId" @select-change="handlePlanSelectChange" />
                </ResizablePanel>
                <ResizableHandle />
                <ResizablePanel :minSize="30" :defaultSize="55" class="flex-1 h-full bg-gray-50 min-w-0">
                    <!-- 右侧内容 -->
                    <PlanItem :planId="pageInfo.planId" />
                </ResizablePanel>
            </ResizablePanelGroup>
        </div>
        <div class="flex-1 h-full bg-gray-50 flex min-w-0" v-if="pageInfo.mode === 'schedule'">
            <ResizablePanelGroup direction="horizontal" class="flex-1 h-full min-w-0">
                <ResizablePanel :minSize="30" :defaultSize="40" class="h-full bg-white min-w-0">
                    <ScheduleView ref="scheduleViewRef" @select-change="handleScheduleSelectChange" />
                </ResizablePanel>
                <ResizableHandle />
                <ResizablePanel :minSize="30" :defaultSize="60" class="flex-1 h-full bg-gray-50 min-w-0">
                    <ScheduleItem :taskId="pageInfo.taskId" @taskCompleted="handleTaskCompleted" />
                </ResizablePanel>
            </ResizablePanelGroup>
        </div>
    </div>
</template>

<script setup lang="ts">
import MenuBar from './MenuBar.vue'
import PlanView from './PlanView.vue'
import PlanItem from './PlanItem.vue'
import ScheduleView from './ScheduleView.vue'
import ScheduleItem from './ScheduleItem.vue'
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable'
import { reactive, ref } from 'vue'

defineProps({})

// 获取 ScheduleView 组件的引用
const scheduleViewRef = ref()

const pageInfo = reactive({
    mode: null as string | null,
    categoryId: null as number | null,
    planId: null as number | null,
    taskId: null as number | null,
})

function handleMenuChange(menuInfo: any) {
    console.log('MenuBar changed:', menuInfo)
    pageInfo.mode = menuInfo.mode
    pageInfo.categoryId = menuInfo.categoryId
}

function handlePlanSelectChange(planId: number | null) {
    console.log('Plan selected:', planId)
    pageInfo.planId = planId
}

function handleScheduleSelectChange(taskId: number | null) {
    console.log('Schedule task selected:', taskId)
    pageInfo.taskId = taskId
}

// 处理任务完成事件
function handleTaskCompleted(taskId: number) {
    console.log('Task completed:', taskId)
    // 刷新任务列表
    if (scheduleViewRef.value && scheduleViewRef.value.refreshTasks) {
        scheduleViewRef.value.refreshTasks()
    }
}

</script>

<style scoped>
</style>