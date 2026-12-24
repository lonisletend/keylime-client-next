<template>
  <div class="flex flex-col w-full bg-white min-w-0" :class="isDesktop ? 'h-full overflow-hidden' : ''">
    <!-- 移动端顶部固定栏（不透明纯白，消除 iOS 26 顶部模糊；支持原地切换搜索栏） -->
    <header v-if="isMobile" class="fixed top-0 inset-x-0 z-30 bg-white pt-safe border-b border-slate-100">
      <div v-if="!mobileSearchOpen" class="max-w-3xl mx-auto h-12 px-4 flex items-center justify-between gap-2">
        <h1 class="text-lg font-semibold text-slate-900">计划</h1>
        <div class="flex items-center gap-2 flex-shrink-0">
          <Button
            variant="outline"
            size="icon"
            class="h-9 w-9 cursor-pointer"
            title="搜索计划"
            @click="openMobileSearch"
          >
            <Search class="w-4 h-4" />
            <span class="sr-only">搜索计划</span>
          </Button>
          <Button
            variant="outline"
            size="icon"
            class="h-9 w-9 cursor-pointer"
            title="新增计划"
            @click="addPlan"
          >
            <Plus class="w-5 h-5" />
            <span class="sr-only">新增计划</span>
          </Button>
        </div>
      </div>

      <div v-else class="max-w-3xl mx-auto h-12 px-4 flex items-center gap-2">
        <form class="flex-1 min-w-0 relative" @submit.prevent="submitMobileSearch">
          <Search class="w-4 h-4 text-slate-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            ref="mobileSearchInputRef"
            v-model="search"
            type="search"
            enterkeyhint="search"
            placeholder="搜索计划..."
            class="w-full h-9 pl-9 pr-8 rounded-lg bg-slate-100 text-base text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-slate-300/80 [&::-webkit-search-cancel-button]:appearance-none"
          />
          <button
            v-if="search"
            type="button"
            class="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
            aria-label="清空搜索"
            @click="clearSearch"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </form>
        <Button
          type="button"
          variant="ghost"
          class="h-9 px-2 text-sm text-slate-600 flex-shrink-0"
          @click="closeMobileSearch"
        >
          取消
        </Button>
      </div>
    </header>

    <!-- 移动端横向滚动分类胶囊条 -->
    <div v-if="isMobile" class="px-4 pt-2.5 pb-2 flex-shrink-0">
      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        <button
          type="button"
          class="flex-shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors border"
          :class="
            props.categoryId === null
              ? 'bg-slate-900 text-white border-slate-900 font-medium'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          "
          @click="selectMobileCategory(null)"
        >
          全部
        </button>
        <button
          v-for="cat in categories"
          :key="cat.id"
          type="button"
          class="flex-shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors border"
          :class="
            props.categoryId === cat.id
              ? 'bg-slate-900 text-white border-slate-900 font-medium'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          "
          @click="selectMobileCategory(cat.id)"
        >
          {{ cat.name }}
        </button>
      </div>
    </div>

    <!-- 桌面端顶部搜索栏 -->
    <div v-if="!isMobile" class="px-4 pt-4 pb-2 bg-white flex items-center gap-2 flex-shrink-0">
      <div class="relative flex-1 min-w-0">
        <Input
          v-model="search"
          placeholder="搜索计划..."
          class="h-10 pr-9 focus:border-slate-300"
          @keyup.enter="handleSearch"
        />
        <button
          v-if="search"
          type="button"
          class="absolute right-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          aria-label="清空搜索"
          @click="clearSearch"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>
      <Button
        variant="outline"
        size="icon"
        class="h-10 w-10 flex-shrink-0 cursor-pointer"
        title="搜索"
        @click="handleSearch"
      >
        <Search class="w-4 h-4" />
        <span class="sr-only">搜索</span>
      </Button>
      <Button
        v-if="!isMobile"
        variant="outline"
        size="icon"
        class="h-10 w-10 flex-shrink-0 cursor-pointer"
        title="新增计划"
        @click="addPlan"
      >
        <Plus class="w-4 h-4" />
        <span class="sr-only">新增计划</span>
      </Button>
    </div>

    <!-- 状态筛选 Tabs -->
    <div class="px-4 pb-3 bg-white flex-shrink-0">
      <Tabs v-model="selectedTab" class="w-full">
        <TabsList class="bg-slate-100 w-full grid grid-cols-5 h-10">
          <TabsTrigger
            v-for="tab in tabs"
            :key="tab.value"
            :value="tab.value"
            class="cursor-pointer px-1 text-xs sm:text-sm"
          >
            {{ tab.label }}
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>

    <!-- 下部计划列表 -->
    <div :class="isDesktop ? 'flex-1 min-h-0 overflow-hidden px-4 pb-4' : 'px-4 pb-4'">
      <div v-if="plansLoading" class="flex items-center justify-center py-10">
        <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600" />
        <span class="ml-3 text-slate-600 text-sm">加载中...</span>
      </div>

      <div v-else-if="plans.length === 0" class="text-slate-400 text-center py-12 text-sm">
        暂无计划，点击右上角「+」创建第一个计划
      </div>

      <component
        :is="isDesktop ? ScrollArea : 'div'"
        v-else
        :class="isDesktop ? 'h-full w-full' : 'w-full'"
      >
        <div :class="isDesktop ? 'space-y-3 pr-1 sm:pr-3 pb-2' : 'space-y-3 pb-2'">
          <div
            v-for="plan in plans"
            :key="plan.id"
            role="button"
            tabindex="0"
            :class="[
              'p-3.5 sm:p-4 rounded-xl border cursor-pointer transition-all duration-150 w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
              selectedPlanId === plan.id && !isMobile
                ? 'bg-slate-100/90 border-slate-300 shadow-xs'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs active:bg-slate-50',
            ]"
            @click="plan.id && handleCardClick(plan.id)"
            @keydown.enter="plan.id && handleCardClick(plan.id)"
          >
            <div class="space-y-2.5 w-full">
              <!-- 计划标题行 -->
              <div class="w-full flex items-center justify-between gap-2">
                <span class="text-base sm:text-lg font-semibold text-slate-900 flex-1 min-w-0 truncate">
                  {{ plan.title }}
                </span>
                <div class="flex items-center gap-1.5 flex-shrink-0">
                  <Badge variant="outline" class="text-[11px] font-normal">
                    {{ plan.categoryName }}
                  </Badge>
                  <Badge variant="outline" class="text-[11px] font-medium">
                    {{ 'P' + plan.priority }}
                  </Badge>
                  <DropdownMenu>
                    <DropdownMenuTrigger as-child>
                      <Button
                        variant="ghost"
                        size="icon"
                        class="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70"
                        @click.stop
                      >
                        <EllipsisVertical class="w-4 h-4" />
                        <span class="sr-only">计划操作</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" class="w-36" @click.stop>
                      <DropdownMenuItem @click="plan.id && editPlan(plan.id)" class="cursor-pointer">
                        <Edit class="w-4 h-4 mr-2" />
                        编辑
                      </DropdownMenuItem>
                      <DropdownMenuItem @click="plan.id && archivePlan(plan.id)" class="cursor-pointer">
                        <Archive class="w-4 h-4 mr-2" />
                        归档
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        @click="plan.id && deletePlan(plan.id)"
                        class="cursor-pointer text-red-600 focus:text-red-600"
                      >
                        <Trash2 class="w-4 h-4 mr-2" />
                        删除
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <!-- 计划进度信息 -->
              <div class="w-full flex items-center justify-between text-xs sm:text-sm text-slate-500">
                <div class="flex h-4 items-center gap-2.5 min-w-0">
                  <span class="truncate">{{ plan.statusName }}</span>
                  <Separator orientation="vertical" />
                  <span class="flex-shrink-0">{{ '剩余 ' + (plan.countDownDay ?? 0) + ' 天' }}</span>
                </div>
                <div class="flex h-4 items-center gap-2.5 flex-shrink-0 font-medium">
                  <span
                    :class="
                      (plan.complNumRatio || 0) >= (plan.currDayRatio || 0)
                        ? 'text-[#42b983]'
                        : 'text-[#e07a7a]'
                    "
                  >
                    {{ (plan.complNumRatio || 0) + '%' }}
                  </span>
                  <Separator orientation="vertical" />
                  <span class="text-[#FFA62F]">{{ (plan.currDayRatio || 0) + '%' }}</span>
                </div>
              </div>

              <!-- 计划进度条 -->
              <ProgressBar
                :actualRatio="plan.complNumRatio || 0"
                :expectRatio="plan.currDayRatio || 0"
                class="w-full"
              />

              <!-- 起止日期 -->
              <div class="w-full flex items-center justify-between gap-2 text-xs text-slate-500">
                <div class="flex items-center gap-1 min-w-0">
                  <Play class="w-3 h-3 flex-shrink-0" />
                  <span class="truncate">
                    开始：{{ plan.startTime ? formatDate(parseInt(plan.startTime.toString())) : '未设置' }}
                  </span>
                </div>
                <div class="flex items-center gap-1 min-w-0">
                  <Calendar class="w-3 h-3 flex-shrink-0" />
                  <span class="truncate">
                    结束：{{ plan.endTime ? formatDate(parseInt(plan.endTime.toString())) : '未设置' }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </component>
    </div>

    <!-- 计划新增/编辑自适应弹窗（桌面 Dialog / 移动 Bottom Drawer） -->
    <AdaptiveModal
      :open="dialogOpen"
      :title="dialogTitle"
      max-width-class="sm:max-w-md"
      @update:open="handleModalOpenChange"
    >
      <form id="plan-form" @submit.prevent="savePlan" class="space-y-4 py-1">
        <!-- 计划标题 -->
        <div class="space-y-1.5">
          <Label for="title">计划标题</Label>
          <Input
            id="title"
            v-model="planForm.title"
            placeholder="请输入计划标题"
            class="h-10"
            required
          />
        </div>

        <!-- 计划描述 -->
        <div class="space-y-1.5">
          <Label for="description">计划描述</Label>
          <Textarea
            id="description"
            v-model="planForm.description"
            placeholder="请输入计划描述"
            rows="3"
            class="text-base md:text-sm"
          />
        </div>

        <!-- 分类与优先级并排 -->
        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1.5">
            <Label for="category">计划分类</Label>
            <Select v-model="planForm.catId">
              <SelectTrigger id="category" class="w-full h-10">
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

          <div class="space-y-1.5">
            <Label for="priority">优先级</Label>
            <Select v-model="planForm.priority">
              <SelectTrigger id="priority" class="w-full h-10">
                <SelectValue placeholder="请选择" />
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
        </div>

        <!-- 计划任务数 -->
        <div class="space-y-1.5">
          <Label for="expNum">计划任务数</Label>
          <NumberField v-model="planForm.expNum" :min="1" class="w-full">
            <NumberFieldInput id="expNum" placeholder="请输入任务数" class="h-10" />
          </NumberField>
        </div>

        <!-- 开始时间 -->
        <div class="space-y-1.5">
          <Label>开始时间</Label>
          <Popover v-if="isDesktop" v-model:open="desktopStartPopoverOpen">
            <PopoverTrigger as-child>
              <Button
                type="button"
                variant="outline"
                class="w-full h-10 justify-start text-left font-normal"
                :class="!planForm.startTime && 'text-muted-foreground'"
              >
                <Calendar class="mr-2 h-4 w-4" />
                {{ planForm.startTime ? formatDisplayDate(planForm.startTime) : '请选择开始时间' }}
              </Button>
            </PopoverTrigger>
            <PopoverContent class="w-auto p-0" align="start">
              <CalendarComponent
                v-model="startDate"
                mode="single"
                :initial-focus="true"
                @update:model-value="(val) => { updateStartTime(val); desktopStartPopoverOpen = false }"
              />
            </PopoverContent>
          </Popover>

          <template v-else>
            <Button
              type="button"
              variant="outline"
              class="w-full h-10 justify-start text-left font-normal"
              :class="!planForm.startTime && 'text-muted-foreground'"
              @click="mobileOpenDatePicker = mobileOpenDatePicker === 'start' ? null : 'start'"
            >
              <Calendar class="mr-2 h-4 w-4" />
              {{ planForm.startTime ? formatDisplayDate(planForm.startTime) : '请选择开始时间' }}
            </Button>
            <div v-if="mobileOpenDatePicker === 'start'" class="rounded-lg border p-2 flex justify-center bg-slate-50/50">
              <CalendarComponent
                v-model="startDate"
                mode="single"
                @update:model-value="(val) => { updateStartTime(val); mobileOpenDatePicker = null }"
              />
            </div>
          </template>
        </div>

        <!-- 结束时间 -->
        <div class="space-y-1.5">
          <Label>结束时间</Label>
          <Popover v-if="isDesktop" v-model:open="desktopEndPopoverOpen">
            <PopoverTrigger as-child>
              <Button
                type="button"
                variant="outline"
                class="w-full h-10 justify-start text-left font-normal"
                :class="!planForm.endTime && 'text-muted-foreground'"
              >
                <Calendar class="mr-2 h-4 w-4" />
                {{ planForm.endTime ? formatDisplayDate(planForm.endTime) : '请选择结束时间' }}
              </Button>
            </PopoverTrigger>
            <PopoverContent class="w-auto p-0" align="start">
              <CalendarComponent
                v-model="endDate"
                mode="single"
                :initial-focus="true"
                @update:model-value="(val) => { updateEndTime(val); desktopEndPopoverOpen = false }"
              />
            </PopoverContent>
          </Popover>

          <template v-else>
            <Button
              type="button"
              variant="outline"
              class="w-full h-10 justify-start text-left font-normal"
              :class="!planForm.endTime && 'text-muted-foreground'"
              @click="mobileOpenDatePicker = mobileOpenDatePicker === 'end' ? null : 'end'"
            >
              <Calendar class="mr-2 h-4 w-4" />
              {{ planForm.endTime ? formatDisplayDate(planForm.endTime) : '请选择结束时间' }}
            </Button>
            <div v-if="mobileOpenDatePicker === 'end'" class="rounded-lg border p-2 flex justify-center bg-slate-50/50">
              <CalendarComponent
                v-model="endDate"
                mode="single"
                @update:model-value="(val) => { updateEndTime(val); mobileOpenDatePicker = null }"
              />
            </div>
          </template>
        </div>
      </form>

      <template #footer>
        <Button type="button" variant="outline" class="h-10" @click="cancelEdit">
          取消
        </Button>
        <Button type="button" class="h-10" :disabled="saving" @click="savePlan">
          {{ saving ? '保存中...' : '保存' }}
        </Button>
      </template>
    </AdaptiveModal>

    <!-- 归档确认自适应弹窗（桌面 Dialog / 移动 Bottom Drawer） -->
    <AdaptiveModal
      :open="archiveDialogOpen"
      title="确认归档计划"
      max-width-class="sm:max-w-md"
      @update:open="(open) => { archiveDialogOpen = open }"
    >
      <p class="text-sm text-muted-foreground py-1">
        归档后计划将移动到“已归档”分类，可在该分类中查看。
      </p>
      <template #footer>
        <Button
          type="button"
          variant="outline"
          class="h-10"
          :disabled="archiveSubmitting"
          @click="archiveDialogOpen = false"
        >
          取消
        </Button>
        <Button
          type="button"
          variant="destructive"
          class="h-10"
          :disabled="archiveSubmitting"
          @click="confirmArchivePlan"
        >
          {{ archiveSubmitting ? '归档中...' : '确认归档' }}
        </Button>
      </template>
    </AdaptiveModal>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, reactive, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { toast } from 'vue-sonner'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { NumberField, NumberFieldInput } from '@/components/ui/number-field'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar as CalendarComponent } from '@/components/ui/calendar'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus, EllipsisVertical, Edit, Archive, Trash2, Play, Calendar, Search, X } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import type { DateValue } from '@internationalized/date'
