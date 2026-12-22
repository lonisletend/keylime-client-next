<template>
  <div class="flex flex-col h-full w-full">
    <!-- 顶部搜索栏 -->
    <div class="h-14 flex items-center pl-4 pr-8 bg-white">
      <Input 
        v-model="search"
        placeholder="搜索计划..." 
        class="focus:border-slate-200"
        @keyup.enter="handleSearch"
      />
    </div>
    <!-- 中部tab和新增按钮 -->
    <div class="h-12 flex items-center justify-between pl-4 pr-8 bg-white">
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
    <div class="flex-1 p-4 min-h-0">
      <!-- 加载状态 -->
      <div v-if="plansLoading" class="flex items-center justify-center py-8">
        <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
        <span class="ml-3 text-gray-600">加载中...</span>
      </div>
      <!-- 空数据状态 -->
      <div v-else-if="plans.length === 0" class="text-slate-400 text-center mt-10">暂无计划</div>
      <!-- 计划列表 -->
      <ScrollArea v-else class="h-full w-full">
        <div class="space-y-3 pr-4">
          <Button
            v-for="plan in plans" 
            :key="plan.id" 
            variant="outline"
            :class="[
              'p-4 rounded-lg cursor-pointer transition-all duration-200 hover:shadow-md w-full justify-start text-left h-auto',
              selectedPlanId === plan.id 
                ? 'bg-slate-100 border-slate-300 text-slate-700' 
                : 'hover:border-gray-300'
            ]"
            @click="plan.id && selectPlan(plan.id)"
          >
          <div class="space-y-3 w-full">
            <!-- 计划标题行 -->
            <div class="w-full flex items-center justify-between gap-3">
              <span class="text-xl font-semibold flex-1 min-w-0 truncate">{{ plan.title }}</span>
              <div class="flex items-center space-x-2 flex-shrink-0">
                <!-- 计划优先级和分类 -->
                <div class="flex items-center space-x-1">
                  <Badge variant="outline">
                    <span class="text-xs">{{ plan.categoryName }}</span>
                  </Badge>
                  <Badge variant="outline">
                    <span class="text-xs">{{ 'P' + plan.priority }}</span>
                  </Badge>
                </div>
                <!-- 操作菜单 -->
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" class="h-8 w-8 p-0 hover:bg-slate-100" @click.stop>
                      <EllipsisVertical class="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" class="w-40">
                    <DropdownMenuItem @click="plan.id && editPlan(plan.id)" class="cursor-pointer">
                      <Edit class="w-4 h-4 mr-2" />
                      编辑
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="plan.id && archivePlan(plan.id)" class="cursor-pointer">
                      <Archive class="w-4 h-4 mr-2" />
                      归档
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="plan.id && deletePlan(plan.id)" class="cursor-pointer text-red-600 focus:text-red-600">
                      <Trash2 class="w-4 h-4 mr-2" />
                      删除
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            <!-- 计划进度信息 -->
            <div class="w-full flex items-center justify-between">
              <div class="flex h-5 items-center justify-start space-x-4 text-slate-500">
                <span>{{ plan.statusName }}</span>
                <Separator orientation="vertical" />
                <span>{{ '剩余 ' + plan.countDownDay + ' 天' }}</span>
              </div>
              <div class="flex h-5 items-center justify-start space-x-4 text-slate-500">
                <span :class="{ 'text-[#42b983]': (plan.complNumRatio || 0) > (plan.currDayRatio || 0), 'text-[#e07a7a]': (plan.complNumRatio || 0) <= (plan.currDayRatio || 0) }">
                  {{ (plan.complNumRatio || 0) + '%' }}
                </span>
                <Separator orientation="vertical" />
                <span class="text-[#FFA62F]">{{ (plan.currDayRatio || 0) + '%' }}</span>
              </div>
            </div>
            <!-- 计划进度条 -->
            <ProgressBar :actualRatio="plan.complNumRatio || 0" :expectRatio="plan.currDayRatio || 0" class="w-full" />
            <div class="w-full flex items-center justify-between">
              <div class="flex h-5 items-center justify-start space-x-4 text-slate-500">
                <div class="flex items-center space-x-1">
                  <Play class="w-3 h-3" />
                  <span>开始：{{ plan.startTime ? formatDate(parseInt(plan.startTime.toString())) : '未设置' }}</span>
                </div>
              </div>
              <div class="flex h-5 items-center justify-start space-x-4 text-slate-500">
                <div class="flex items-center space-x-1">
                  <Calendar class="w-3 h-3" />
                  <span>结束：{{ plan.endTime ? formatDate(parseInt(plan.endTime.toString())) : '未设置' }}</span>
                </div>
              </div>
            </div>
          </div>
        </Button>
        </div>
      </ScrollArea>
    </div>

    <!-- 计划新增/编辑对话框 -->
    <Dialog v-model:open="dialogOpen">
      <DialogContent class="max-w-md">
        <DialogHeader>
          <DialogTitle>{{ dialogTitle }}</DialogTitle>
        </DialogHeader>
        
        <form @submit.prevent="savePlan" class="space-y-4">
          <!-- 计划标题 -->
          <div class="space-y-2">
            <Label for="title">计划标题</Label>
            <Input 
              id="title"
              v-model="planForm.title" 
              placeholder="请输入计划标题"
              required
            />
          </div>

          <!-- 计划描述 -->
          <div class="space-y-2">
            <Label for="description">计划描述</Label>
            <Textarea 
              id="description"
              v-model="planForm.description" 
              placeholder="请输入计划描述"
              rows="3"
            />
          </div>

          <!-- 计划分类 -->
          <div class="space-y-2">
            <Label for="category">计划分类</Label>
            <Select v-model="planForm.catId" class="w-full">
              <SelectTrigger>
                <SelectValue placeholder="请选择分类" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem 
                  v-for="category in categories" 
                  :key="category.id" 
                  :value="category.id"
                >
                  {{ category.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <!-- 优先级 -->
          <div class="space-y-2">
            <Label for="priority">优先级</Label>
            <Select v-model="planForm.priority" class="w-full">
              <SelectTrigger>
                <SelectValue placeholder="请选择优先级" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem 
                  v-for="priority in priorities" 
                  :key="priority.value" 
                  :value="priority.value"
                >
                  {{ priority.label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <!-- 计划任务数 -->
          <div class="space-y-2">
            <Label for="expNum">计划任务数</Label>
            <NumberField 
              v-model="planForm.expNum" 
              :min="1"
              class="w-full"
            >
              <NumberFieldInput 
                id="expNum"
                placeholder="请输入任务数"
              />
            </NumberField>
          </div>

          <!-- 开始时间 -->
          <div class="space-y-2">
            <Label for="startTime">开始时间</Label>
            <Popover>
              <PopoverTrigger as-child>
                <Button
                  variant="outline"
                  class="w-full justify-start text-left font-normal"
                  :class="!planForm.startTime && 'text-muted-foreground'"
                >
                  <Calendar class="mr-2 h-4 w-4" />
                  {{ planForm.startTime ? formatDisplayDate(planForm.startTime) : '请选择开始时间' }}
                </Button>
              </PopoverTrigger>
              <PopoverContent class="w-auto p-0" align="start">
                <CalendarComponent
                  v-model="startDate"
                  @update:model-value="updateStartTime"
                  mode="single"
                  :initial-focus="true"
                />
              </PopoverContent>
            </Popover>
          </div>

          <!-- 结束时间 -->
          <div class="space-y-2">
            <Label for="endTime">结束时间</Label>
            <Popover>
              <PopoverTrigger as-child>
                <Button
                  variant="outline"
                  class="w-full justify-start text-left font-normal"
                  :class="!planForm.endTime && 'text-muted-foreground'"
                >
                  <Calendar class="mr-2 h-4 w-4" />
                  {{ planForm.endTime ? formatDisplayDate(planForm.endTime) : '请选择结束时间' }}
                </Button>
              </PopoverTrigger>
              <PopoverContent class="w-auto p-0" align="start">
                <CalendarComponent
                  v-model="endDate"
                  @update:model-value="updateEndTime"
                  mode="single"
                  :initial-focus="true"
                />
              </PopoverContent>
            </Popover>
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" @click="cancelEdit">
            取消
          </Button>
          <Button type="button" @click="savePlan" :disabled="saving">
            {{ saving ? '保存中...' : '保存' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
  <Dialog v-model:open="archiveDialogOpen">
    <DialogContent class="max-w-md">
      <DialogHeader>
        <DialogTitle>确认归档计划</DialogTitle>
      </DialogHeader>
      <p class="text-sm text-muted-foreground">
        归档后计划将移动到“已归档”分类，可在该分类中查看。
      </p>
      <DialogFooter>
        <Button variant="outline" :disabled="archiveSubmitting" @click="archiveDialogOpen = false">取消</Button>
        <Button
          :disabled="archiveSubmitting"
          variant="destructive"
          @click="confirmArchivePlan"
        >
          {{ archiveSubmitting ? '归档中...' : '确认归档' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, watch, reactive, onMounted } from 'vue';
import { toast } from 'vue-sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NumberField, NumberFieldInput } from '@/components/ui/number-field';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, EllipsisVertical, Edit, Archive, Trash2, Play, Calendar } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import type { DateValue } from '@internationalized/date';
import { CalendarDate } from '@internationalized/date';

import ProgressBar from '@/components/custom/ProgressBar.vue';

import { formatDate } from '@/utils/index';
import { 
  getPlanList, 
  addPlan as apiAddPlan, 
  updatePlan as apiUpdatePlan, 
  deletePlan as apiDeletePlan, 
  archivePlan as apiArchivePlan,
  getCategoryList,
  type Plan, 
  type Category
} from '@/api';

// 定义 props 和 emits
interface Props {
  categoryId?: number | null
  initialPlanId?: number | null
}

const props = withDefaults(defineProps<Props>(), {
  categoryId: null,
  initialPlanId: null
})

// 定义事件
const emit = defineEmits<{
  selectChange: [planId: number | null]
}>()

// 搜索输入框
const search = ref('')

// 查询参数
const queryParam = reactive({
  catId: null as number | null,
  title: null as string | null,
  status: 5 as number | null,
})

// 计划数据和加载状态
const plans = ref<Plan[]>([])
const plansLoading = ref(false)

const tabs = [
  { label: '进行中', value: '5' },
  { label: '未开始', value: '0' },
  { label: '已完成', value: '15' },
  { label: '已归档', value: '50' },
  { label: '全部', value: 'all' }
]

const priorities = [
  { label: 'P0', value: 0 },
  { label: 'P1', value: 1 },
  { label: 'P2', value: 2 }
]

// 分类数据
const categories = ref<Category[]>([])

const selectedTab = ref<string>('5')
const selectedPlanId = ref<number | null>(null)

// Dialog 表单相关变量
const dialogOpen = ref(false)
const dialogTitle = ref('')
const isEditing = ref(false)
const saving = ref(false)
const archiveDialogOpen = ref(false)
const archivePlanId = ref<number | null>(null)
const archiveSubmitting = ref(false)

// 表单数据
const planForm = reactive({
  id: null as number | null,
  title: '',
  description: '',
  catId: null as number | null,
  priority: null as number | null,
  expNum: null as number | null,
  startTime: null as number | null,
  endTime: null as number | null,
})

// 日期选择器辅助变量
const startDate = ref<DateValue>()
const endDate = ref<DateValue>()

// 加载分类数据
async function loadCategories() {
  try {
    const response = await getCategoryList()
    if (response && response.code === 0 && response.data) {
      categories.value = response.data
      console.log('分类数据加载成功:', response.data)
    } else {
      console.warn('获取分类数据失败:', response?.message)
      categories.value = []
    }
  } catch (error) {
    console.error('获取分类数据出错:', error)
    categories.value = []
  }
}

// 刷新计划列表方法
async function refreshPlanList() {
  try {
    plansLoading.value = true
    console.log('刷新计划列表，查询参数:', queryParam)
    
    const response = await getPlanList(queryParam)
    
    if (response && response.code === 0 && response.data) {
      plans.value = response.data
      console.log('计划列表加载成功:', response.data)
      
      // 智能选择计划逻辑
      if (plans.value.length > 0) {
        let needToSelectFirst = true
        
        // 如果有指定的 initialPlanId，优先选中该计划
        if (props.initialPlanId) {
          const targetPlan = plans.value.find(plan => plan.id === props.initialPlanId)
          if (targetPlan) {
            selectPlan(props.initialPlanId)
            console.log('选中指定计划:', props.initialPlanId, targetPlan.title)
            needToSelectFirst = false
          } else {
            console.log('未找到指定计划ID:', props.initialPlanId, '将选择第一个计划')
          }
        }
        // 如果没有指定 initialPlanId，检查是否有已选中的计划
        else if (selectedPlanId.value) {
          const currentSelectedPlan = plans.value.find(plan => plan.id === selectedPlanId.value)
          if (currentSelectedPlan) {
            // 当前选中的计划还在列表中，保持选中状态
            needToSelectFirst = false
            console.log('保持当前选中的计划:', selectedPlanId.value)
          } else {
            console.log('当前选中的计划不在新列表中，将选择第一个计划')
          }
        }
        
        // 需要选择第一个计划的情况：1. 没有指定计划且没有选中计划 2. 指定/选中的计划不在当前列表中
        if (needToSelectFirst) {
          const firstPlan = plans.value[0]
          if (firstPlan.id) {
            selectPlan(firstPlan.id)
            console.log('自动选中第一个计划:', firstPlan.id)
          }
        }
      } else {
        // 如果计划列表为空，清除选中状态
        if (selectedPlanId.value) {
          selectedPlanId.value = null
          emit('selectChange', null)
          console.log('计划列表为空，清除选中状态')
        }
      }
    } else {
      console.warn('获取计划列表失败:', response?.message)
      plans.value = []
      // 清除选中状态
      if (selectedPlanId.value) {
        selectedPlanId.value = null
        emit('selectChange', null)
      }
    }
  } catch (error) {
    console.error('获取计划列表出错:', error)
    plans.value = []
    // 清除选中状态
    if (selectedPlanId.value) {
      selectedPlanId.value = null
      emit('selectChange', null)
    }
  } finally {
    plansLoading.value = false
  }
}

// 监听 categoryId 变化
watch(() => props.categoryId, (newCategoryId) => {
  console.log('PlanView 接收到的 categoryId 变化:', newCategoryId)
  // 更新查询参数并刷新列表
  queryParam.catId = newCategoryId
  refreshPlanList()
}, { immediate: true })

// 监听 selectedTab 变化
watch(() => selectedTab.value, (newTab) => {
  console.log('状态切换:', newTab)
  queryParam.status = newTab === 'all' ? null : parseInt(newTab)
  refreshPlanList()
})

watch(() => archiveDialogOpen.value, (open) => {
  if (!open && !archiveSubmitting.value) {
    archivePlanId.value = null
  }
})

// 监听 initialPlanId 变化
watch(() => props.initialPlanId, (newPlanId) => {
  if (newPlanId && plans.value.length > 0) {
    console.log('收到新的 planId:', newPlanId)
    selectPlanById(newPlanId)
  }
}, { immediate: false })

// 组件挂载时初始化
onMounted(() => {
  // 初始化查询参数
  queryParam.catId = props.categoryId
  // 加载初始数据
  refreshPlanList()
  // 加载分类列表
  loadCategories()
})

// 处理搜索功能
function handleSearch() {
  queryParam.title = search.value || null
  refreshPlanList()
}

function selectPlan(planId: number) {
  selectedPlanId.value = planId
  // 发出选择变化事件
  emit('selectChange', planId)
}

// 根据 planId 选中指定计划
function selectPlanById(planId: number) {
  const plan = plans.value.find(p => p.id === planId)
  if (plan) {
    selectPlan(planId)
    console.log('选中指定计划:', planId, plan.title)
  } else {
    console.log('未找到指定计划ID:', planId)
    // 如果没找到指定计划，则回退到选中第一个计划
    if (plans.value.length > 0 && plans.value[0].id) {
      selectPlan(plans.value[0].id)
      console.log('回退到第一个计划:', plans.value[0].id)
    }
  }
}

// 归档计划功能
async function archivePlan(planId: number) {
  archivePlanId.value = planId
  archiveDialogOpen.value = true
}

async function confirmArchivePlan() {
  if (!archivePlanId.value) return
  try {
    archiveSubmitting.value = true
    const response = await apiArchivePlan({ id: archivePlanId.value })
    if (response && response.code === 0) {
      console.log('计划归档成功')
      toast.success('计划归档成功')
      archiveDialogOpen.value = false
      archivePlanId.value = null
      // 刷新列表
      refreshPlanList()
    } else {
      console.error('归档计划失败:', response?.message)
      toast.error('归档计划失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('归档计划出错:', error)
    toast.error('归档计划出错')
  } finally {
    archiveSubmitting.value = false
  }
}

// 删除计划功能
async function deletePlan(planId: number) {
  console.log('删除计划:', planId)
  
  if (!confirm('确定要删除这个计划吗？此操作不可恢复！')) return

  try {
    const response = await apiDeletePlan(planId)
    if (response && response.code === 0) {
      console.log('计划删除成功')
      toast.success('计划删除成功')
      // 刷新列表
      refreshPlanList()
    } else {
      console.error('删除计划失败:', response?.message)
      toast.error('删除计划失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('删除计划出错:', error)
    toast.error('删除计划出错')
  }
}

// ============ Dialog 表单相关函数 ============

// 日期格式化函数
function formatDisplayDate(timestamp: number): string {
  return formatDate(timestamp)
}

// 重置表单
function resetForm() {
  planForm.id = null
  planForm.title = ''
  planForm.description = ''
  planForm.catId = null // 不自动设置分类，让用户手动选择
  planForm.priority = null
  planForm.expNum = null
  planForm.startTime = null
  planForm.endTime = null
  startDate.value = undefined
  endDate.value = undefined
}

// 时间戳转换函数
function dateToStartTimestamp(date: DateValue): number {
  const jsDate = new Date(date.year, date.month - 1, date.day, 0, 0, 0, 0)
  return Math.floor(jsDate.getTime() / 1000)
}

function dateToEndTimestamp(date: DateValue): number {
  const jsDate = new Date(date.year, date.month - 1, date.day, 23, 59, 59, 999)
  return Math.floor(jsDate.getTime() / 1000)
}

// 时间戳转换为 DateValue
function timestampToDateValue(timestamp: number): DateValue {
  const jsDate = new Date(timestamp * 1000)
  return new CalendarDate(jsDate.getFullYear(), jsDate.getMonth() + 1, jsDate.getDate())
}

// 更新开始时间
function updateStartTime(date: DateValue | undefined) {
  if (date) {
    startDate.value = date
    planForm.startTime = dateToStartTimestamp(date)
  } else {
    startDate.value = undefined
    planForm.startTime = null
  }
}

// 更新结束时间
function updateEndTime(date: DateValue | undefined) {
  if (date) {
    endDate.value = date
    planForm.endTime = dateToEndTimestamp(date)
  } else {
    endDate.value = undefined
    planForm.endTime = null
  }
}

// 取消编辑
function cancelEdit() {
  dialogOpen.value = false
  resetForm()
}

// 保存计划
async function savePlan() {
  console.log('savePlan 函数被调用')
  
  // 表单验证
  if (!planForm.title.trim()) {
    toast.error('请输入计划标题') // 临时使用 alert 测试
    return
  }

  if (!planForm.catId) {
    console.log('分类验证失败，当前 catId:', planForm.catId, 'props.categoryId:', props.categoryId)
    toast.error('请选择计划分类') // 临时使用 alert 测试
    return
  }

  if (planForm.priority === null || planForm.priority === undefined) {
    toast.error('请选择优先级')
    return
  }

  if (!planForm.expNum || planForm.expNum <= 0) {
    toast.error('请输入有效的任务数')
    return
  }

  if (!planForm.startTime || !planForm.endTime) {
    toast.error('请选择开始时间和结束时间')
    return
  }

  if (planForm.startTime >= planForm.endTime) {
    toast.error('结束时间必须晚于开始时间')
    return
  }

  try {
    saving.value = true

    const planData: Plan = {
      title: planForm.title,
      description: planForm.description,
      catId: planForm.catId,
      priority: planForm.priority,
      startTime: planForm.startTime,
      endTime: planForm.endTime,
      expNum: planForm.expNum,
    }

    let response
    if (planForm.id) {
      // 编辑模式
      planData.id = planForm.id
      response = await apiUpdatePlan(planData)
    } else {
      // 新增模式
      response = await apiAddPlan(planData)
    }

    if (response && response.code === 0) {
      console.log(`计划${planForm.id ? '更新' : '创建'}成功`)
      toast.success(`计划${planForm.id ? '更新' : '创建'}成功`)
      dialogOpen.value = false
      resetForm()
      // 刷新列表
      refreshPlanList()
    } else {
      console.error(`${planForm.id ? '更新' : '创建'}计划失败:`, response?.message)
      toast.error(`${planForm.id ? '更新' : '创建'}计划失败: ` + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error(`${planForm.id ? '更新' : '创建'}计划出错:`, error)
    toast.error(`${planForm.id ? '更新' : '创建'}计划出错`)
  } finally {
    saving.value = false
  }
}

// 重写新增计划函数
async function addPlan() {
  console.log('addPlan 被调用')
  
  resetForm()
  // 如果有传入分类ID，预选该分类
  if (props.categoryId) {
    planForm.catId = props.categoryId
  }
  dialogTitle.value = '新增计划'
  isEditing.value = false
  dialogOpen.value = true
}

// 重写编辑计划函数
async function editPlan(planId: number) {
  const plan = plans.value.find(p => p.id === planId)
  if (!plan) {
    toast.error('找不到要编辑的计划')
    return
  }

  // 填充表单数据
  planForm.id = plan.id || null
  planForm.title = plan.title
  planForm.description = plan.description || ''
  planForm.catId = plan.categoryId || plan.catId || null
  planForm.priority = plan.priority !== undefined ? plan.priority : null
  planForm.expNum = plan.expNum || null

  // 处理时间字段 - 兼容不同的时间格式
  if (plan.startTime) {
    const startTimestamp = typeof plan.startTime === 'string' ? parseInt(plan.startTime) : plan.startTime
    planForm.startTime = startTimestamp
    startDate.value = timestampToDateValue(startTimestamp)
  }

  if (plan.endTime) {
    const endTimestamp = typeof plan.endTime === 'string' ? parseInt(plan.endTime) : plan.endTime
    planForm.endTime = endTimestamp
    endDate.value = timestampToDateValue(endTimestamp)
  }

  dialogTitle.value = '编辑计划'
  isEditing.value = true
  dialogOpen.value = true
}
</script>

<style scoped>
</style>
