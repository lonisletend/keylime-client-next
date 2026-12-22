<template>
  <!-- 桌面 / Pad 横屏：左右可调整双栏 -->
  <div v-if="isDesktop" class="flex-1 h-full flex min-w-0 gap-3">
    <ResizablePanelGroup direction="horizontal" class="flex-1 h-full min-w-0">
      <ResizablePanel
        :minSize="28"
        :defaultSize="42"
        class="h-full bg-white rounded-xl border border-slate-200/80 shadow-xs min-w-0 overflow-hidden"
      >
        <PlanView
          ref="planViewRef"
          :category-id="categoryId"
          :initial-plan-id="planId"
          :auto-select-first="true"
          @update:category-id="handleCategoryChange"
          @select-change="handlePlanSelectChange"
        />
      </ResizablePanel>
      <ResizableHandle class="w-2.5 bg-transparent hover:bg-slate-200/60 transition-colors rounded-full mx-0.5" />
      <ResizablePanel
        :minSize="32"
        :defaultSize="58"
        class="flex-1 h-full bg-white rounded-xl border border-slate-200/80 shadow-xs min-w-0 overflow-hidden"
      >
        <PlanItem :plan-id="planId" :show-back="false" @plan-updated="handlePlanUpdated" />
      </ResizablePanel>
    </ResizablePanelGroup>
  </div>

  <!-- 移动 / Pad 竖屏：单屏钻取（列表 <-> 详情） -->
  <div v-else class="flex-1 h-full w-full min-w-0 bg-white overflow-hidden">
    <div class="max-w-3xl mx-auto w-full h-full flex flex-col">
      <PlanItem
        v-if="planId"
        :plan-id="planId"
        :show-back="true"
        @back="handleBackToList"
        @plan-updated="handlePlanUpdated"
      />
      <PlanView
        v-else
        ref="planViewRef"
        :category-id="categoryId"
        :initial-plan-id="null"
        :auto-select-first="false"
        @update:category-id="handleCategoryChange"
        @select-change="handlePlanSelectChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PlanView from './PlanView.vue'
import PlanItem from './PlanItem.vue'
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable'
import { useLayoutMode } from '@/composables/useLayoutMode'

const route = useRoute()
const router = useRouter()
const { isDesktop } = useLayoutMode()

const planViewRef = ref<InstanceType<typeof PlanView> | null>(null)

const categoryId = computed<number | null>(() => {
  const raw = route.query.categoryId
  if (!raw || Array.isArray(raw)) return null
  const num = Number(raw)
  return Number.isNaN(num) ? null : num
})

const planId = computed<number | null>(() => {
  const raw = route.params.planId
  if (!raw || Array.isArray(raw)) return null
  const num = Number(raw)
  return Number.isNaN(num) ? null : num
})

function buildQuery(nextCategoryId: number | null) {
  const query: Record<string, string> = {}
  if (nextCategoryId !== null) {
    query.categoryId = String(nextCategoryId)
  }
  return query
}

function handleCategoryChange(newCategoryId: number | null) {
  const nextQuery = buildQuery(newCategoryId)
  router.replace({
    name: 'PlanMode',
    params: isDesktop.value && planId.value !== null ? { planId: String(planId.value) } : {},
    query: nextQuery,
  }).catch(() => {})
}

function handlePlanSelectChange(newPlanId: number | null) {
  const nextQuery = buildQuery(categoryId.value)

  if (isDesktop.value) {
    if (newPlanId === planId.value) return
    router.replace({
      name: 'PlanMode',
      params: newPlanId !== null ? { planId: String(newPlanId) } : {},
      query: nextQuery,
    }).catch(() => {})
  } else if (newPlanId !== null) {
    router.push({
      name: 'PlanMode',
      params: { planId: String(newPlanId) },
      query: nextQuery,
    }).catch(() => {})
  }
}

function handleBackToList() {
  router.push({
    name: 'PlanMode',
    query: buildQuery(categoryId.value),
  }).catch(() => {})
}

function handlePlanUpdated() {
  planViewRef.value?.refreshPlanList()
}

// 从移动端列表页切换到桌面双栏时自动补选首项
watch(isDesktop, async (desktop) => {
  if (desktop && !planId.value) {
    await nextTick()
    planViewRef.value?.ensureSelection()
  }
})
</script>
