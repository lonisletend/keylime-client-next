<template>
  <div class="h-full w-full px-4 bg-white flex flex-col">
    <!-- 日期选择区域 -->
    <div class="mb-6 pr-4 flex items-center justify-center space-x-4 flex-shrink-0">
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
    <div class="mb-6 pr-4 flex-shrink-0">
      <div class="flex items-center justify-between mb-3">
        <div class="flex items-center space-x-2">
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
        
        <div class="flex items-center space-x-3">
          <!-- 加载状态提示 -->
          <div v-if="loading" class="flex items-center">
            <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600"></div>
            <span class="ml-2 text-gray-600 text-sm">加载中...</span>
          </div>
          
          <!-- 刷新按钮 -->
          <Button
            variant="outline"
            size="icon"
            @click="fetchTaskData"
            :disabled="loading"
            class="h-8 w-8"
            title="刷新日程任务"
          >
            <RefreshCw :class="['h-4 w-4', loading ? 'animate-spin' : '']" />
          </Button>
        </div>
      </div>
    </div>
    
    <!-- 日程任务列表 -->
    <div class="flex-1 min-h-0">
      <ScrollArea class="h-full">
        <div class="space-y-6 pr-4 pb-4">
          <!-- 错误状态 -->
          <div v-if="error" class="text-center py-8">
            <div class="text-red-500 mb-2">{{ error }}</div>
            <Button variant="outline" @click="fetchTaskData">重试</Button>
          </div>
          
          <!-- 没有任务时的提示 -->
          <div v-else-if="!loading && filteredScheduleTaskInfoList.length === 0" class="text-center text-gray-500 py-10">
            <div class="text-gray-400 text-sm mb-2">
              📅
            </div>
            <p v-if="selectedCategoryIds.length === 0">
              暂无日程中任务
            </p>
            <p v-else>
              无所选分类的日程任务
            </p>
          </div>
          
          <!-- 任务分组列表 -->
          <template v-else>
            <div v-for="timeGroup in filteredScheduleTaskInfoList" :key="timeGroup.scheduleTime" class="space-y-3">
              <!-- 时间分组标题 -->
              <div class="flex items-center space-x-2 sticky top-0 bg-white py-2 z-10">
                <div class="w-1 h-4 rounded-sm" :class="getTimeStatusColor(timeGroup.scheduleTime)"></div>
                <h3 class="text-lg font-semibold text-gray-800">{{ formatTimeShort(timeGroup.scheduleTime * 1000) }}</h3>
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
                  <div class="flex-1 min-w-0 text-left mr-4">
                    <h4 class="font-medium text-gray-900 mb-2 truncate">{{ task.title }}</h4>
                    <div class="flex items-center space-x-4 text-sm text-gray-500">
                      <span class="flex items-center space-x-1 flex-shrink-0">
                        <span class="w-2 h-2 rounded-full" :class="task.categoryId === 1 ? 'bg-green-500' : task.categoryId === 2 ? 'bg-purple-500' : 'bg-orange-500'"></span>
                        <span>{{ task.categoryName }}</span>
                      </span>
                      <span class="truncate">{{ task.planTitle }}</span>
                    </div>
                  </div>
                  
                  <!-- 状态标识 -->
                  <div class="flex items-center space-x-2 flex-shrink-0">
                    <span 
                      class="px-2 py-1 text-xs font-medium rounded-full"
                      :class="(task.status === 1 || task.status === 5) ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'"
                    >
                      {{ task.statusName }}
                    </span>
                  </div>
                </div>
              </Button>
            </div>
          </div>
        </template>
        </div>
      </ScrollArea>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { CalendarIcon, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { CalendarDate, type DateValue } from '@internationalized/date'

import { formatTimeShort } from '@/utils/index'
import { getTaskList, type TaskQueryParam, type Task, type Category } from '@/api'
import { toast } from 'vue-sonner'

// 定义 props
interface Props {
  initialScheduleTime?: number | null
  initialTaskId?: number | null
}

const props = withDefaults(defineProps<Props>(), {
  initialScheduleTime: null,
  initialTaskId: null
})

// 定义事件
const emit = defineEmits<{
  'select-change': [taskId: number | null]
}>()

// 响应式数据
const selectedDate = ref<Date>(
  props.initialScheduleTime 
    ? new Date(props.initialScheduleTime * 1000) 
    : new Date()
)
const isPopoverOpen = ref(false)
const selectedCategoryIds = ref<string[]>([]) // 初始为空，从数据中动态提取
const loading = ref(false)
const error = ref<string | null>(null)

// 从 API 获取的原始任务数据
const taskList = ref<Task[]>([])

// 动态提取的分类列表
const categoryList = ref<Category[]>([])

// 处理后的日程任务分组数据
const scheduleTaskInfoList = ref<any[]>([])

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

// 获取任务数据
const fetchTaskData = async () => {
  try {
    loading.value = true
    error.value = null
    
    // 获取选中日期当天凌晨的时间戳（秒级）
    const startOfDay = new Date(selectedDate.value)
    startOfDay.setHours(0, 0, 0, 0)
    const startTimestamp = Math.floor(startOfDay.getTime() / 1000)
    
    const queryParam: TaskQueryParam = {
      scheduleTime: startTimestamp // 只传递选中日期当天凌晨的秒级时间戳
    }
    
    console.log('查询参数:', queryParam)
    
    const response = await getTaskList(queryParam)
    
    if (response && response.code === 0 && response.data) {
      taskList.value = response.data
      console.log('任务数据获取成功:', response.data)
      
      // 过滤出有 scheduleTime 的任务
      const scheduledTasks = taskList.value.filter(task => task.scheduleTime)
      
      // 提取分类信息
      extractCategories(scheduledTasks)
      
      // 按 scheduleTime 分组任务
      groupTasksByTime(scheduledTasks)
      
      // 如果有指定的 taskId，则选中该任务；否则自动选中第一个任务
      if (props.initialTaskId) {
        // 尝试选中指定的任务
        selectTaskById(props.initialTaskId)
      } else {
        // 自动选中第一个任务
        autoSelectFirstTask()
      }
      
    } else {
      error.value = response?.message || '获取任务数据失败'
      console.error('获取任务数据失败:', response?.message)
      toast.error('获取任务数据失败: ' + (response?.message || '未知错误'))
      // 清空数据
      taskList.value = []
      categoryList.value = []
      scheduleTaskInfoList.value = []
      selectedCategoryIds.value = []
    }
  } catch (err) {
    error.value = '获取任务数据出错'
    console.error('获取任务数据出错:', err)
    toast.error('获取任务数据出错')
    // 清空数据
    taskList.value = []
    categoryList.value = []
    scheduleTaskInfoList.value = []
    selectedCategoryIds.value = []
  } finally {
    loading.value = false
  }
}

// 从任务列表中提取分类信息
const extractCategories = (tasks: Task[]) => {
  const categoryMap = new Map<number, Category>()
  
  tasks.forEach(task => {
    if (task.categoryId && task.categoryName) {
      categoryMap.set(task.categoryId, {
        id: task.categoryId,
        name: task.categoryName
      })
    }
  })
  
  categoryList.value = Array.from(categoryMap.values())
  
  // 默认选中所有分类
  selectedCategoryIds.value = categoryList.value.map(cat => cat.id.toString())
  
  console.log('提取的分类列表:', categoryList.value)
}

// 按时间分组任务
const groupTasksByTime = (tasks: Task[]) => {
  const timeGroupMap = new Map<number, Task[]>()
  
  tasks.forEach(task => {
    if (task.scheduleTime) {
      // 使用秒级时间戳
      const timeKey = task.scheduleTime
      if (!timeGroupMap.has(timeKey)) {
        timeGroupMap.set(timeKey, [])
      }
      timeGroupMap.get(timeKey)!.push({
        ...task,
        statusName: getStatusName(task.status)
      })
    }
  })
  
  // 按时间排序并转换为所需格式
  scheduleTaskInfoList.value = Array.from(timeGroupMap.entries())
    .sort(([timeA], [timeB]) => timeA - timeB)
    .map(([scheduleTime, scheduleTaskList]) => ({
      scheduleTime, // 保持秒级时间戳
      scheduleTaskList
    }))
  
  console.log('分组后的任务数据:', scheduleTaskInfoList.value)
}

// 获取状态名称
const getStatusName = (status: string | number | undefined): string => {
  switch (status) {
    case 0:
    case '0':
      return '未完成'
    case 1:
    case '1':
      return '已完成'
    case 2:
    case '2':
      return '日程中'
    case 5:
    case '5':
      return '已完成'
    default:
      return '未知状态'
  }
}

// 获取时间状态颜色
const getTimeStatusColor = (scheduleTime: number): string => {
  const now = new Date()
  const currentHour = now.getHours()
  
  // 将秒级时间戳转换为 Date 对象
  const taskTime = new Date(scheduleTime * 1000)
  const taskHour = taskTime.getHours()
  
  if (taskHour < currentHour) {
    return 'bg-gray-400' // 过去时间：灰色
  } else if (taskHour === currentHour) {
    return 'bg-orange-500' // 当前时间：橙色
  } else {
    return 'bg-green-500' // 未来时间：绿色
  }
}

// 根据选中的分类过滤任务列表
const filteredScheduleTaskInfoList = computed(() => {
  // 如果没有选中任何分类，不显示任务
  if (selectedCategoryIds.value.length === 0) {
    return []
  }
  
  // 过滤每个时间分组的任务列表
  return scheduleTaskInfoList.value.map(timeGroup => ({
    ...timeGroup,
    scheduleTaskList: timeGroup.scheduleTaskList.filter((task: Task) => 
      selectedCategoryIds.value.includes(task.categoryId?.toString() || '')
    )
  })).filter(timeGroup => timeGroup.scheduleTaskList.length > 0) // 移除没有任务的时间分组
})

// 监听 props 变化，更新日期
watch(() => props.initialScheduleTime, (newScheduleTime) => {
  if (newScheduleTime) {
    console.log('收到新的 scheduleTime:', newScheduleTime)
    selectedDate.value = new Date(newScheduleTime * 1000)
  }
}, { immediate: false })

// 监听 props.initialTaskId 变化
watch(() => props.initialTaskId, (newTaskId) => {
  if (newTaskId) {
    console.log('收到新的 taskId:', newTaskId)
    selectTaskById(newTaskId)
  }
}, { immediate: false })

// 监听日期变化，重新获取任务数据
watch(selectedDate, (newDate) => {
  console.log('日期变化，重新获取任务数据:', newDate)
  fetchTaskData()
})

// 监听分类选择变化
watch(selectedCategoryIds, (newIds) => {
  console.log('选中的分类ID:', newIds)
  console.log('选中的分类数量:', newIds.length)
  
  // 重置任务选中状态
  selectedTaskId.value = null
  
  // 等待 computed 更新后再选择任务
  setTimeout(() => {
    // 如果有指定的 taskId，则优先选中该任务；否则自动选中第一个任务
    if (props.initialTaskId) {
      selectTaskById(props.initialTaskId)
    } else {
      autoSelectFirstTask()
    }
  }, 0)
}, { deep: true })

// 监听任务选中状态变化
watch(selectedTaskId, (newId) => {
  console.log('选中的任务ID:', newId)
}, { deep: true })

// 组件挂载后的操作
onMounted(() => {
  console.log('ScheduleView 组件已挂载')
  console.log('当前选中日期:', selectedDate.value)
  // 初始化加载任务数据
  fetchTaskData()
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

// 自动选中第一个任务
const autoSelectFirstTask = () => {
  // 使用过滤后的任务列表来选择第一个任务
  const firstTimeGroup = filteredScheduleTaskInfoList.value[0]
  if (firstTimeGroup && firstTimeGroup.scheduleTaskList.length > 0) {
    const firstTask = firstTimeGroup.scheduleTaskList[0]
    selectedTaskId.value = firstTask.id
    emit('select-change', firstTask.id)
    console.log('自动选中第一个任务:', firstTask.id, firstTask.title)
  } else {
    selectedTaskId.value = null
    emit('select-change', null)
    console.log('没有任务可选中')
  }
}

// 根据 taskId 选中指定任务
const selectTaskById = (taskId: number) => {
  // 在所有任务中查找指定 ID 的任务
  let found = false
  for (const timeGroup of scheduleTaskInfoList.value) {
    const task = timeGroup.scheduleTaskList.find((t: Task) => t.id === taskId)
    if (task) {
      selectedTaskId.value = taskId
      emit('select-change', taskId)
      console.log('选中指定任务:', taskId, task.title)
      found = true
      break
    }
  }
  
  if (!found) {
    console.log('未找到指定任务ID:', taskId, '自动选中第一个任务')
    // 如果没找到指定任务，则回退到选中第一个任务
    autoSelectFirstTask()
  }
}

// 切换任务选中状态（单选）
const toggleTaskSelection = (taskId: number) => {
  if (selectedTaskId.value === taskId) {
    // 如果当前任务已选中，保持选中状态不变
    console.log('任务已选中，保持选中状态:', taskId)
    return
  } else {
    // 如果当前任务未选中，则选中该任务（取消其他任务的选中状态）
    selectedTaskId.value = taskId
    emit('select-change', taskId)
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

// 公开方法供父组件调用
defineExpose({
  refreshTasks: fetchTaskData
})
</script>

<style scoped>
/* 如果需要自定义样式，可以在这里添加 */
</style>
