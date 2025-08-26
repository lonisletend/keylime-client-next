<template>
  <div class="h-full w-full px-4 py-2 bg-white rounded-lg overflow-hidden flex flex-col">
    <!-- 加载状态 -->
    <div v-if="planLoading" class="flex items-center justify-center py-8">
      <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
      <span class="ml-3 text-gray-600">加载中...</span>
    </div>
    
    <!-- 错误状态 -->
    <div v-else-if="planError" class="text-center py-8">
      <div class="text-red-500 mb-2">{{ planError }}</div>
    </div>
    
    <!-- 无数据状态 -->
    <div v-else-if="!plan" class="text-center py-8">
      <div class="text-gray-500">请选择一个计划查看详情</div>
    </div>
    
    <!-- 计划详情 -->
    <template v-else>
      <!-- 计划标题部分 -->
      <div class="flex items-center justify-between flex-col sm:flex-row sm:items-center gap-3 sm:gap-0 mb-6 flex-shrink-0">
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
      <div class="px-6 mb-6 flex-shrink-0">
        <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">计划描述</div>
        <div class="font-semibold text-gray-600">{{ plan.description }}</div>
      </div>

      <!-- 计划信息部分 -->
      <div class="px-6 mb-6 flex-shrink-0">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div class="flex flex-col space-y-2">
            <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">开始时间</div>
            <div class="text-lg font-semibold text-gray-800">{{ plan.startTime ? formatDate(plan.startTime) : '未设置' }}</div>
          </div>
          <div class="flex flex-col space-y-2">
            <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">结束时间</div>
            <div class="text-lg font-semibold text-gray-800">{{ plan.endTime ? formatDate(plan.endTime) : '未设置' }}</div>
          </div>
          <div class="flex flex-col space-y-2">
            <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">当前天数</div>
            <div class="text-lg font-semibold text-gray-800">{{ plan.currDay || 0 }} / {{ plan.expDay || 0 }} ({{ plan.currDayRatio || 0 }}%)</div>
          </div>
          <div class="flex flex-col space-y-2">
            <div class="text-sm font-medium text-gray-500 uppercase tracking-wide">当前进度</div>
            <div class="text-lg font-semibold text-gray-800">{{ plan.complNum || 0 }} / {{ plan.expNum || 0 }} ({{ plan.complNumRatio || 0 }}%)</div>
          </div>
        </div>
      </div>

    <!-- 任务信息部分 -->
    <div class="px-6 flex flex-col flex-1 min-h-0">
      <h2 class="flex justify-start items-center space-x-2 text-lg font-semibold text-gray-800 mb-4">
        <ListTodo class="text-[#42B983]" />
        <span>任务列表</span>
      </h2>

      <!-- 新增任务输入框 -->
      <div class="mb-4 flex-shrink-0 pr-4">
        <Input 
          ref="newTaskInput"
          v-model="newTaskTitle"
          placeholder="输入任务名称，回车创建..." 
          class="focus:border-slate-200"
          :disabled="addingTask || !props.planId"
          @keyup.enter="handleCreateTask"
        />
      </div>

      <!-- 任务加载状态 -->
      <div v-if="tasksLoading" class="flex items-center justify-center py-4 flex-1">
        <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600"></div>
        <span class="ml-2 text-gray-600 text-sm">加载任务中...</span>
      </div>

      <!-- 任务错误状态 -->
      <div v-else-if="tasksError" class="text-center py-4 flex-1 flex items-center justify-center">
        <div class="text-red-500 text-sm">{{ tasksError }}</div>
      </div>

      <!-- 任务列表 -->
      <ScrollArea v-else class="flex-1 min-h-0">
        <div class="pr-4 space-y-6">
          <!-- 未完成列表 -->
          <div class="space-y-3 mb-3">
            <div v-if="awaitTaskList.length === 0" class="text-center py-1 text-gray-500 text-sm">
              暂无未完成任务
            </div>
            <div v-else v-for="task in awaitTaskList" :key="task.id" 
            class="flex items-center justify-between px-4 py-2 bg-white border border-slate-200 rounded-sm hover:bg-gray-50 hover:border-slate-300 transition-colors duration-200 cursor-pointer">
              <div class="task-item-content">
                <div class="task-status text-[#FFA62F]">
                  <LoaderCircle class="w-6 h-6" />
                  <span>未完成</span>
                </div>
                
                <!-- 编辑状态 -->
                <div v-if="editingTask?.id === task.id" class="task-title">
                  <Popover :open="editingTask?.id === task.id">
                    <PopoverTrigger as-child>
                      <span class="task-title editing text-gray-600">{{ task.title }}</span>
                    </PopoverTrigger>
                    <PopoverContent class="w-80 p-3">
                      <div class="space-y-2">
                        <label class="text-sm font-medium text-gray-700">编辑任务标题</label>
                        <Input 
                          v-model="editTaskTitle"
                          placeholder="输入任务标题..." 
                          class="focus:border-slate-200"
                          :disabled="updatingTask"
                          @keyup.enter="handleUpdateTask"
                          @keyup.esc="cancelEditTask"
                        />
                        <div class="flex justify-end space-x-2 pt-2">
                          <Button variant="outline" size="sm" @click="cancelEditTask">
                            取消
                          </Button>
                          <Button size="sm" @click="handleUpdateTask" :disabled="updatingTask">
                            <span v-if="updatingTask" class="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></span>
                            保存
                          </Button>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                
                <!-- 安排日程状态 -->
                <div v-else-if="schedulingTask?.id === task.id" class="task-title">
                  <Popover :open="schedulingTask?.id === task.id">
                    <PopoverTrigger as-child>
                      <span class="task-title scheduling">🗓️ {{ task.title }}</span>
                    </PopoverTrigger>
                    <PopoverContent class="w-96 p-4">
                      <div class="space-y-4">
                        <div class="text-lg font-semibold text-gray-800">
                          安排日程：{{ task.title }}
                        </div>
                        
                        <!-- 日期选择 -->
                        <div class="space-y-3">
                          <label class="text-sm font-medium text-gray-700">选择日期</label>
                          
                          <!-- 日期选择器 -->
                          <div class="space-y-2">
                            <Popover v-model:open="datePopoverOpen">
                              <PopoverTrigger as-child>
                                <Button 
                                  variant="outline" 
                                  class="w-full justify-start text-left font-normal"
                                  :class="!scheduleDate && 'text-muted-foreground'"
                                >
                                  <CalendarIcon class="mr-2 h-4 w-4" />
                                  {{ scheduleDate ? formatScheduleDate(scheduleDate) : '选择日期...' }}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent class="w-auto p-0" align="start">
                                <Calendar 
                                  v-model="scheduleDate"
                                  class="rounded-md border"
                                  initial-focus
                                  v-bind="chineseLocale"
                                />
                                <!-- 快捷日期选择 -->
                                <div class="p-3 border-t space-y-1">
                                  <div class="grid grid-cols-4 gap-1">
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      class="h-8 text-xs"
                                      @click="selectQuickDate(0)"
                                    >
                                      今天
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      class="h-8 text-xs"
                                      @click="selectQuickDate(1)"
                                    >
                                      明天
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      class="h-8 text-xs"
                                      @click="selectQuickDate(7)"
                                    >
                                      下周
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      class="h-8 text-xs"
                                      @click="selectQuickDate(30)"
                                    >
                                      下月
                                    </Button>
                                  </div>
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                        </div>
                        
                        <!-- 时间选择 -->
                        <div class="space-y-2">
                          <label class="text-sm font-medium text-gray-700">选择时间</label>
                          <Select v-model="scheduleTime">
                            <SelectTrigger>
                              <SelectValue placeholder="选择时间..." />
                            </SelectTrigger>
                            <SelectContent class="max-h-[200px] overflow-y-auto">
                              <SelectItem 
                                v-for="time in timeOptions" 
                                :key="time" 
                                :value="time"
                              >
                                {{ time }}
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <!-- 操作按钮 -->
                        <div class="flex justify-end space-x-2 pt-2">
                          <Button variant="outline" size="sm" @click="cancelScheduleTask">
                            取消
                          </Button>
                          <Button 
                            size="sm" 
                            @click="submitSchedule" 
                            :disabled="!scheduleDate || !scheduleTime || submittingSchedule"
                          >
                            <span v-if="submittingSchedule" class="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></span>
                            确认安排
                          </Button>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                
                <!-- 普通显示状态 -->
                <span v-else class="task-title text-gray-600">{{ task.title }}</span>
              </div>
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

          <!-- 日程中任务列表 -->
          <div class="space-y-3 mb-3">
            <div v-if="schedulingTaskList.length === 0" class="text-center py-1 text-gray-500 text-sm">
              暂无日程中任务
            </div>
            <div v-else v-for="task in schedulingTaskList" :key="task.id" 
            class="flex items-center justify-between px-4 py-2 bg-white border border-slate-200 rounded-sm hover:bg-gray-50 hover:border-slate-300 transition-colors duration-200 cursor-pointer">
              <div class="task-item-content">
                <div class="task-status text-blue-600">
                  <CalendarClock class="w-6 h-6" />
                  <span>日程中</span>
                </div>
                
                <!-- 编辑状态 -->
                <div v-if="editingTask?.id === task.id" class="task-title">
                  <Popover :open="editingTask?.id === task.id">
                    <PopoverTrigger as-child>
                      <span class="task-title editing text-gray-600 cursor-pointer">{{ task.title }}</span>
                    </PopoverTrigger>
                    <PopoverContent class="w-80 p-3">
                      <div class="space-y-2">
                        <label class="text-sm font-medium text-gray-700">编辑任务标题</label>
                        <Input 
                          v-model="editTaskTitle"
                          placeholder="输入任务标题..." 
                          class="focus:border-slate-200"
                          :disabled="updatingTask"
                          @keyup.enter="handleUpdateTask"
                          @keyup.esc="cancelEditTask"
                        />
                        <div class="flex justify-end space-x-2 pt-2">
                          <Button variant="outline" size="sm" @click="cancelEditTask">
                            取消
                          </Button>
                          <Button size="sm" @click="handleUpdateTask" :disabled="updatingTask">
                            <span v-if="updatingTask" class="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></span>
                            保存
                          </Button>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                
                <!-- 安排日程状态 -->
                <div v-else-if="schedulingTask?.id === task.id" class="task-title">
                  <Popover :open="schedulingTask?.id === task.id">
                    <PopoverTrigger as-child>
                      <span class="task-title scheduling text-blue-600 cursor-pointer">🗓️ {{ task.title }}</span>
                    </PopoverTrigger>
                    <PopoverContent class="w-96 p-4">
                      <div class="space-y-4">
                        <div class="text-lg font-semibold text-gray-800">
                          安排日程：{{ task.title }}
                        </div>
                        
                        <!-- 日期选择 -->
                        <div class="space-y-3">
                          <label class="text-sm font-medium text-gray-700">选择日期</label>
                          
                          <!-- 日期选择器 -->
                          <div class="space-y-2">
                            <Popover v-model:open="datePopoverOpen">
                              <PopoverTrigger as-child>
                                <Button 
                                  variant="outline" 
                                  class="w-full justify-start text-left font-normal"
                                  :class="!scheduleDate && 'text-muted-foreground'"
                                >
                                  <CalendarIcon class="mr-2 h-4 w-4" />
                                  {{ scheduleDate ? formatScheduleDate(scheduleDate) : '选择日期...' }}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent class="w-auto p-0" align="start">
                                <Calendar 
                                  v-model="scheduleDate"
                                  class="rounded-md border"
                                  initial-focus
                                  v-bind="chineseLocale"
                                />
                                <!-- 快捷日期选择 -->
                                <div class="p-3 border-t space-y-1">
                                  <div class="text-xs font-medium text-gray-500 mb-2">快捷选择</div>
                                  <div class="grid grid-cols-4 gap-1">
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      class="h-8 text-xs"
                                      @click="selectQuickDate(0)"
                                    >
                                      今天
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      class="h-8 text-xs"
                                      @click="selectQuickDate(1)"
                                    >
                                      明天
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      class="h-8 text-xs"
                                      @click="selectQuickDate(7)"
                                    >
                                      下周
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      class="h-8 text-xs"
                                      @click="selectQuickDate(30)"
                                    >
                                      下月
                                    </Button>
                                  </div>
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                        </div>
                        
                        <!-- 时间选择 -->
                        <div class="space-y-2">
                          <label class="text-sm font-medium text-gray-700">选择时间</label>
                          <Select v-model="scheduleTime">
                            <SelectTrigger>
                              <SelectValue placeholder="选择时间..." />
                            </SelectTrigger>
                            <SelectContent class="max-h-[200px] overflow-y-auto">
                              <SelectItem 
                                v-for="time in timeOptions" 
                                :key="time" 
                                :value="time"
                              >
                                {{ time }}
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <!-- 操作按钮 -->
                        <div class="flex justify-end space-x-2 pt-2">
                          <Button variant="outline" size="sm" @click="cancelScheduleTask">
                            取消
                          </Button>
                          <Button 
                            size="sm" 
                            @click="submitSchedule" 
                            :disabled="!scheduleDate || !scheduleTime || submittingSchedule"
                          >
                            <span v-if="submittingSchedule" class="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></span>
                            确认安排
                          </Button>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                
                <!-- 普通显示状态 -->
                <span v-else class="task-title text-gray-600">{{ task.title }}</span>
              </div>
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
                    <LoaderCircle class="mr-2 h-4 w-4" />
                    未完成
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem @click="viewSchedule(task)">
                    <Eye class="mr-2 h-4 w-4" />
                    查看日程
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem @click="editTask(task)">
                    <Edit class="mr-2 h-4 w-4" />
                    编辑
                  </DropdownMenuItem>
                  <DropdownMenuItem @click="assignTask(task)">
                    <CalendarClock class="mr-2 h-4 w-4" />
                    重新安排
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
          <div class="space-y-3 mb-3">
            <div v-if="finishedTaskList.length === 0" class="text-center py-1 text-gray-500 text-sm">
              暂无已完成任务
            </div>
            <div v-else v-for="task in finishedTaskList" :key="task.id" 
            class="flex items-center justify-between px-4 py-2 bg-white border border-slate-200 rounded-sm hover:bg-gray-50 hover:border-slate-300 transition-colors duration-200 cursor-pointer">
              <div class="task-item-content">
                <div class="task-status text-[#42B983]">
                  <CircleCheckBig />
                  <span>已完成</span>
                </div>
                
                <!-- 编辑状态 -->
                <div v-if="editingTask?.id === task.id" class="task-title">
                  <Popover :open="editingTask?.id === task.id">
                    <PopoverTrigger as-child>
                      <span class="task-title editing text-gray-500 cursor-pointer">{{ task.title }}</span>
                    </PopoverTrigger>
                    <PopoverContent class="w-80 p-3">
                      <div class="space-y-2">
                        <label class="text-sm font-medium text-gray-700">编辑任务标题</label>
                        <Input 
                          v-model="editTaskTitle"
                          placeholder="输入任务标题..." 
                          class="focus:border-slate-200"
                          :disabled="updatingTask"
                          @keyup.enter="handleUpdateTask"
                          @keyup.esc="cancelEditTask"
                        />
                        <div class="flex justify-end space-x-2 pt-2">
                          <Button variant="outline" size="sm" @click="cancelEditTask">
                            取消
                          </Button>
                          <Button size="sm" @click="handleUpdateTask" :disabled="updatingTask">
                            <span v-if="updatingTask" class="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></span>
                            保存
                          </Button>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                
                <!-- 普通显示状态 -->
                <span v-else class="task-title text-gray-500">{{ task.title }}</span>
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
                  <DropdownMenuItem @click="viewSchedule(task)">
                    <Eye class="mr-2 h-4 w-4" />
                    查看日程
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
      </ScrollArea>
    </div>
  </template>