import { CalendarDate } from '@internationalized/date'

import AdaptiveModal from '@/components/custom/AdaptiveModal.vue'
import ProgressBar from '@/components/custom/ProgressBar.vue'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { useCategories } from '@/composables/useCategories'

import { formatDate } from '@/utils/index'
import {
  getPlanList,
  addPlan as apiAddPlan,
  updatePlan as apiUpdatePlan,
  deletePlan as apiDeletePlan,
  archivePlan as apiArchivePlan,
  type Plan,
} from '@/api'

interface Props {
  categoryId?: number | null
  initialPlanId?: number | null
  autoSelectFirst?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  categoryId: null,
  initialPlanId: null,
  autoSelectFirst: true,
})

const emit = defineEmits<{
  selectChange: [planId: number | null]
  'update:categoryId': [categoryId: number | null]
}>()

const { isDesktop, isMobile } = useLayoutMode()
const { categories, loadCategories } = useCategories()

const search = ref('')
const mobileSearchOpen = ref(false)
const mobileSearchInputRef = ref<HTMLInputElement | null>(null)
let mobileSearchTimer: number | null = null

const queryParam = reactive({
  catId: null as number | null,
  title: null as string | null,
  status: 5 as number | null,
})

const plans = ref<Plan[]>([])
const plansLoading = ref(false)

