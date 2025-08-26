<template>
    <div class="flex-1 h-full bg-gray-50 flex min-w-0">
        <ResizablePanelGroup direction="horizontal" class="flex-1 h-full min-w-0">
            <ResizablePanel :minSize="30" :defaultSize="45" class="h-full bg-white min-w-0">
                <PlanView v-model:categoryId="categoryId" 
                    :initial-plan-id="planId"
                    @select-change="handlePlanSelectChange" />
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel :minSize="30" :defaultSize="55" class="flex-1 h-full bg-gray-50 min-w-0">
                <!-- 右侧内容 -->
                <PlanItem :planId="planId" />
            </ResizablePanel>
        </ResizablePanelGroup>
    </div>
</template>

<script setup lang="ts">
import PlanView from './PlanView.vue'
import PlanItem from './PlanItem.vue'
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable'
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

// 从路由参数中获取 categoryId 和 planId
const categoryId = ref<number | null>(
    route.params.categoryId ? Number(route.params.categoryId) : null
)
const planId = ref<number | null>(
    route.params.planId ? Number(route.params.planId) : null
)

// 监听路由参数变化
watch(() => route.params, (newParams) => {
    categoryId.value = newParams.categoryId ? Number(newParams.categoryId) : null
    planId.value = newParams.planId ? Number(newParams.planId) : null
}, { deep: true })

function handlePlanSelectChange(newPlanId: number | null) {
    console.log('Plan selected:', newPlanId)
    planId.value = newPlanId
    
    // 更新路由参数
    const params: any = {}
    if (categoryId.value !== null) {
        params.categoryId = categoryId.value.toString()
    }
    if (newPlanId !== null) {
        params.planId = newPlanId.toString()
    }
    
    router.replace({ 
        name: 'PlanMode', 
        params 
    }).catch(() => {
        // 忽略导航错误（通常是重复导航）
    })
}

// 监听 categoryId 变化，更新路由
watch(categoryId, (newCategoryId) => {
    const params: any = {}
    if (newCategoryId !== null) {
        params.categoryId = newCategoryId.toString()
    }
    if (planId.value !== null) {
        params.planId = planId.value.toString()
    }
    
    router.replace({ 
        name: 'PlanMode', 
        params 
    }).catch(() => {
        // 忽略导航错误
    })
})
</script>

<style scoped>
</style>