</div>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Badge } from '@/components/ui/badge'

const router = useRouter()

// 定义 props
interface Props {
  planId?: number | null
}

const props = withDefaults(defineProps<Props>(), {
  planId: null
})

// 从 API 导入接口和函数
import { type Task, type Plan, type TaskQueryParam, getPlan, getTaskList, addTask, updateTask, scheduleTask } from '@/api'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { CalendarDate } from '@internationalized/date'
import { 
  ListTodo, 
  LoaderCircle, 
  CircleCheckBig, 
  EllipsisVertical, 
  Edit, 
  CalendarClock, 
  Trash2,
  CalendarIcon,
  Eye
} from 'lucide-vue-next';

import { formatDate } from '@/utils/index';
import { toast } from 'vue-sonner';

// 响应式数据
const plan = ref<Plan | null>(null)
const planLoading = ref(false)
const planError = ref<string | null>(null)

// 任务数据
const awaitTaskList = ref<Task[]>([])
const schedulingTaskList = ref<Task[]>([])
const finishedTaskList = ref<Task[]>([])
const tasksLoading = ref(false)
const tasksError = ref<string | null>(null)

// 新增任务相关状态
const newTaskTitle = ref('')
const addingTask = ref(false)
const newTaskInput = ref<InstanceType<typeof Input> | null>(null)