const tabs = [
  { label: '进行中', value: '5' },
  { label: '未开始', value: '0' },
  { label: '已完成', value: '15' },
  { label: '已归档', value: '50' },
  { label: '全部', value: 'all' },
]

const priorities = [
  { label: 'P0', value: 0 },
  { label: 'P1', value: 1 },
  { label: 'P2', value: 2 },
]

const selectedTab = ref<string>('5')
const selectedPlanId = ref<number | null>(null)

const dialogOpen = ref(false)
const dialogTitle = ref('')
const saving = ref(false)
const archiveDialogOpen = ref(false)
const archivePlanId = ref<number | null>(null)
const archiveSubmitting = ref(false)
const desktopStartPopoverOpen = ref(false)
const desktopEndPopoverOpen = ref(false)
const mobileOpenDatePicker = ref<'start' | 'end' | null>(null)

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

const startDate = ref<DateValue>()
const endDate = ref<DateValue>()

function applySelectionAfterLoad() {
  if (!props.autoSelectFirst) {
    selectedPlanId.value = props.initialPlanId
    return
  }

  if (plans.value.length === 0) {
    if (selectedPlanId.value !== null) {
      selectedPlanId.value = null
      emit('selectChange', null)
    }
    return
  }

  if (props.initialPlanId) {
    const targetPlan = plans.value.find((plan) => plan.id === props.initialPlanId)
    if (targetPlan && targetPlan.id) {
      selectPlan(targetPlan.id)
      return
    }
  }

  if (selectedPlanId.value) {
    const currentSelectedPlan = plans.value.find((plan) => plan.id === selectedPlanId.value)
    if (currentSelectedPlan) {
      return
    }
  }

  const firstPlan = plans.value[0]
  if (firstPlan.id) {
    selectPlan(firstPlan.id)
  }
}

