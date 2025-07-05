<template>
  <div class="h-full w-full px-6 bg-white">
    <!-- 日期选择区域 -->
    <div class="mb-6 flex items-center justify-center space-x-4">
      <!-- 前一天按钮 -->
      <Button variant="outline" size="icon" @click="goToPreviousDay" class="h-8 w-8">
        <ChevronLeft class="h-4 w-4" />
      </Button>
      
      <!-- 日期显示和选择器 -->
      <Popover v-model:open="isPopoverOpen">
        <PopoverTrigger as-child>
          <Button variant="outline" class="w-[240px] justify-start text-left font-normal">
            <CalendarIcon class="mr-2 h-4 w-4" />
            {{ formatDate(selectedDate) }}
          </Button>
        </PopoverTrigger>
        <PopoverContent class="w-auto p-0" align="center">
          <Calendar
            :model-value="selectedCalendarDate"
            @update:model-value="handleDateSelect"
            initial-focus
            v-bind="chineseLocale"
          />
        </PopoverContent>
      </Popover>
      
      <!-- 后一天按钮 -->
      <Button variant="outline" size="icon" @click="goToNextDay" class="h-8 w-8">
        <ChevronRight class="h-4 w-4" />
      </Button>
    </div>

    <!-- 分类列表区域 -->
    <div class="mb-6">
      <div class="flex items-center space-x-2 mb-3">
        <Button
          v-for="category in categoryList"
          :key="category.id"
          @click="toggleCategorySelection(category.id.toString())"
          variant="outline"
          :class="[
            'rounded-full px-4 py-2 transition-all duration-200',
            selectedCategoryIds.includes(category.id.toString()) 
              ? 'bg-slate-100 border-slate-300 text-slate-700' 
              : 'hover:bg-slate-50'
          ]"
        >
          {{ category.name }}
        </Button>
      </div>
    </div>
    
    <!-- 日程任务列表 -->
    <div class="flex-1 space-y-6">
      <!-- 没有任务时的提示 -->
      <div v-if="filteredScheduleTaskInfoList.length === 0" class="text-center text-gray-500 mt-10">
        <p v-if="selectedCategoryIds.length === 0">
          请选择分类来查看任务
        </p>
        <p v-else>
          没有找到匹配所选分类的任务
        </p>
      </div>
      
      <div v-for="timeGroup in filteredScheduleTaskInfoList" :key="timeGroup.time" class="space-y-3">
        <!-- 时间分组标题 -->
        <div class="flex items-center space-x-2">
          <div class="w-2 h-2 bg-slate-500 rounded-full"></div>
          <h3 class="text-lg font-semibold text-gray-800">{{ formatTimeShort(timeGroup.time) }}</h3>
        </div>
        
        <!-- 该时间段的任务列表 -->
        <div class="space-y-2 ml-4">
          <Button
            v-for="task in timeGroup.scheduleTaskList" 
            :key="task.id"
            @click="toggleTaskSelection(task.id)"
            variant="outline"
            :class="[
              'p-4 rounded-lg cursor-pointer transition-all duration-200 hover:shadow-md w-full justify-start text-left h-auto',
              selectedTaskId === task.id 
                ? 'bg-slate-100 border-slate-300 text-slate-700' 
                : 'hover:border-gray-300'
            ]"
          >
            <div class="flex items-start justify-between w-full">
              <!-- 任务主要信息 -->
              <div class="flex-1 text-left">
                <h4 class="font-medium text-gray-900 mb-2">{{ task.taskTitle }}</h4>
                <div class="flex items-center space-x-4 text-sm text-gray-500">
                  <span class="flex items-center space-x-1">
                    <span class="w-2 h-2 rounded-full" :class="task.categoryId === 1 ? 'bg-green-500' : task.categoryId === 2 ? 'bg-purple-500' : 'bg-orange-500'"></span>
                    <span>{{ task.categoryName }}</span>
                  </span>
                  <span>{{ task.planTitle }}</span>
                </div>
              </div>
              
              <!-- 状态标识 -->
              <div class="flex items-center space-x-2">
                <span 
                  class="px-2 py-1 text-xs font-medium rounded-full"
                  :class="task.status === 1 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'"
                >
                  {{ task.statusName }}
                </span>
              </div>
            </div>
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { CalendarDate, type DateValue } from '@internationalized/date'

import { formatTimeShort } from '@/utils/index';

// 响应式数据
const selectedDate = ref<Date>(new Date())
const isPopoverOpen = ref(false)
const selectedCategoryIds = ref<string[]>(['1', '2', '3']) // 默认选中全部分类

const categoryList = ref([{"id":1,"name":"WorkFlow"},{"id":2,"name":"LiteLife"},{"id":3,"name":"DevSpace"}])

