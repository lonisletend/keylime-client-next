<template>
  <div class="flex flex-col w-full bg-background min-w-0" :class="isDesktop ? 'h-full overflow-hidden' : ''">
    <!-- 移动端顶部固定栏（不透明背景，消除 iOS 26 顶部模糊；支持原地切换搜索栏） -->
    <header v-if="isMobile" class="fixed top-0 inset-x-0 z-30 bg-background pt-safe border-b border-border-subtle">
      <div v-if="!mobileSearchOpen" class="max-w-3xl mx-auto h-12 px-4 flex items-center justify-between gap-2">
        <h1 class="text-base font-semibold text-foreground">计划</h1>
        <div class="flex items-center gap-1 flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            class="h-9 w-9 text-foreground cursor-pointer"
            title="搜索计划"
            @click="openMobileSearch"
          >
            <Search class="w-[18px] h-[18px]" />
            <span class="sr-only">搜索计划</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            class="h-9 w-9 text-foreground cursor-pointer"
            title="新增计划"
            @click="addPlan"
          >
            <Plus class="w-[18px] h-[18px]" />
            <span class="sr-only">新增计划</span>
          </Button>
        </div>
      </div>

      <div v-else class="max-w-3xl mx-auto h-12 px-4 flex items-center gap-2">
        <form class="flex-1 min-w-0 relative" @submit.prevent="submitMobileSearch">
          <Search class="w-4 h-4 text-muted-foreground pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            ref="mobileSearchInputRef"
            v-model="search"
            type="search"
            enterkeyhint="search"
            placeholder="搜索计划..."
            class="w-full h-9 pl-9 pr-8 rounded-lg bg-subtle text-base text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring/50 [&::-webkit-search-cancel-button]:appearance-none"
          />
          <button
            v-if="search"
            type="button"
            class="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-accent"
            aria-label="清空搜索"
            @click="clearSearch"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </form>
        <Button
          type="button"
          variant="ghost"
          class="h-9 px-2 text-sm text-muted-foreground flex-shrink-0"
          @click="closeMobileSearch"
        >
          取消
        </Button>
      </div>
    </header>

    <!-- 移动端横向滚动分类胶囊条 -->
    <div v-if="isMobile" class="px-4 pt-3 pb-1 flex-shrink-0">
      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        <button
          type="button"
          class="flex-shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors border cursor-pointer"
          :class="
            props.categoryId === null
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card text-muted-foreground border-border hover:bg-subtle hover:text-foreground'
          "
          @click="selectMobileCategory(null)"
        >
          全部
        </button>
        <button
          v-for="cat in categories"
          :key="cat.id"
          type="button"
          class="flex-shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors border cursor-pointer"
          :class="
            props.categoryId === cat.id
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card text-muted-foreground border-border hover:bg-subtle hover:text-foreground'
          "
          @click="selectMobileCategory(cat.id)"
        >
          <span
            class="w-1.5 h-1.5 rounded-full shrink-0"
            :class="props.categoryId === cat.id ? 'bg-white/80' : getCategoryDotClass(cat.id)"
          />
          <span>{{ cat.name }}</span>
        </button>
      </div>
    </div>

    <!-- 桌面端顶部搜索栏（统一 56px 水平基线） -->
    <header
      v-if="!isMobile"
      class="h-14 px-4 border-b border-border-subtle flex items-center gap-2 flex-shrink-0"
    >
      <div class="relative flex-1 min-w-0">
        <Input
          v-model="search"
          placeholder="搜索计划..."
          class="h-9 pr-9"
          @keyup.enter="handleSearch"
        />
        <button
          v-if="search"
          type="button"
          class="absolute right-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-subtle"
          aria-label="清空搜索"
          @click="clearSearch"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>
      <Button
        variant="outline"
        size="icon"
        class="h-9 w-9 flex-shrink-0 cursor-pointer"
        title="搜索"
        @click="handleSearch"
      >
        <Search class="w-4 h-4" />
        <span class="sr-only">搜索</span>
      </Button>
      <Button
        size="icon"
        class="h-9 w-9 flex-shrink-0 cursor-pointer"
        title="新增计划"
        @click="addPlan"
      >
        <Plus class="w-4 h-4" />
        <span class="sr-only">新增计划</span>
      </Button>
    </header>

    <!-- 状态筛选 Tabs -->
    <div class="px-4 pt-3 pb-3 flex-shrink-0">
      <Tabs v-model="selectedTab" class="w-full">
        <TabsList class="bg-subtle w-full grid grid-cols-5 h-9">
          <TabsTrigger
            v-for="tab in tabs"
            :key="tab.value"
            :value="tab.value"
            class="cursor-pointer px-1 text-xs sm:text-[13px]"
          >
            {{ tab.label }}
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>

    <!-- 下部计划列表 -->
    <div :class="isDesktop ? 'flex-1 min-h-0 overflow-hidden px-4 pb-4' : 'px-4 pb-4'">
      <StateView v-if="plansLoading" type="loading" title="加载计划中..." />

      <StateView
        v-else-if="plansError"
        type="error"
        title="加载计划失败"
        :description="plansError"
        action-label="重试"
        @action="refreshPlanList"
      />

      <StateView
        v-else-if="plans.length === 0"
        type="empty"
        :title="queryParam.title ? '未找到匹配计划' : '暂无计划'"
        :description="queryParam.title ? '尝试更换关键词或清空搜索条件' : '点击下方按钮创建你的第一个计划'"
        :action-label="queryParam.title ? '清空搜索' : '新建计划'"
        @action="queryParam.title ? clearSearch() : addPlan()"
      />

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
                ? 'bg-subtle border-slate-300 dark:border-slate-600 shadow-2xs'
                : 'bg-card border-border hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs active:bg-subtle/60',
            ]"
            @click="plan.id && handleCardClick(plan.id)"
            @keydown.enter="plan.id && handleCardClick(plan.id)"
          >
            <div class="space-y-2.5 w-full">
              <!-- 计划标题行 -->
              <div class="w-full flex items-center justify-between gap-2">
                <span class="text-[15px] sm:text-base font-semibold text-foreground flex-1 min-w-0 truncate">
                  {{ plan.title }}
                </span>
                <div class="flex items-center gap-1.5 flex-shrink-0">
                  <StatusBadge :tone="getPriorityMeta(plan.priority).tone">
                    {{ getPriorityMeta(plan.priority).label }}
                  </StatusBadge>
                  <DropdownMenu>
                    <DropdownMenuTrigger as-child>
                      <Button
                        variant="ghost"
                        size="icon"
                        class="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-accent cursor-pointer"
                        @click.stop
                      >
                        <EllipsisVertical class="w-4 h-4" />
                        <span class="sr-only">计划操作</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" class="w-36">
                      <DropdownMenuItem @click="plan.id && editPlan(plan.id)" class="cursor-pointer">
                        <Edit class="w-4 h-4 mr-2" />
                        编辑
                      </DropdownMenuItem>
                      <DropdownMenuItem @click="plan.id && archivePlan(plan.id)" class="cursor-pointer">
                        <Archive class="w-4 h-4 mr-2" />
                        归档
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        @click="plan.id && requestDeletePlan(plan.id)"
                        class="cursor-pointer text-rose-600 focus:text-rose-600 dark:text-rose-400 dark:focus:text-rose-400"
                      >
                        <Trash2 class="w-4 h-4 mr-2" />
                        删除
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <!-- 分类与状态元信息行 -->
              <div class="w-full flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="inline-flex items-center gap-1.5 truncate">
                    <span
                      :class="[
                        'w-1.5 h-1.5 rounded-full shrink-0',
                        getCategoryDotClass(plan.categoryId || plan.catId),
                      ]"
                    />
                    <span class="truncate">{{ plan.categoryName }}</span>
                  </span>
                  <StatusBadge :tone="getPlanStatusMeta(plan.status, plan.statusName).tone">
                    {{ getPlanStatusMeta(plan.status, plan.statusName).label }}
                  </StatusBadge>
                  <StatusBadge v-if="Number(plan.type) === 1" tone="emerald">
                    长期
                  </StatusBadge>
                </div>
                <span class="flex-shrink-0 tabular-nums">
                  {{ Number(plan.type) === 1 ? `已进行 ${plan.currDay ?? 0} 天` : `剩余 ${plan.countDownDay ?? 0} 天` }}
                </span>
              </div>

              <!-- 计划进度条与百分比 -->
              <div v-if="Number(plan.type) === 1" class="w-full flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums pt-0.5">
                <div class="flex items-center gap-1 min-w-0">
                  <Calendar class="w-3 h-3 flex-shrink-0" />
                  <span class="truncate">
                    {{ plan.startTime ? formatDate(parseInt(plan.startTime.toString())) : '未设置' }} 起 · 长期有效
                  </span>
                </div>
                <span class="flex-shrink-0 font-medium text-brand">
                  已完成 {{ plan.complNum ?? 0 }} 项
                </span>
              </div>
              <div v-else class="space-y-1.5">
                <ProgressBar
                  :actual-ratio="plan.complNumRatio || 0"
                  :expect-ratio="plan.currDayRatio || 0"
                  class="w-full"
                />
                <div class="w-full flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                  <div class="flex items-center gap-1 min-w-0">
                    <Calendar class="w-3 h-3 flex-shrink-0" />
                    <span class="truncate">
                      {{ plan.startTime ? formatDate(parseInt(plan.startTime.toString())) : '未设置' }}
                      ~
                      {{ plan.endTime ? formatDate(parseInt(plan.endTime.toString())) : '未设置' }}
                    </span>
                  </div>
                  <div class="flex h-3.5 items-center gap-2 flex-shrink-0 font-medium">
                    <span
                      :class="
                        (plan.complNumRatio || 0) >= (plan.currDayRatio || 0)
                          ? 'text-brand'
                          : 'text-rose-600 dark:text-rose-400'
                      "
                    >
                      {{ (plan.complNumRatio || 0) + '%' }}
                    </span>
                    <Separator orientation="vertical" />
                    <span class="text-amber-600 dark:text-amber-400">
                      {{ (plan.currDayRatio || 0) + '%' }}
                    </span>
                  </div>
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
        <!-- 计划类型 -->
        <div class="space-y-1.5">
          <Label>计划类型</Label>
          <div class="grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1">
            <button
              type="button"
              class="h-9 rounded-md text-xs sm:text-sm font-medium transition-all cursor-pointer"
              :class="
                planForm.type === 0
                  ? 'bg-background text-brand shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="switchPlanType(0)"
            >
              目标计划
            </button>
            <button
              type="button"
              class="h-9 rounded-md text-xs sm:text-sm font-medium transition-all cursor-pointer"
              :class="
                planForm.type === 1
                  ? 'bg-background text-brand shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="switchPlanType(1)"
            >
              长期计划
            </button>
          </div>
          <p v-if="planForm.type === 1" class="text-[11px] text-muted-foreground leading-relaxed">
            长期计划无截止日期与任务数上限，不会自动完结或逾期，适合挂载日常循环任务。
          </p>
        </div>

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

        <!-- 计划任务数（仅目标计划） -->
        <div v-if="planForm.type === 0" class="space-y-1.5">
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
                class="w-full h-10 justify-start text-left font-normal tabular-nums"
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
                v-bind="CHINESE_CALENDAR_LOCALE"
                @update:model-value="(val) => { updateStartTime(val); desktopStartPopoverOpen = false }"
              />
            </PopoverContent>
          </Popover>

          <template v-else>
            <Button
              type="button"
              variant="outline"
              class="w-full h-10 justify-start text-left font-normal tabular-nums"
              :class="!planForm.startTime && 'text-muted-foreground'"
              @click="mobileOpenDatePicker = mobileOpenDatePicker === 'start' ? null : 'start'"
            >
              <Calendar class="mr-2 h-4 w-4" />
              {{ planForm.startTime ? formatDisplayDate(planForm.startTime) : '请选择开始时间' }}
            </Button>
            <div v-if="mobileOpenDatePicker === 'start'" class="rounded-lg border border-border p-2 flex justify-center bg-subtle/60">
              <CalendarComponent
                v-model="startDate"
                mode="single"
                v-bind="CHINESE_CALENDAR_LOCALE"
                @update:model-value="(val) => { updateStartTime(val); mobileOpenDatePicker = null }"
              />
            </div>
          </template>
        </div>

        <!-- 结束时间（仅目标计划） -->
        <div v-if="planForm.type === 0" class="space-y-1.5">
          <Label>结束时间</Label>
          <Popover v-if="isDesktop" v-model:open="desktopEndPopoverOpen">
            <PopoverTrigger as-child>
              <Button
                type="button"
                variant="outline"
                class="w-full h-10 justify-start text-left font-normal tabular-nums"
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
                v-bind="CHINESE_CALENDAR_LOCALE"
                @update:model-value="(val) => { updateEndTime(val); desktopEndPopoverOpen = false }"
              />
            </PopoverContent>
          </Popover>

          <template v-else>
            <Button
              type="button"
              variant="outline"
              class="w-full h-10 justify-start text-left font-normal tabular-nums"
              :class="!planForm.endTime && 'text-muted-foreground'"
              @click="mobileOpenDatePicker = mobileOpenDatePicker === 'end' ? null : 'end'"
            >
              <Calendar class="mr-2 h-4 w-4" />
              {{ planForm.endTime ? formatDisplayDate(planForm.endTime) : '请选择结束时间' }}
            </Button>
            <div v-if="mobileOpenDatePicker === 'end'" class="rounded-lg border border-border p-2 flex justify-center bg-subtle/60">
              <CalendarComponent
                v-model="endDate"
                mode="single"
                v-bind="CHINESE_CALENDAR_LOCALE"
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

    <!-- 归档确认弹窗 -->
    <ConfirmModal
      :open="archiveDialogOpen"
      title="确认归档计划"
      description="归档后计划将移动到“已归档”分类，可在该分类中查看。"
      :confirm-text="archiveSubmitting ? '归档中...' : '确认归档'"
      :loading="archiveSubmitting"
      @update:open="(open) => { archiveDialogOpen = open; if (!open && !archiveSubmitting) archivePlanId = null }"
      @confirm="confirmArchivePlan"
    />

    <!-- 删除确认弹窗 -->
    <ConfirmModal
      :open="deleteDialogOpen"
      title="确认删除计划"
      description="删除后该计划及其关联记录将不可恢复，请谨慎操作。"
      :confirm-text="deleteSubmitting ? '删除中...' : '确认删除'"
      :destructive="true"
      :loading="deleteSubmitting"
      @update:open="(open) => { deleteDialogOpen = open; if (!open && !deleteSubmitting) deletePlanId = null }"
      @confirm="confirmDeletePlan"
    />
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
import { Plus, EllipsisVertical, Edit, Archive, Trash2, Calendar, Search, X } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { DateValue } from '@internationalized/date'
import { CalendarDate } from '@internationalized/date'