// 编辑任务相关状态
const editingTask = ref<Task | null>(null)
const editTaskTitle = ref('')
const updatingTask = ref(false)

// 安排日程相关状态
const schedulingTask = ref<Task | null>(null)
const scheduleDate = ref<CalendarDate>()
const scheduleTime = ref('')
const submittingSchedule = ref(false)
const datePopoverOpen = ref(false)

// 生成时间选项（00:00 到 23:30，每30分钟一个选项）
const timeOptions = computed(() => {
  const options = []
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`
      options.push(timeStr)
    }
  }
  return options
})

// 中文本地化设置
const chineseLocale = {
  locale: 'zh-CN',
  weekStartsOn: 6 as const, // 周日开始
}

// 格式化日程日期显示
const formatScheduleDate = (date: CalendarDate): string => {
  const jsDate = new Date(date.year, date.month - 1, date.day)
  const dateStr = jsDate.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
  const weekStr = jsDate.toLocaleDateString('zh-CN', {
    weekday: 'short'
  })
  return `${dateStr}  ${weekStr}`
}

// 快捷日期选择
const selectQuickDate = (daysOffset: number) => {
  const targetDate = new Date()
  targetDate.setDate(targetDate.getDate() + daysOffset)
  
  scheduleDate.value = new CalendarDate(
    targetDate.getFullYear(),
    targetDate.getMonth() + 1,
    targetDate.getDate()
  )
  
  // 关闭日期选择器
  datePopoverOpen.value = false
}

// 聚焦到新任务输入框的辅助函数
function focusNewTaskInput() {
  setTimeout(() => {
    const inputElement = newTaskInput.value?.$el?.querySelector('input') || newTaskInput.value?.$el
    if (inputElement && typeof inputElement.focus === 'function') {
      inputElement.focus()
    }
  }, 100)
}

// 获取当前时间之后最接近的时间选项
const getNextAvailableTime = (): string => {
  const now = new Date()
  const currentHour = now.getHours()
  const currentMinute = now.getMinutes()
  
  // 将当前时间向上取整到下一个30分钟间隔
  let nextHour = currentHour
  let nextMinute: number
  
  if (currentMinute <= 0) {
    nextMinute = 0
  } else if (currentMinute <= 30) {
    nextMinute = 30
  } else {
    nextMinute = 0
    nextHour = (nextHour + 1) % 24
  }
  
  return `${nextHour.toString().padStart(2, '0')}:${nextMinute.toString().padStart(2, '0')}`
}

// 获取今天的日期
const getTodayDate = (): CalendarDate => {
  const now = new Date()
  return new CalendarDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

// 获取计划数据的函数
async function fetchPlanData(planId: number) {
  try {
    planLoading.value = true
    planError.value = null
    
    const response = await getPlan(planId)
    
    if (response && response.code === 0 && response.data) {
      plan.value = response.data
      console.log('计划数据加载成功:', response.data)
    } else {
      planError.value = response?.message || '获取计划数据失败'
      console.error('获取计划数据失败:', response?.message)
    }
  } catch (error) {
    planError.value = '获取计划数据出错'
    console.error('获取计划数据出错:', error)
  } finally {
    planLoading.value = false
  }
}

// 获取任务数据的函数
async function fetchTaskData(planId: number) {
  try {
    tasksLoading.value = true
    tasksError.value = null
    
    const queryParam: TaskQueryParam = {
      planId: planId
    }
    
    const response = await getTaskList(queryParam)
    
    if (response && response.code === 0 && response.data) {
      const tasks = response.data
      console.log('任务数据加载成功:', tasks)
      
      // 根据 status 分组任务
      awaitTaskList.value = tasks.filter(task => task.status === 0)
      schedulingTaskList.value = tasks.filter(task => task.status === 2)
      finishedTaskList.value = tasks.filter(task => task.status === 5)
      
      console.log('未完成任务:', awaitTaskList.value)
      console.log('日程中任务:', schedulingTaskList.value)
      console.log('已完成任务:', finishedTaskList.value)
    } else {
      tasksError.value = response?.message || '获取任务数据失败'
      console.error('获取任务数据失败:', response?.message)
      awaitTaskList.value = []
      schedulingTaskList.value = []
      finishedTaskList.value = []
    }
  } catch (error) {
    tasksError.value = '获取任务数据出错'
    console.error('获取任务数据出错:', error)
    awaitTaskList.value = []
    schedulingTaskList.value = []
    finishedTaskList.value = []
  } finally {
    tasksLoading.value = false
  }
}

// 创建新任务的函数
async function createTask() {
  if (!newTaskTitle.value.trim()) {
    toast.error('请输入任务名称')
    return
  }
  
  if (!props.planId) {
    console.error('没有选中的计划')
    toast.error('没有选中的计划')
    return
  }

  try {
    addingTask.value = true
    
    const taskData: Task = {
      planId: props.planId,
      title: newTaskTitle.value.trim()
    }
    
    const response = await addTask(taskData)
    
    if (response && response.code === 0) {
      console.log('任务创建成功:', response.data)
      toast.success('任务创建成功')
      // 清空输入框
      newTaskTitle.value = ''
      // 刷新任务列表
      await fetchTaskData(props.planId)
      // 重新聚焦到输入框，方便连续创建任务
      focusNewTaskInput()
    } else {
      console.error('创建任务失败:', response?.message)
      toast.error('创建任务失败: ' + (response?.message || '未知错误'))
      // 创建失败后也重新聚焦到输入框，方便用户修改任务名称
      focusNewTaskInput()
    }
  } catch (error) {
    console.error('创建任务出错:', error)
    toast.error('创建任务出错')
    // 出错时也重新聚焦到输入框，方便用户重试
    focusNewTaskInput()
  } finally {
    addingTask.value = false
  }
}

// 处理回车键创建任务
function handleCreateTask() {
  createTask()
}

// 更新任务的函数
async function updateExistingTask() {
  if (!editTaskTitle.value.trim()) {
    toast.error('请输入任务名称')
    return
  }
  
  if (!editingTask.value?.id) {
    console.error('没有要更新的任务')
    toast.error('没有要更新的任务')
    return
  }

  try {
    updatingTask.value = true
    
    const taskData: Task = {
      id: editingTask.value.id,
      title: editTaskTitle.value.trim()
    }
    
    const response = await updateTask(taskData)
    
    if (response && response.code === 0) {
      console.log('任务更新成功:', response.data)
      toast.success('任务更新成功')
      // 关闭编辑状态
      editingTask.value = null
      editTaskTitle.value = ''
      // 刷新任务列表
      if (props.planId) {
        await fetchTaskData(props.planId)
      }
    } else {
      console.error('更新任务失败:', response?.message)
      toast.error('更新任务失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('更新任务出错:', error)
    toast.error('更新任务出错')
  } finally {
    updatingTask.value = false
  }
}

// 处理回车键更新任务
function handleUpdateTask() {
  updateExistingTask()
}

// 开始编辑任务
function startEditTask(task: Task) {
  editingTask.value = task
  editTaskTitle.value = task.title
}

// 取消编辑任务
function cancelEditTask() {
  editingTask.value = null
  editTaskTitle.value = ''
}

// 安排日程相关函数
function startScheduleTask(task: Task) {
  schedulingTask.value = task
  scheduleDate.value = getTodayDate() // 自动设置为今天
  scheduleTime.value = getNextAvailableTime() // 自动设置为下一个可用时间
}

function cancelScheduleTask() {
  schedulingTask.value = null
  scheduleDate.value = undefined
  scheduleTime.value = ''
}

async function submitSchedule() {
  if (!schedulingTask.value?.id || !scheduleDate.value || !scheduleTime.value) {
    console.error('缺少必要的日程信息')
    toast.error('请选择日期和时间')
    return
  }

  try {
    submittingSchedule.value = true
    
    // 解析时间字符串
    const [hourStr, minuteStr] = scheduleTime.value.split(':')
    const hour = parseInt(hourStr, 10)
    const minute = parseInt(minuteStr, 10)
    
    // 将 CalendarDate 转换为 JavaScript Date 对象
    const jsDate = new Date(scheduleDate.value.year, scheduleDate.value.month - 1, scheduleDate.value.day)
    jsDate.setHours(hour, minute, 0, 0)
    
    // 转换为秒级时间戳
    const scheduleTimeStamp = Math.floor(jsDate.getTime() / 1000)
    
    const taskData: Task = {
      id: schedulingTask.value.id,
      title: schedulingTask.value.title, // 保持原标题
      scheduleTime: scheduleTimeStamp
    }
    
    const response = await scheduleTask(taskData)
    
    if (response && response.code === 0) {
      console.log('任务日程安排成功:', response.data)
      toast.success('任务日程安排成功')
      // 关闭日程安排状态
      cancelScheduleTask()
      // 刷新任务列表
      if (props.planId) {
        await fetchTaskData(props.planId)
      }
    } else {
      console.error('安排任务日程失败:', response?.message)
      toast.error('安排任务日程失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('安排任务日程出错:', error)
    toast.error('安排任务日程出错')
  } finally {
    submittingSchedule.value = false
  }
}

// 查看日程 - 跳转到日程视图
function viewSchedule(task: Task) {
  if (task.scheduleTime && task.id) {
    console.log('查看任务日程:', task)
    // 将 scheduleTime 传递给日程视图
    router.push({
      name: 'ScheduleMode',
      params: {
        scheduleTime: task.scheduleTime.toString(),
        taskId: task.id.toString()
      }
    })
  } else {
    toast.error('该任务尚未安排日程或缺少任务ID')
  }
}

// 监听 planId 变化
watch(() => props.planId, async (newPlanId) => {
  if (newPlanId) {
    // 并行获取计划数据和任务数据
    await Promise.all([
      fetchPlanData(newPlanId),
      fetchTaskData(newPlanId)
    ])
  } else {
    plan.value = null
    awaitTaskList.value = []
    schedulingTaskList.value = []
    finishedTaskList.value = []
  }
}, { immediate: true })

// 事件处理函数
const editTask = (task: Task) => {
  startEditTask(task)
}

const assignTask = (task: Task) => {
  startScheduleTask(task)
}

const deleteTask = (task: Task) => {
  console.log('删除任务:', task)
  // TODO: 显示确认删除对话框
}

</script>

<style scoped>
/* 任务项布局优化 */
.task-item-content {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  gap: 1.5rem;
}

.task-status {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.task-title {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.task-title.editing {
  cursor: pointer;
}

.task-title.scheduling {
  cursor: pointer;
  color: #2563eb;
}
</style>