async function refreshPlanList() {
  try {
    plansLoading.value = true
    const response = await getPlanList(queryParam)
    if (response && response.code === 0 && response.data) {
      plans.value = response.data
      applySelectionAfterLoad()
    } else {
      plans.value = []
      if (props.autoSelectFirst && selectedPlanId.value !== null) {
        selectedPlanId.value = null
        emit('selectChange', null)
      }
    }
  } catch (error) {
    console.error('获取计划列表出错:', error)
    plans.value = []
    if (props.autoSelectFirst && selectedPlanId.value !== null) {
      selectedPlanId.value = null
      emit('selectChange', null)
    }
  } finally {
    plansLoading.value = false
  }
}

function ensureSelection() {
  applySelectionAfterLoad()
}

watch(
  () => props.categoryId,
  (newCategoryId) => {
    queryParam.catId = newCategoryId
    refreshPlanList()
  },
  { immediate: true },
)

watch(
  () => selectedTab.value,
  (newTab) => {
    queryParam.status = newTab === 'all' ? null : parseInt(newTab, 10)
    refreshPlanList()
  },
)

watch(
  () => archiveDialogOpen.value,
  (open) => {
    if (!open && !archiveSubmitting.value) {
      archivePlanId.value = null
    }
  },
)

watch(
  () => props.initialPlanId,
  (newPlanId) => {
    if (newPlanId && plans.value.length > 0 && props.autoSelectFirst) {
      selectPlanById(newPlanId)
    }
  },
)