import AdaptiveModal from '@/components/custom/AdaptiveModal.vue'
import ConfirmModal from '@/components/custom/ConfirmModal.vue'
import ProgressBar from '@/components/custom/ProgressBar.vue'
import StateView from '@/components/custom/StateView.vue'
import StatusBadge from '@/components/custom/StatusBadge.vue'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { useCategories } from '@/composables/useCategories'
import {
  CHINESE_CALENDAR_LOCALE,
  getCategoryDotClass,
  getPlanStatusMeta,
  getPriorityMeta,
} from '@/constants/ui'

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
const { categories, categoriesVersion, loadCategories } = useCategories()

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
const plansError = ref<string | null>(null)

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
const deleteDialogOpen = ref(false)
const deletePlanId = ref<number | null>(null)
const deleteSubmitting = ref(false)
const desktopStartPopoverOpen = ref(false)
const desktopEndPopoverOpen = ref(false)
const mobileOpenDatePicker = ref<'start' | 'end' | null>(null)

const planForm = reactive({
  id: null as number | null,
  type: 0,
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

let attemptedAllTabFallbackForPlanId: number | null = null

function applySelectionAfterLoad() {
  if (!props.autoSelectFirst) {
    selectedPlanId.value = props.initialPlanId
    return
  }

  if (plans.value.length === 0) {
    if (props.initialPlanId && selectedTab.value !== 'all' && attemptedAllTabFallbackForPlanId !== props.initialPlanId) {
      attemptedAllTabFallbackForPlanId = props.initialPlanId
      selectedTab.value = 'all'
      return
    }
    if (selectedPlanId.value !== null) {
      selectedPlanId.value = null
      emit('selectChange', null)
    }
    return
  }

  if (props.initialPlanId) {
    const targetPlan = plans.value.find((plan) => plan.id === props.initialPlanId)
    if (targetPlan && targetPlan.id) {
      attemptedAllTabFallbackForPlanId = null
      selectPlan(targetPlan.id)
      return
    }
    if (selectedPlanId.value === null && selectedTab.value !== 'all' && attemptedAllTabFallbackForPlanId !== props.initialPlanId) {
      attemptedAllTabFallbackForPlanId = props.initialPlanId
      selectedTab.value = 'all'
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
    plansError.value = null
    const response = await getPlanList(queryParam)
    if (response && response.code === 0 && response.data) {
      plans.value = response.data
      applySelectionAfterLoad()
    } else {
      plans.value = []
      plansError.value = response?.message || '获取计划列表失败'
      if (props.autoSelectFirst && selectedPlanId.value !== null) {
        selectedPlanId.value = null
        emit('selectChange', null)
      }
    }
  } catch (error) {
    console.error('获取计划列表出错:', error)
    plans.value = []
    plansError.value = '网络异常，请稍后重试'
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

watch(categoriesVersion, () => {
  refreshPlanList()
})

watch(
  () => selectedTab.value,
  (newTab) => {
    queryParam.status = newTab === 'all' ? null : parseInt(newTab, 10)
    refreshPlanList()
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

function requestDeletePlan(planId: number) {
  deletePlanId.value = planId
  deleteDialogOpen.value = true
}

async function confirmDeletePlan() {
  if (!deletePlanId.value) return

  try {
    deleteSubmitting.value = true
    const response = await apiDeletePlan(deletePlanId.value)
    if (response && response.code === 0) {
      toast.success('计划删除成功')
      deleteDialogOpen.value = false
      deletePlanId.value = null
      refreshPlanList()
    } else {
      toast.error('删除计划失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('删除计划出错:', error)
    toast.error('删除计划出错')
  } finally {
    deleteSubmitting.value = false
  }
}

function formatDisplayDate(timestamp: number): string {
  return formatDate(timestamp)
}

function resetForm() {
  planForm.id = null
  planForm.type = 0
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

function switchPlanType(type: number) {
  planForm.type = type
  if (type === 1 && !planForm.startTime) {
    const now = new Date()
    const today = new CalendarDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
    updateStartTime(today)
  }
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
  if (planForm.type === 1) {
    if (!planForm.startTime) {
      toast.error('请选择开始时间')
      return
    }
  } else {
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
  }

  try {
    saving.value = true
    const planData: Plan = {
      type: planForm.type,
      title: planForm.title.trim(),
      description: planForm.description,
      catId: planForm.catId,
      priority: planForm.priority,
      startTime: planForm.startTime,
      endTime: planForm.type === 1 ? 0 : (planForm.endTime ?? 0),
      expNum: planForm.type === 1 ? 0 : (planForm.expNum ?? 0),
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
  planForm.type = Number(plan.type) === 1 ? 1 : 0
  planForm.title = plan.title
  planForm.description = plan.description || ''
  planForm.catId = plan.categoryId || plan.catId || null
  planForm.priority = plan.priority !== undefined ? plan.priority : null
  planForm.expNum = planForm.type === 1 ? null : (plan.expNum || null)

  if (plan.startTime) {
    const startTimestamp = typeof plan.startTime === 'string' ? parseInt(plan.startTime, 10) : plan.startTime
    planForm.startTime = startTimestamp
    startDate.value = timestampToDateValue(startTimestamp)
  }

  if (planForm.type === 0 && plan.endTime) {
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