// 日程任务
const scheduleTaskInfoList = ref([
  {
    "time": 1751248800000, // 转换为毫秒时间戳
    "scheduleTaskList": [{"id":1,"planId":1,"planTitle":"WMS 开发","taskId":7,"taskTitle":"单元测试","categoryId":1,"categoryName":"WorkFlow","time":1751248800000,"status":0, "statusName":"未完成"}]
  },
  {
    "time": 1751259600000, // 转换为毫秒时间戳
    "scheduleTaskList": [{"id":2,"planId":2,"planTitle":"6月断舍离","taskId":17,"taskTitle":"厨房清洁","categoryId":2,"categoryName":"LiteLife","time":1751259600000,"status":1, "statusName":"已完成"}]
  },
  {
    "time": 1751284800000, // 转换为毫秒时间戳
    "scheduleTaskList": [{"id":3,"planId":1,"planTitle":"Keylime 开发","taskId":27,"taskTitle":"日程视图开发","categoryId":3,"categoryName":"DevSpace","time":1751284800000,"status":0, "statusName":"未完成"}]
  }
])

// 已选中的任务ID（单选）
const selectedTaskId = ref<number | null>(null)

// 中文本地化设置
const chineseLocale = {
  locale: 'zh-CN',
  weekStartsOn: 6 as const, // 周日开始
}

// 将 Date 转换为 CalendarDate 用于 Calendar 组件
const selectedCalendarDate = computed(() => {
  const date = selectedDate.value
  return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
})

// 根据选中的分类过滤任务列表
const filteredScheduleTaskInfoList = computed(() => {
  // 如果没有选中任何分类，不显示任务
  if (selectedCategoryIds.value.length === 0) {
    return []
  }
  
  // 过滤每个时间分组的任务列表
  return scheduleTaskInfoList.value.map(timeGroup => ({
    ...timeGroup,
    scheduleTaskList: timeGroup.scheduleTaskList.filter(task => 
      selectedCategoryIds.value.includes(task.categoryId.toString())
    )
  })).filter(timeGroup => timeGroup.scheduleTaskList.length > 0) // 移除没有任务的时间分组
})

// 监听分类选择变化
watch(selectedCategoryIds, (newIds) => {
  console.log('选中的分类ID:', newIds)
  console.log('选中的分类数量:', newIds.length)
  
  // 重置任务选中状态
  if (selectedTaskId.value !== null) {
    selectedTaskId.value = null
    console.log('已重置任务选中状态')
  }
}, { deep: true })

// 监听任务选中状态变化
watch(selectedTaskId, (newId) => {
  console.log('选中的任务ID:', newId)
}, { deep: true })

// 组件挂载后的操作
onMounted(() => {
  console.log('CalendarView 组件已挂载')
  console.log('当前选中日期:', selectedDate.value)
})

// 格式化日期显示
const formatDate = (date: Date): string => {
  const dateStr = date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
  const weekStr = date.toLocaleDateString('zh-CN', {
    weekday: 'short'
  })
  return `${dateStr}  ${weekStr}`
}

// 切换到前一天
const goToPreviousDay = () => {
  const newDate = new Date(selectedDate.value)
  newDate.setDate(newDate.getDate() - 1)
  selectedDate.value = newDate
  console.log('切换到前一天:', selectedDate.value)
}

// 切换到后一天
const goToNextDay = () => {
  const newDate = new Date(selectedDate.value)
  newDate.setDate(newDate.getDate() + 1)
  selectedDate.value = newDate
  console.log('切换到后一天:', selectedDate.value)
}

// 处理日期选择器选择
const handleDateSelect = (dateValue: DateValue | undefined) => {
  if (dateValue) {
    // 将 CalendarDate 转换为 JavaScript Date
    const jsDate = new Date(dateValue.year, dateValue.month - 1, dateValue.day)
    selectedDate.value = jsDate
    console.log('从日历选择日期:', selectedDate.value)
    
    // 自动关闭 Popover
    isPopoverOpen.value = false
  }
}

// 切换任务选中状态（单选）
const toggleTaskSelection = (taskId: number) => {
  if (selectedTaskId.value === taskId) {
    // 如果当前任务已选中，则取消选中
    selectedTaskId.value = null
  } else {
    // 如果当前任务未选中，则选中该任务（取消其他任务的选中状态）
    selectedTaskId.value = taskId
  }
  console.log('当前已选任务ID:', selectedTaskId.value)
}

// 切换分类选择状态
const toggleCategorySelection = (categoryId: string) => {
  const index = selectedCategoryIds.value.indexOf(categoryId)
  if (index > -1) {
    // 如果已选中，则取消选中
    selectedCategoryIds.value.splice(index, 1)
  } else {
    // 如果未选中，则添加到已选列表
    selectedCategoryIds.value.push(categoryId)
  }
  console.log('当前已选分类ID:', selectedCategoryIds.value)
}

// 导出类型定义（预留用于后续开发）
// interface CalendarEvent {
//   id: number
//   title: string
//   date: Date
//   type: 'task' | 'plan' | 'reminder'
// }

// 响应式数据（预留用于后续开发）
// const currentDate = ref<Date>(new Date())
// const events = ref<CalendarEvent[]>([])
</script>

<style scoped>
/* 如果需要自定义样式，可以在这里添加 */
</style>