onMounted(() => {
  loadCategories()
})

onBeforeUnmount(() => {
  clearMobileSearchTimer()
})

function clearMobileSearchTimer() {
  if (mobileSearchTimer !== null) {
    window.clearTimeout(mobileSearchTimer)
    mobileSearchTimer = null
  }
}

watch(search, (value) => {
  if (!isMobile.value || !mobileSearchOpen.value) return
  clearMobileSearchTimer()
  mobileSearchTimer = window.setTimeout(() => {
    const normalized = value.trim() || null
    if (normalized !== queryParam.title) {
      queryParam.title = normalized
      refreshPlanList()
    }
  }, 300)
})

function selectMobileCategory(catId: number | null) {
  emit('update:categoryId', catId)
}

async function openMobileSearch() {
  mobileSearchOpen.value = true
  await nextTick()
  mobileSearchInputRef.value?.focus()
}

function submitMobileSearch() {
  clearMobileSearchTimer()
  handleSearch()
  mobileSearchInputRef.value?.blur()
}

function closeMobileSearch() {
  clearMobileSearchTimer()
  mobileSearchOpen.value = false
  if (search.value || queryParam.title !== null) {
    search.value = ''
    queryParam.title = null
    refreshPlanList()
  }
}

function handleSearch() {
  queryParam.title = search.value.trim() || null
  refreshPlanList()
}

