<template>
  <div class="h-full w-full px-4 py-2 space-y-6 bg-white rounded-lg overflow-hidden">
    <!-- 计划标题部分 -->
    <div class="flex items-center justify-between flex-col sm:flex-row sm:items-center gap-3 sm:gap-0">
      <h1 class="text-2xl sm:text-2xl font-semibold text-gray-900 m-0">{{ plan.title }}</h1>
      <div class="space-x-2">
        <Badge variant="secondary" class="text-sm">
        {{ plan.categoryName }}
      </Badge>
      <Badge variant="secondary" class="text-sm">
        {{ 'P' + plan.priority }}
      </Badge>
      </div>
    </div>

    <!-- 计划描述部分 -->
    <div class="px-6">
      <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">计划描述</div>
      <div class="font-semibold text-gray-600">{{ plan.description }}</div>
    </div>

    <!-- 计划信息部分 -->
    <div class="px-6">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div class="flex flex-col space-y-2">
          <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">开始时间</div>
          <div class="text-lg font-semibold text-gray-800">{{ formatDate(plan.startTime) }}</div>
        </div>
        <div class="flex flex-col space-y-2">
          <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">结束时间</div>
          <div class="text-lg font-semibold text-gray-800">{{ formatDate(plan.endTime) }}</div>
        </div>
        <div class="flex flex-col space-y-2">
          <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">当前天数</div>
          <div class="text-lg font-semibold text-gray-800">{{ plan.currDay }} / {{ plan.expDay }} ({{ plan.currDayRatio }}%)</div>
        </div>
        <div class="flex flex-col space-y-2">
          <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">当前进度</div>
          <div class="text-lg font-semibold text-gray-800">{{ plan.complNum }} / {{ plan.expNum }} ({{ plan.complNumRatio }}%)</div>
        </div>
      </div>
    </div>

    <!-- 任务信息部分 -->
    <div class="px-6 space-y-8">
      <h2 class="flex justify-start items-center space-x-2 text-lg font-semibold text-gray-800 mb-2">
        <ListTodo class="text-[#42B983]" />
        <span>任务列表</span>
      </h2>

      <!-- 未完成列表 -->
      <div class="space-y-3">
        <div v-for="task in awaitTaskList" :key="task.id" 
        class="flex items-center justify-between px-4 py-2 bg-white border border-slate-200 rounded-sm hover:bg-gray-50 hover:border-slate-300 transition-colors duration-200 cursor-pointer" >
          <div class="flex justify-center space-x-6">
            <span class="flex items-center space-x-1 text-[#FFA62F]">
              <LoaderCircle class="w-6 h-6" />
              <span>未完成</span>
            </span>
            <span class="text-gray-600">{{ task.title }}</span>
          </div>
          
          <!-- 操作按钮 -->
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="ghost" size="sm" class="h-8 w-8 p-0">
                <EllipsisVertical class="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem @click="editTask(task)">
                <CircleCheckBig class="mr-2 h-4 w-4" />
                已完成
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem @click="editTask(task)">
                <Edit class="mr-2 h-4 w-4" />
                编辑
              </DropdownMenuItem>
              <DropdownMenuItem @click="assignTask(task)">
                <CalendarClock class="mr-2 h-4 w-4" />
                安排日程
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem @click="deleteTask(task)" class="text-red-600">
                <Trash2 class="mr-2 h-4 w-4" />
                删除
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <!-- 已完成列表 -->
      <div class="space-y-3">
        <div v-for="task in finishedTaskList" :key="task.id" 
        class="flex items-center justify-between px-4 py-2 mb-2 bg-white border border-slate-200 rounded-sm hover:bg-gray-50 hover:border-slate-300 transition-colors duration-200 cursor-pointer" >
          <div class="flex justify-center space-x-6">
            <span class="flex items-center space-x-1 text-[#42B983]">
              <CircleCheckBig />
              <span>已完成</span>
            </span>
            <span class="text-gray-500">{{ task.title }}</span>
          </div>
          
          <!-- 操作按钮 -->
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="ghost" size="sm" class="h-8 w-8 p-0">
                <EllipsisVertical class="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem @click="editTask(task)">
                <LoaderCircle class="mr-2 h-4 w-4" />
                未完成
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem @click="editTask(task)">
                <Edit class="mr-2 h-4 w-4" />
                编辑
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem @click="deleteTask(task)" class="text-red-600">
                <Trash2 class="mr-2 h-4 w-4" />
                删除
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
</div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu'
import { 
  ListTodo, 
  LoaderCircle, 
  CircleCheckBig, 
  EllipsisVertical, 
  Edit, 
  CalendarClock, 
  Trash2 
} from 'lucide-vue-next';

import { formatDate } from '@/utils/index';

// Mock 数据
const plan = ref({
  id: 1,
  title: "WMS 开发",
  description: "WMS 开发",
  type: 0,
  catId: 1,
  categoryName: "WorkFlow",
  priority: 1,
  startTime: 1748707200,
  endTime: 1751039999,
  currDay: 12,
  countDownDay: null,
  expDay: 27,
  currDayRatio: 100,
  expNum: 10,
  complNum: 3,
  complNumRatio: 30,
  status: 5,
  statusName: null,
  userId: 1,
  ct: 1687428104095,
  ut: 1748970629375,
  dt: 0,
  isDeleted: 0
})

const awaitTaskList = ref([
  {"id":7,"planId":1,"title":"单元测试","content":"","userId":1,"status":0,"complTime":1688827259387,"ct":1687215612755,"ut":1688902791162,"isDeleted":0},
  {"id":8,"planId":1,"title":"联调测试","content":"","userId":1,"status":0,"complTime":1688827222760,"ct":1687215612756,"ut":1688827225309,"isDeleted":0},
  {"id":9,"planId":1,"title":"提测","content":"","userId":1,"status":0,"complTime":1688913219230,"ct":1687215612759,"ut":1688913222483,"isDeleted":0}
])

const finishedTaskList = ref([
  {"id":4,"planId":1,"title":"需求分析","content":"","userId":1,"status":1,"complTime":1688827259387,"ct":1687215612755,"ut":1688902791162,"isDeleted":0},
  {"id":5,"planId":1,"title":"设计文档","content":"","userId":1,"status":1,"complTime":1688827222760,"ct":1687215612756,"ut":1688827225309,"isDeleted":0},
  {"id":6,"planId":1,"title":"代码编写","content":"","userId":1,"status":1,"complTime":1688913219230,"ct":1687215612759,"ut":1688913222483,"isDeleted":0}
])

// 事件处理函数
const editTask = (task) => {
  console.log('编辑任务:', task)
  // TODO: 打开编辑对话框
}

const assignTask = (task) => {
  console.log('安排日程任务:', task)
  // TODO: 打开安排日程对话框
}

const deleteTask = (task) => {
  console.log('删除任务:', task)
  // TODO: 显示确认删除对话框
}

</script>

<style scoped>
/* 如果需要自定义样式，可以在这里添加 */
</style>
