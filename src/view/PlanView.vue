<template>
  <div class="flex flex-col h-full w-full">
    <!-- 顶部搜索栏 -->
    <div class="h-14 flex items-center px-4 bg-white">
      <Input placeholder="搜索计划..." class="focus:border-slate-200"/>
    </div>
    <!-- 中部tab和新增按钮 -->
    <div class="h-12 flex items-center justify-between px-4 bg-white">
      <div class="flex space-x-2">
        <Tabs v-model="selectedTab" class="w-[400px]">
          <TabsList class="bg-slate-100">
        <TabsTrigger class="cursor-pointer"
          v-for="tab in tabs"
          :key="tab.value"
          :value="tab.value"
        >
          {{ tab.label }}
        </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <Button variant="outline" size="icon" class="flex items-center cursor-pointer" @click="addPlan">
        <Plus class="w-4 h-4" />
      </Button>
    </div>
    <!-- 下部计划列表 -->
    <div class="flex-1 overflow-auto p-4 w-full">
      <div v-if="filteredPlans.length === 0" class="text-slate-400 text-center mt-10">暂无计划</div>
      <div class="w-full space-y-3">
        <Button
          v-for="plan in filteredPlans" 
          :key="plan.id" 
          variant="outline"
          :class="[
            'p-4 rounded-lg cursor-pointer transition-all duration-200 hover:shadow-md w-full justify-start text-left h-auto',
            selectedPlanId === plan.id 
              ? 'bg-slate-100 border-slate-300 text-slate-700' 
              : 'hover:border-gray-300'
          ]"
          @click="selectPlan(plan.id)"
        >
          <div class="space-y-2 w-full">
            <!-- 计划标题 -->
            <div class="w-full flex items-center justify-between">
              <span class="text-xl font-semibold">{{ plan.title }}</span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" class="h-8 w-8 p-0 hover:bg-slate-100" @click.stop>
                    <EllipsisVertical class="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" class="w-40">
                  <DropdownMenuItem @click="editPlan(plan.id)" class="cursor-pointer">
                    <Edit class="w-4 h-4 mr-2" />
                    编辑
                  </DropdownMenuItem>
                  <DropdownMenuItem @click="archivePlan(plan.id)" class="cursor-pointer">
                    <Archive class="w-4 h-4 mr-2" />
                    归档
                  </DropdownMenuItem>
                  <DropdownMenuItem @click="deletePlan(plan.id)" class="cursor-pointer text-red-600 focus:text-red-600">
                    <Trash2 class="w-4 h-4 mr-2" />
                    删除
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <!-- 计划优先级 分类 -->
            <div class="w-full flex items-center justify-left space-x-1">
              <Badge variant="outline" >
                <span class="text-xs">{{ 'P' + plan.priority }}</span>
              </Badge>
              <Badge variant="outline">
                <span class="text-xs">{{ plan.categoryName }}</span>
              </Badge>
            </div>
            <!-- 计划进度信息 -->
            <div class="w-full flex items-center justify-between">
              <div class="flex h-5 items-center justify-start space-x-4 text-slate-500">
                <span>{{ plan.statusName }}</span>
                <Separator orientation="vertical" />
                <span>{{ '剩余 ' + plan.countDownDay + ' 天' }}</span>
              </div>
              <div class="flex h-5 items-center justify-start space-x-4 text-slate-500">
                <span :class="{ 'text-[#42b983]': plan.complNumRatio > plan.currDayRatio, 'text-[#e07a7a]': plan.complNumRatio <= plan.currDayRatio }">
                  {{ plan.complNumRatio + '%' }}
                </span>
                <Separator orientation="vertical" />
                <span class="text-[#FFA62F]">{{ plan.currDayRatio + '%' }}</span>
              </div>
            </div>
            <!-- 计划进度条 -->
            <ProgressBar :actualRatio="plan.complNumRatio" :expectRatio="plan.currDayRatio" class="w-full" />
            <div class="w-full flex items-center justify-between">
              <div class="flex h-5 items-center justify-start space-x-4 text-slate-500">
                <div class="flex items-center space-x-1">
                  <Play class="w-3 h-3" />
                  <span>开始：{{ formatDate(plan.startTime) }}</span>
                </div>
              </div>
              <div class="flex h-5 items-center justify-start space-x-4 text-slate-500">
                <div class="flex items-center space-x-1">
                  <Calendar class="w-3 h-3" />
                  <span>结束：{{ formatDate(plan.endTime) }}</span>
                </div>
              </div>
            </div>
          </div>
        </Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, EllipsisVertical, Edit, Archive, Trash2, Play, Calendar } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

import ProgressBar from '@/components/custom/ProgressBar.vue';

import { formatDate } from '@/utils/index';

const search = ref('')
const tabs = [
  { label: '未开始', value: 'pending' },
  { label: '进行中', value: 'doing' }
]
const selectedTab = ref('pending')
const selectedPlanId = ref<number | null>(null)

// mock 计划数据
const plans = ref([
  {"id":1,"title":"WMS 开发","description":"WMS 开发","type":0,"catId":1,"categoryName":"WorkFlow","priority":1,"startTime":1748707200,"endTime":1751039999,"currDay":23,"countDownDay":5,"expDay":27,"currDayRatio":85.19,"expNum":10,"complNum":3,"complNumRatio":30,"status":5,"statusName":"进行中","userId":1,"ct":1687428104095,"ut":1748970629375,"dt":0,"isDeleted":0},
  {"id":2,"title":"WMS 开发","description":"WMS 开发","type":0,"catId":1,"categoryName":"WorkFlow","priority":1,"startTime":1748707200,"endTime":1751039999,"currDay":23,"countDownDay":5,"expDay":27,"currDayRatio":85.19,"expNum":10,"complNum":3,"complNumRatio":30,"status":5,"statusName":"进行中","userId":1,"ct":1687428104095,"ut":1748970629375,"dt":0,"isDeleted":0},
  {"id":3,"title":"WMS 开发","description":"WMS 开发","type":0,"catId":1,"categoryName":"WorkFlow","priority":1,"startTime":1748707200,"endTime":1751039999,"currDay":23,"countDownDay":5,"expDay":27,"currDayRatio":85.19,"expNum":10,"complNum":3,"complNumRatio":30,"status":5,"statusName":"进行中","userId":1,"ct":1687428104095,"ut":1748970629375,"dt":0,"isDeleted":0}
])

const filteredPlans = computed(() => {
  return plans.value.filter(
    p => true
  )
})

function addPlan() {
  // 这里只是 mock，实际可弹窗或跳转
  plans.value.push({
    id: Date.now(),
    title: '新计划',
    status: selectedTab.value,
    desc: '新添加的计划'
  })
}

function selectPlan(planId: number) {
  selectedPlanId.value = planId
}

function editPlan(planId: number) {
  console.log('编辑计划:', planId)
  // TODO: 实现编辑功能
}

function archivePlan(planId: number) {
  console.log('归档计划:', planId)
  // TODO: 实现归档功能
}

function deletePlan(planId: number) {
  console.log('删除计划:', planId)
  // TODO: 实现删除功能，可以弹出确认对话框
  const index = plans.value.findIndex(p => p.id === planId)
  if (index > -1) {
    plans.value.splice(index, 1)
  }
}
</script>

<style scoped>
</style>