function clearSearch() {
  clearMobileSearchTimer()
  search.value = ''
  queryParam.title = null
  refreshPlanList()
  if (mobileSearchOpen.value) {
    nextTick(() => {
      mobileSearchInputRef.value?.focus()
    })
  }
}

function handleCardClick(planId: number) {
  selectedPlanId.value = planId
  emit('selectChange', planId)
}

function selectPlan(planId: number) {
  selectedPlanId.value = planId
  emit('selectChange', planId)
}

function selectPlanById(planId: number) {
  const plan = plans.value.find((p) => p.id === planId)
  if (plan) {
    selectPlan(planId)
  } else if (props.autoSelectFirst && plans.value.length > 0 && plans.value[0].id) {
    selectPlan(plans.value[0].id)
  }
}

function archivePlan(planId: number) {
  archivePlanId.value = planId
  archiveDialogOpen.value = true
}

async function confirmArchivePlan() {
  if (!archivePlanId.value) return

  try {
    archiveSubmitting.value = true
    const response = await apiArchivePlan({ id: archivePlanId.value })
    if (response && response.code === 0) {
      toast.success('计划归档成功')
      archiveDialogOpen.value = false
      archivePlanId.value = null
      refreshPlanList()
    } else {
      toast.error('归档计划失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('归档计划出错:', error)
    toast.error('归档计划出错')
  } finally {
    archiveSubmitting.value = false
  }
}

async function deletePlan(planId: number) {
  if (!confirm('确定要删除这个计划吗？此操作不可恢复！')) return

  try {
    const response = await apiDeletePlan(planId)
    if (response && response.code === 0) {
      toast.success('计划删除成功')
      refreshPlanList()
    } else {
      toast.error('删除计划失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('删除计划出错:', error)
    toast.error('删除计划出错')
  }
}

function formatDisplayDate(timestamp: number): string {
  return formatDate(timestamp)
}

function resetForm() {
  planForm.id = null
  planForm.title = ''
  planForm.description = ''
  planForm.catId = null
  planForm.priority = null
  planForm.expNum = null
  planForm.startTime = null
  planForm.endTime = null
  startDate.value = undefined
  endDate.value = undefined
  mobileOpenDatePicker.value = null
  desktopStartPopoverOpen.value = false
  desktopEndPopoverOpen.value = false
}

function dateToStartTimestamp(date: DateValue): number {
  const jsDate = new Date(date.year, date.month - 1, date.day, 0, 0, 0, 0)
  return Math.floor(jsDate.getTime() / 1000)
}

function dateToEndTimestamp(date: DateValue): number {
  const jsDate = new Date(date.year, date.month - 1, date.day, 23, 59, 59, 999)
  return Math.floor(jsDate.getTime() / 1000)
}

function timestampToDateValue(timestamp: number): DateValue {
  const jsDate = new Date(timestamp * 1000)
  return new CalendarDate(jsDate.getFullYear(), jsDate.getMonth() + 1, jsDate.getDate())
}

function updateStartTime(date: DateValue | undefined) {
  if (date) {
    startDate.value = date
    planForm.startTime = dateToStartTimestamp(date)
  } else {
    startDate.value = undefined
    planForm.startTime = null
  }
}

function updateEndTime(date: DateValue | undefined) {
  if (date) {
    endDate.value = date
    planForm.endTime = dateToEndTimestamp(date)
  } else {
    endDate.value = undefined
    planForm.endTime = null
  }
}

function handleModalOpenChange(open: boolean) {
  dialogOpen.value = open
  if (!open) {
    resetForm()
  }
}

function cancelEdit() {
  dialogOpen.value = false
  resetForm()
}

async function savePlan() {
  if (!planForm.title.trim()) {
    toast.error('请输入计划标题')
    return
  }
  if (!planForm.catId) {
    toast.error('请选择计划分类')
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
      title: planForm.title.trim(),
      description: planForm.description,
      catId: planForm.catId,
      priority: planForm.priority,
      startTime: planForm.startTime,
      endTime: planForm.endTime,
      expNum: planForm.expNum,
    }

    const response = planForm.id
      ? await apiUpdatePlan({ ...planData, id: planForm.id })
      : await apiAddPlan(planData)

    if (response && response.code === 0) {
      toast.success(`计划${planForm.id ? '更新' : '创建'}成功`)
      dialogOpen.value = false
      resetForm()
      refreshPlanList()
    } else {
      toast.error(`${planForm.id ? '更新' : '创建'}计划失败: ` + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error(`${planForm.id ? '更新' : '创建'}计划出错:`, error)
    toast.error(`${planForm.id ? '更新' : '创建'}计划出错`)
  } finally {
    saving.value = false
  }
}

function addPlan() {
  resetForm()
  if (props.categoryId) {
    planForm.catId = props.categoryId
  }
  dialogTitle.value = '新增计划'
  dialogOpen.value = true
}

function editPlan(planId: number) {
  const plan = plans.value.find((p) => p.id === planId)
  if (!plan) {
    toast.error('找不到要编辑的计划')
    return
  }

  resetForm()
  planForm.id = plan.id || null
  planForm.title = plan.title
  planForm.description = plan.description || ''
  planForm.catId = plan.categoryId || plan.catId || null
  planForm.priority = plan.priority !== undefined ? plan.priority : null
  planForm.expNum = plan.expNum || null

  if (plan.startTime) {
    const startTimestamp = typeof plan.startTime === 'string' ? parseInt(plan.startTime, 10) : plan.startTime
    planForm.startTime = startTimestamp
    startDate.value = timestampToDateValue(startTimestamp)
  }

  if (plan.endTime) {
    const endTimestamp = typeof plan.endTime === 'string' ? parseInt(plan.endTime, 10) : plan.endTime
    planForm.endTime = endTimestamp
    endDate.value = timestampToDateValue(endTimestamp)
  }

  dialogTitle.value = '编辑计划'
  dialogOpen.value = true
}

defineExpose({
  refreshPlanList,
  ensureSelection,
})
</script>
