<template>
    <div class="w-full h-screen overflow-auto bg-white p-5 flex">
        <div class="w-[280px] h-full bg-white">
            <MenuBar @onSelectChange="handleMenuChange" />
        </div>
        <div class="flex-1 h-full bg-gray-50 flex" v-if="menuInfo.mode === 'plan'">
            <ResizablePanelGroup direction="horizontal" class="flex-1 h-full min-w-0">
                <ResizablePanel :minSize="30" :defaultSize="45" class="h-full bg-white min-w-0">
                    <PlanView v-model:categoryId="menuInfo.categoryId" />
                </ResizablePanel>
                <ResizableHandle />
                <ResizablePanel :minSize="30" :defaultSize="55" class="flex-1 h-full bg-gray-50 min-w-0">
                    <!-- 右侧内容 -->
                    <PlanItem />
                </ResizablePanel>
            </ResizablePanelGroup>
        </div>
        <div class="flex-1 h-full bg-gray-50 flex" v-if="menuInfo.mode === 'schedule'">
            <ResizablePanelGroup direction="horizontal" class="flex-1 h-full min-w-0">
                <ResizablePanel :minSize="30" :defaultSize="40" class="h-full bg-white min-w-0">
                    <ScheduleView />
                </ResizablePanel>
                <ResizableHandle />
                <ResizablePanel :minSize="30" :defaultSize="60" class="flex-1 h-full bg-gray-50 min-w-0">
                    <ScheduleItem />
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
import { reactive } from 'vue'

defineProps({})

const menuInfo = reactive({
    mode: null,
    categoryId: null,
})

function handleMenuChange(newMenuInfo: Object) {
    console.log('MenuBar changed:', newMenuInfo)
    Object.assign(menuInfo, newMenuInfo)
    console.log('Updated menuInfo:', menuInfo)
    console.log(menuInfo.mode === 'plan' ? '切换到计划视图' : '切换到日历视图')
}

</script>

<style scoped>
</style>