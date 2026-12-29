<template>
  <div class="w-full bg-background flex flex-col" :class="props.showBack ? '' : 'h-full overflow-hidden'">
    <!-- 移动端顶部固定返回栏（不透明背景，消除 iOS 26 顶部模糊） -->
    <header
      v-if="props.showBack"
      class="fixed top-0 inset-x-0 z-30 bg-background pt-safe border-b border-border-subtle"
    >
      <div class="max-w-3xl mx-auto h-12 px-3 flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon"
          class="h-9 w-9 -ml-1 text-foreground cursor-pointer"
          title="返回"
          @click="emit('back')"
        >
          <ChevronLeft class="h-5 w-5" />
          <span class="sr-only">返回</span>
        </Button>
      </div>
    </header>

    <!-- 桌面端顶栏（统一 56px 水平基线） -->
    <header
      v-if="!props.showBack && plan && !planLoading && !planError"
      class="h-14 px-6 border-b border-border-subtle flex items-center justify-between gap-3 flex-shrink-0"
    >
      <h1 class="text-lg font-semibold text-foreground truncate min-w-0 flex-1">
        {{ plan.title }}
      </h1>
      <div class="flex items-center gap-2 flex-shrink-0">
        <span
          v-if="plan.categoryName"
          class="inline-flex items-center gap-1.5 rounded-full border border-border bg-subtle px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
        >
          <span :class="['w-1.5 h-1.5 rounded-full shrink-0', getCategoryDotClass(plan.categoryId || plan.catId)]" />
          <span>{{ plan.categoryName }}</span>
        </span>
        <StatusBadge v-if="isLongTermPlan" tone="emerald" size="sm">
          长期
        </StatusBadge>
        <StatusBadge :tone="getPriorityMeta(plan.priority).tone" size="sm">
          {{ getPriorityMeta(plan.priority).label }}
        </StatusBadge>
      </div>
    </header>

    <!-- 加载状态 -->
    <div v-if="planLoading" class="flex-1 flex items-center justify-center">
      <StateView type="loading" title="加载计划详情..." />
    </div>

    <!-- 错误状态 -->
    <div v-else-if="planError" class="flex-1 flex items-center justify-center">
      <StateView
        type="error"
        title="获取计划失败"
        :description="planError"
        :action-label="props.planId ? '重试' : ''"
        @action="props.planId && reloadAll(props.planId)"
      />
    </div>

    <!-- 无数据状态 -->
    <div v-else-if="!plan" class="flex-1 flex items-center justify-center">
      <StateView
        type="empty"
        title="请选择一个计划"
        description="从左侧列表中选择计划查看详情与任务清单"
      />
    </div>

    <!-- 计划详情 -->
    <template v-else>
      <div class="px-4 sm:px-6 pt-3 sm:pt-4 pb-3.5 flex-shrink-0 space-y-3 border-b border-border-subtle">
        <!-- 移动端标题与分类/优先级徽章 -->
        <div v-if="props.showBack" class="flex items-start justify-between gap-3">
          <h1 class="text-lg font-semibold text-foreground leading-snug break-words flex-1 min-w-0">
            {{ plan.title }}
          </h1>
          <div class="flex items-center gap-1.5 flex-shrink-0 mt-0.5">
            <span
              v-if="plan.categoryName"
              class="inline-flex items-center gap-1.5 rounded-full border border-border bg-subtle px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
            >
              <span :class="['w-1.5 h-1.5 rounded-full shrink-0', getCategoryDotClass(plan.categoryId || plan.catId)]" />
              <span>{{ plan.categoryName }}</span>
            </span>
            <StatusBadge v-if="isLongTermPlan" tone="emerald" size="sm">
              长期
            </StatusBadge>
            <StatusBadge :tone="getPriorityMeta(plan.priority).tone" size="sm">
              {{ getPriorityMeta(plan.priority).label }}
            </StatusBadge>
          </div>
        </div>

        <!-- 计划描述 -->
        <p v-if="plan.description" class="text-sm text-muted-foreground leading-relaxed line-clamp-3">
          {{ plan.description }}
        </p>

        <!-- 计划指标（移动端 2 列 / 桌面 4 列） -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-2.5 lg:gap-3">
          <div class="rounded-lg bg-subtle px-3 py-2.5">
            <div class="text-xs text-muted-foreground">开始时间</div>
            <div class="text-sm font-semibold text-foreground mt-0.5 tabular-nums">
              {{ plan.startTime ? formatDate(plan.startTime) : '未设置' }}
            </div>
          </div>
          <div class="rounded-lg bg-subtle px-3 py-2.5">
            <div class="text-xs text-muted-foreground">结束时间</div>
            <div class="text-sm font-semibold text-foreground mt-0.5 tabular-nums">
              {{ isLongTermPlan ? '长期有效' : (plan.endTime ? formatDate(plan.endTime) : '未设置') }}
            </div>
          </div>
          <div class="rounded-lg bg-subtle px-3 py-2.5">
            <div class="text-xs text-muted-foreground">{{ isLongTermPlan ? '已进行天数' : '当前天数' }}</div>
            <div class="text-sm font-semibold text-foreground mt-0.5 tabular-nums">
              <template v-if="isLongTermPlan">{{ plan.currDay || 0 }} 天</template>
              <template v-else>
                {{ plan.currDay || 0 }} / {{ plan.expDay || 0 }}
                <span class="text-xs font-medium text-amber-600 dark:text-amber-400">
                  ({{ plan.currDayRatio || 0 }}%)
                </span>
              </template>
            </div>
          </div>
          <div class="rounded-lg bg-subtle px-3 py-2.5">
            <div class="text-xs text-muted-foreground">{{ isLongTermPlan ? '累计完成' : '当前进度' }}</div>
            <div class="text-sm font-semibold text-foreground mt-0.5 tabular-nums">
              <template v-if="isLongTermPlan">
                <span class="text-brand">{{ plan.complNum || 0 }}</span> 项
              </template>
              <template v-else>
                {{ plan.complNum || 0 }} / {{ plan.expNum || 0 }}
                <span class="text-xs font-medium text-brand">
                  ({{ plan.complNumRatio || 0 }}%)
                </span>
              </template>
            </div>
          </div>
        </div>

        <ProgressBar
          v-if="!isLongTermPlan"
          :actual-ratio="plan.complNumRatio || 0"
          :expect-ratio="plan.currDayRatio || 0"
          class="w-full"
        />
      </div>

      <!-- 任务信息部分 -->
      <div :class="isDesktop ? 'px-4 sm:px-6 pt-3 pb-2 flex flex-col flex-1 min-h-0' : 'px-4 sm:px-6 pt-3 pb-6 flex flex-col'">
        <div class="flex items-center justify-between gap-2 mb-3 flex-shrink-0">
          <h2 class="flex items-center gap-2 text-base font-semibold text-foreground">
            <ListTodo class="h-[18px] w-[18px] text-brand" />
            <span>任务列表</span>
            <span class="text-xs font-normal text-muted-foreground tabular-nums">
              ({{ awaitTaskList.length + schedulingTaskList.length + finishedTaskList.length }})
            </span>
          </h2>
          <div class="flex items-center gap-1.5 flex-shrink-0">
            <Button
              variant="outline"
              size="icon"
              class="h-8 w-8 flex-shrink-0 cursor-pointer"
              title="新增循环任务"
              :disabled="!props.planId"
              @click="openCreateRecurringRule"
            >
              <Repeat class="h-4 w-4" />
              <span class="sr-only">新增循环任务</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              class="h-8 w-8 flex-shrink-0 cursor-pointer"
              title="新增任务"
              :disabled="!props.planId"
              @click="startAddTask"
            >
              <Plus class="h-4 w-4" />
              <span class="sr-only">新增任务</span>
            </Button>
          </div>
        </div>

        <!-- 任务加载状态 -->
        <StateView v-if="tasksLoading" type="loading" title="加载任务中..." compact />

        <!-- 任务错误状态 -->
        <StateView
          v-else-if="tasksError"
          type="error"
          title="加载任务失败"
          :description="tasksError"
          :action-label="props.planId ? '重试' : ''"
          compact
          @action="props.planId && fetchTaskData(props.planId)"
        />

        <!-- 任务分组列表 -->
        <component
          :is="isDesktop ? ScrollArea : 'div'"
          v-else
          :class="isDesktop ? 'flex-1 min-h-0' : 'w-full'"
        >
          <div :class="isDesktop ? 'space-y-5 pr-1 sm:pr-3 pb-4' : 'space-y-5 pb-2'">
            <!-- 循环规则折叠区域 -->
            <section v-if="recurringRules.length > 0" class="space-y-2">
              <button
                type="button"
                class="w-full flex items-center justify-between gap-2 px-1 py-0.5 text-xs font-medium text-foreground cursor-pointer"
                @click="recurringExpanded = !recurringExpanded"
              >
                <span class="flex items-center gap-2">
                  <Repeat class="h-3.5 w-3.5 text-brand" />
                  <span>循环规则</span>
                  <span class="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] text-brand tabular-nums">
                    {{ recurringRules.length }}
                  </span>
                </span>
                <ChevronUp v-if="recurringExpanded" class="h-3.5 w-3.5 text-muted-foreground" />
                <ChevronDown v-else class="h-3.5 w-3.5 text-muted-foreground" />
              </button>

              <div v-if="recurringExpanded" class="space-y-2">
                <div
                  v-for="rule in recurringRules"
                  :key="rule.id"
                  class="flex items-center justify-between gap-2 px-3 py-2.5 bg-card border border-border rounded-lg hover:bg-subtle/70 transition-colors"
                  :class="Number(rule.status) === 0 ? 'opacity-70' : ''"
                >
                  <div class="flex-1 min-w-0 space-y-1">
                    <div class="flex items-center gap-2 min-w-0">
                      <span class="text-sm font-medium text-foreground truncate">{{ rule.title }}</span>
                      <StatusBadge :tone="Number(rule.status) === 1 ? 'emerald' : 'slate'">
                        {{ Number(rule.status) === 1 ? '启用中' : '已暂停' }}
                      </StatusBadge>
                    </div>
                    <div class="flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap tabular-nums">
                      <span>{{ formatRecurringSummary(rule) }}</span>
                      <Bell
                        v-if="rule.scheduleTimeOfDay && rule.remindEnabled !== 0"
                        class="h-3 w-3 text-brand flex-shrink-0"
                        title="已开启推送提醒"
                      />
                    </div>
                  </div>

                  <div class="flex items-center gap-0.5 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      class="h-9 w-9 cursor-pointer text-muted-foreground hover:text-foreground"
                      :title="Number(rule.status) === 1 ? '暂停规则' : '启用规则'"
                      @click="handleToggleRecurringRule(rule)"
                    >
                      <Pause v-if="Number(rule.status) === 1" class="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      <Play v-else class="h-4 w-4 text-brand" />
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger as-child>
                        <Button
                          variant="ghost"
                          size="icon"
                          class="h-9 w-9 text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          <EllipsisVertical class="h-4 w-4" />
                          <span class="sr-only">循环规则操作</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" class="w-36">
                        <DropdownMenuItem class="cursor-pointer" @click="handleGenerateRecurringNow(rule)">
                          <RefreshCw class="mr-2 h-4 w-4" />
                          立即生成
                        </DropdownMenuItem>
                        <DropdownMenuItem class="cursor-pointer" @click="openEditRecurringRule(rule)">
                          <Edit class="mr-2 h-4 w-4" />
                          编辑规则
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          class="cursor-pointer text-rose-600 focus:text-rose-600 dark:text-rose-400 dark:focus:text-rose-400"
                          @click="requestDeleteRecurringRule(rule)"
                        >
                          <Trash2 class="mr-2 h-4 w-4" />
                          删除规则
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>
            </section>

            <!-- 未完成 -->
            <section class="space-y-2">
              <div class="flex items-center gap-2 text-xs font-medium text-amber-600 dark:text-amber-400 px-1">
                <span>未完成</span>
                <span class="rounded-full bg-amber-50 dark:bg-amber-500/15 px-2 py-0.5 text-[11px] tabular-nums">
                  {{ awaitTaskList.length }}
                </span>
              </div>
              <div v-if="awaitTaskList.length === 0" class="text-center py-2 text-muted-foreground text-xs">
                暂无未完成任务
              </div>
              <TaskRow
                v-for="task in awaitTaskList"
                :key="task.id"
                :task="task"
                @toggle-complete="toggleTaskComplete"
                @edit="startEditTask"
                @schedule="startScheduleTask"
                @view-schedule="viewSchedule"
                @transfer="startTransferTask"
                @delete="requestDeleteTask"
              />
            </section>

            <!-- 日程中 -->
            <section class="space-y-2">
              <div class="flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400 px-1">
                <span>日程中</span>
                <span class="rounded-full bg-blue-50 dark:bg-blue-500/15 px-2 py-0.5 text-[11px] tabular-nums">
                  {{ schedulingTaskList.length }}
                </span>
              </div>
              <div v-if="schedulingTaskList.length === 0" class="text-center py-2 text-muted-foreground text-xs">
                暂无日程中任务
              </div>
              <TaskRow
                v-for="task in schedulingTaskList"
                :key="task.id"
                :task="task"
                @toggle-complete="toggleTaskComplete"
                @edit="startEditTask"
                @schedule="startScheduleTask"
                @view-schedule="viewSchedule"
                @transfer="startTransferTask"
                @delete="requestDeleteTask"
              />
            </section>

            <!-- 已完成 -->
            <section class="space-y-2">
              <div class="flex items-center gap-2 text-xs font-medium text-brand px-1">
                <span>已完成</span>
                <span class="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] tabular-nums">
                  {{ finishedTaskList.length }}
                </span>
              </div>
              <div v-if="finishedTaskList.length === 0" class="text-center py-2 text-muted-foreground text-xs">
                暂无已完成任务
              </div>
              <TaskRow
                v-for="task in finishedTaskList"
                :key="task.id"
                :task="task"
                @toggle-complete="toggleTaskComplete"
                @edit="startEditTask"
                @schedule="startScheduleTask"
                @view-schedule="viewSchedule"
                @transfer="startTransferTask"
                @delete="requestDeleteTask"
              />
            </section>
          </div>
        </component>
      </div>
    </template>

    <!-- 新增任务弹窗 -->
    <AdaptiveModal
      :open="addTaskModalOpen"
      title="新增任务"
      max-width-class="sm:max-w-sm"
      @update:open="(open) => { if (!open && !addingTask) cancelAddTask() }"
    >
      <div class="space-y-2 py-1">
        <Label for="new-task-title">任务标题</Label>
        <Input
          id="new-task-title"
          ref="newTaskInput"
          v-model="newTaskTitle"
          placeholder="输入任务标题..."
          class="h-10"
          :disabled="addingTask"
          @keyup.enter="createTask"
          @keyup.esc="cancelAddTask"
        />
      </div>
      <template #footer>
        <Button variant="outline" class="h-10" :disabled="addingTask" @click="cancelAddTask">取消</Button>
        <Button
          class="h-10"
          :disabled="addingTask || !newTaskTitle.trim()"
          @click="createTask"
        >
          {{ addingTask ? '添加中...' : '添加' }}
        </Button>
      </template>
    </AdaptiveModal>

    <!-- 编辑任务标题弹窗 -->
    <AdaptiveModal
      :open="Boolean(editingTask)"
      title="编辑任务标题"
      max-width-class="sm:max-w-sm"
      @update:open="(open) => { if (!open) cancelEditTask() }"
    >
      <div class="space-y-2 py-1">
        <Label for="edit-task-title">任务标题</Label>
        <Input
          id="edit-task-title"
          v-model="editTaskTitle"
          placeholder="输入任务标题..."
          class="h-10"
          :disabled="updatingTask"
          @keyup.enter="updateExistingTask"
          @keyup.esc="cancelEditTask"
        />
      </div>
      <template #footer>
        <Button variant="outline" class="h-10" @click="cancelEditTask">取消</Button>
        <Button class="h-10" :disabled="updatingTask" @click="updateExistingTask">
          {{ updatingTask ? '保存中...' : '保存' }}
        </Button>
      </template>
    </AdaptiveModal>

    <!-- 安排日程弹窗 -->
    <AdaptiveModal
      :open="Boolean(schedulingTask)"
      :title="schedulingTask ? `安排日程：${schedulingTask.title}` : '安排日程'"
      max-width-class="sm:max-w-sm"
      @update:open="(open) => { if (!open) cancelScheduleTask() }"
    >
      <div class="space-y-4 py-1">
        <!-- 快捷日期 -->
        <div class="space-y-2">
          <Label>快捷选择</Label>
          <div class="grid grid-cols-4 gap-2">
            <Button type="button" variant="outline" size="sm" class="h-9 text-xs" @click="selectQuickDate(0)">
              今天
            </Button>
            <Button type="button" variant="outline" size="sm" class="h-9 text-xs" @click="selectQuickDate(1)">
              明天
            </Button>
            <Button type="button" variant="outline" size="sm" class="h-9 text-xs" @click="selectQuickDate(7)">
              下周
            </Button>
            <Button type="button" variant="outline" size="sm" class="h-9 text-xs" @click="selectQuickDate(30)">
              下月
            </Button>
          </div>
        </div>

        <!-- 日期显示与内联日历 -->
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <Label>选择日期</Label>
            <span class="text-xs text-muted-foreground tabular-nums">
              {{ scheduleDate ? formatScheduleDate(scheduleDate) : '未选择' }}
            </span>
          </div>
          <div class="rounded-lg border border-border p-2 flex justify-center bg-subtle/50">
            <Calendar v-model="scheduleDate" v-bind="CHINESE_CALENDAR_LOCALE" />
          </div>
        </div>

        <!-- 时间选择 -->
        <div class="space-y-2">
          <Label>选择时间</Label>
          <Select v-model="scheduleTime">
            <SelectTrigger class="w-full h-10">
              <SelectValue placeholder="选择时间..." />
            </SelectTrigger>
            <SelectContent class="max-h-[220px] overflow-y-auto">
              <SelectItem v-for="time in timeOptions" :key="time" :value="time">
                {{ time }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <template #footer>
        <Button variant="outline" class="h-10" @click="cancelScheduleTask">取消</Button>
        <Button
          class="h-10"
          :disabled="!scheduleDate || !scheduleTime || submittingSchedule"
          @click="submitSchedule"
        >
          {{ submittingSchedule ? '提交中...' : '确认安排' }}
        </Button>
      </template>
    </AdaptiveModal>

    <!-- 转移任务到其他计划弹窗 -->
    <AdaptiveModal
      :open="Boolean(transferTaskTarget)"
      title="转移任务到其他计划"
      max-width-class="sm:max-w-md"
      @update:open="(open) => { if (!open && !transferringTask) cancelTransferTask() }"
    >
      <div class="space-y-3 py-1">
        <!-- 当前任务信息 -->
        <div v-if="transferTaskTarget" class="space-y-1.5">
          <div class="flex items-center gap-2 rounded-lg border border-border bg-subtle px-3 py-2 text-sm text-foreground">
            <span class="text-xs text-muted-foreground shrink-0">任务</span>
            <span class="truncate font-medium">{{ transferTaskTarget.title }}</span>
          </div>
          <p
            v-if="isTransferTaskFinished"
            class="text-xs text-amber-600 dark:text-amber-400 px-1 leading-relaxed"
          >
            该任务已完成，转移后将同步调整原计划与目标计划的完成进度。
          </p>
        </div>

        <!-- 搜索框 -->
        <div class="relative">
          <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            v-model="transferSearchKeyword"
            placeholder="搜索目标计划名称或分类..."
            class="h-10 pl-9"
            :disabled="transferPlansLoading || transferringTask"
          />
        </div>

        <!-- 可选目标计划列表 -->
        <div v-if="transferPlansLoading" class="flex items-center justify-center py-8 text-xs text-muted-foreground">
          <Loader2 class="mr-2 h-4 w-4 animate-spin text-brand" />
          加载计划列表中...
        </div>
        <div
          v-else-if="filteredTransferPlans.length === 0"
          class="py-8 text-center text-xs text-muted-foreground"
        >
          {{ transferSearchKeyword.trim() ? '未找到匹配的计划' : '暂无可转移的其他计划' }}
        </div>
        <div v-else class="max-h-64 overflow-y-auto space-y-1.5 pr-1">
          <button
            v-for="item in filteredTransferPlans"
            :key="item.id"
            type="button"
            class="w-full flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer"
            :class="
              selectedTargetPlanId === item.id
                ? 'border-brand bg-brand-soft/60'
                : 'border-border bg-card hover:bg-subtle'
            "
            :disabled="transferringTask"
            @click="selectedTargetPlanId = item.id ?? null"
          >
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex items-center gap-2 min-w-0">
                <span :class="['h-2 w-2 rounded-full shrink-0', getCategoryDotClass(item.categoryId || item.catId)]" />
                <span class="truncate text-sm font-medium text-foreground">{{ item.title }}</span>
              </div>
              <div class="flex items-center gap-2 pl-4 text-xs text-muted-foreground">
                <span v-if="item.categoryName" class="truncate max-w-[120px]">{{ item.categoryName }}</span>
                <StatusBadge :tone="getPlanStatusMeta(item.status, item.statusName).tone">
                  {{ getPlanStatusMeta(item.status, item.statusName).label }}
                </StatusBadge>
                <span class="tabular-nums">{{ Number(item.type) === 1 ? `已完成 ${item.complNum ?? 0}` : `${item.complNum ?? 0}/${item.expNum ?? 0}` }}</span>
              </div>
            </div>
            <Check
              v-if="selectedTargetPlanId === item.id"
              class="h-4 w-4 text-brand shrink-0"
            />
          </button>
        </div>
      </div>

      <template #footer>
        <Button variant="outline" class="h-10" :disabled="transferringTask" @click="cancelTransferTask">取消</Button>
        <Button
          class="h-10"
          :disabled="!selectedTargetPlanId || transferringTask"
          @click="confirmTransferTask"
        >
          {{ transferringTask ? '转移中...' : '确认转移' }}
        </Button>
      </template>
    </AdaptiveModal>

    <!-- 删除任务确认弹窗 -->
    <ConfirmModal
      :open="Boolean(deleteTaskTarget)"
      title="确认删除任务"
      :description="deleteTaskTarget ? `确定要删除任务「${deleteTaskTarget.title}」吗？删除后不可恢复。` : ''"
      :confirm-text="deletingTask ? '删除中...' : '确认删除'"
      :destructive="true"
      :loading="deletingTask"
      @update:open="(open) => { if (!open && !deletingTask) deleteTaskTarget = null }"
      @confirm="confirmDeleteTask"
    />

    <!-- 新增/编辑循环任务弹窗 -->
    <RecurringTaskModal
      v-if="props.planId"
      :open="recurringModalOpen"
      :plan-id="props.planId"
      :editing-rule="editingRecurringRule"
      @update:open="(open) => { recurringModalOpen = open; if (!open) editingRecurringRule = null }"
      @saved="handleRecurringRuleSaved"
    />

    <!-- 删除循环规则弹窗 -->
    <AdaptiveModal
      :open="Boolean(deleteRecurringTarget)"
      title="删除循环规则"
      max-width-class="sm:max-w-sm"
      @update:open="(open) => { if (!open && !deletingRecurring) deleteRecurringTarget = null }"
    >
      <div class="space-y-3 py-1">
        <p class="text-sm text-foreground leading-relaxed">
          确定要删除循环规则「{{ deleteRecurringTarget?.title }}」吗？删除后将不再自动生成新任务。
        </p>
        <button
          type="button"
          class="w-full flex items-start gap-2.5 rounded-lg border border-border bg-subtle/60 px-3 py-2.5 text-left cursor-pointer select-none hover:bg-subtle transition-colors"
          role="checkbox"
          :aria-checked="deleteFutureInstances"
          @click="deleteFutureInstances = !deleteFutureInstances"
        >
          <span
            class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors"
            :class="
              deleteFutureInstances
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-muted-foreground/40 bg-background'
            "
          >
            <Check v-if="deleteFutureInstances" class="h-3 w-3 stroke-[3]" />
          </span>
          <span class="text-xs leading-relaxed">
            <span class="block font-medium text-foreground">同时删除尚未开始的未来实例任务</span>
            <span class="block text-muted-foreground mt-0.5">已完成和历史任务不受影响</span>
          </span>
        </button>
      </div>
      <template #footer>
        <Button variant="outline" class="h-10 flex-1 sm:flex-initial cursor-pointer" :disabled="deletingRecurring" @click="deleteRecurringTarget = null">
          取消
        </Button>
        <Button
          variant="destructive"
          class="h-10 flex-1 sm:flex-initial cursor-pointer"
          :disabled="deletingRecurring"
          @click="confirmDeleteRecurringRule"
        >
          {{ deletingRecurring ? '删除中...' : '确认删除' }}
        </Button>
      </template>
    </AdaptiveModal>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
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
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  ListTodo,
  Plus,
  Check,
  Search,
  Loader2,
  Repeat,
  Bell,
  Pause,
  Play,
  EllipsisVertical,
  RefreshCw,
  Edit,
  Trash2,
} from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import AdaptiveModal from '@/components/custom/AdaptiveModal.vue'
import ConfirmModal from '@/components/custom/ConfirmModal.vue'
import ProgressBar from '@/components/custom/ProgressBar.vue'
import RecurringTaskModal from '@/components/custom/RecurringTaskModal.vue'
import StateView from '@/components/custom/StateView.vue'
import StatusBadge from '@/components/custom/StatusBadge.vue'
import TaskRow from '@/components/custom/TaskRow.vue'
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
  type Task,
  type Plan,
  type TaskQueryParam,
  type RecurringTask,
  getPlan,
  getPlanList,
  getTaskList,
  addTask,
  updateTask,
  scheduleTask,
  completeTask,
  cancelTask,
  deleteTask,
  transferTask,
  getRecurringTaskList,
  toggleRecurringTask,
  deleteRecurringTask,
  generateRecurringTaskNow,
} from '@/api'

interface Props {
  planId?: number | null
  showBack?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  planId: null,
  showBack: false,
})

const emit = defineEmits<{
  back: []
  planUpdated: []
}>()

const router = useRouter()
const { isDesktop } = useLayoutMode()
const { categoriesVersion } = useCategories()

const plan = ref<Plan | null>(null)
const planLoading = ref(false)
const planError = ref<string | null>(null)
const isLongTermPlan = computed(() => Number(plan.value?.type) === 1)

const recurringRules = ref<RecurringTask[]>([])
const recurringExpanded = ref(true)
const recurringModalOpen = ref(false)
const editingRecurringRule = ref<RecurringTask | null>(null)
const deleteRecurringTarget = ref<RecurringTask | null>(null)
const deleteFutureInstances = ref(true)
const deletingRecurring = ref(false)

const awaitTaskList = ref<Task[]>([])
const schedulingTaskList = ref<Task[]>([])
const finishedTaskList = ref<Task[]>([])
const tasksLoading = ref(false)
const tasksError = ref<string | null>(null)

const addTaskModalOpen = ref(false)
const newTaskTitle = ref('')
const addingTask = ref(false)
const newTaskInput = ref<InstanceType<typeof Input> | null>(null)

const editingTask = ref<Task | null>(null)
const editTaskTitle = ref('')
const updatingTask = ref(false)

const schedulingTask = ref<Task | null>(null)
const scheduleDate = ref<CalendarDate>()
const scheduleTime = ref('')
const submittingSchedule = ref(false)

const deleteTaskTarget = ref<Task | null>(null)
const deletingTask = ref(false)

const transferTaskTarget = ref<Task | null>(null)
const transferPlans = ref<Plan[]>([])
const transferPlansLoading = ref(false)
const transferSearchKeyword = ref('')
const selectedTargetPlanId = ref<number | null>(null)
const transferringTask = ref(false)

const isTransferTaskFinished = computed(() => {
  const s = Number(transferTaskTarget.value?.status ?? 0)
  return s === 5 || s === 1
})

const TRANSFER_STATUS_ORDER: Record<number, number> = {
  5: 0,
  0: 1,
  20: 2,
  15: 3,
}

const filteredTransferPlans = computed(() => {
  const keyword = transferSearchKeyword.value.trim().toLowerCase()
  return transferPlans.value
    .filter((p) => p.id !== undefined && p.id !== props.planId && Number(p.status) !== 50)
    .filter((p) => {
      if (!keyword) return true
      const titleMatch = (p.title || '').toLowerCase().includes(keyword)
      const categoryMatch = (p.categoryName || '').toLowerCase().includes(keyword)
      return titleMatch || categoryMatch
    })
    .sort((a, b) => {
      const orderA = TRANSFER_STATUS_ORDER[Number(a.status)] ?? 99
      const orderB = TRANSFER_STATUS_ORDER[Number(b.status)] ?? 99
      if (orderA !== orderB) return orderA - orderB
      return Number(a.priority ?? 99) - Number(b.priority ?? 99)
    })
})

const timeOptions = computed(() => {
  const options: string[] = []
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      options.push(`${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`)
    }
  }
  return options
})

const formatScheduleDate = (date: CalendarDate): string => {
  const jsDate = new Date(date.year, date.month - 1, date.day)
  const dateStr = jsDate.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const weekStr = jsDate.toLocaleDateString('zh-CN', { weekday: 'short' })
  return `${dateStr} ${weekStr}`
}

const selectQuickDate = (daysOffset: number) => {
  const targetDate = new Date()
  targetDate.setDate(targetDate.getDate() + daysOffset)
  scheduleDate.value = new CalendarDate(
    targetDate.getFullYear(),
    targetDate.getMonth() + 1,
    targetDate.getDate(),
  )
}

function focusNewTaskInput() {
  setTimeout(() => {
    const el = newTaskInput.value?.$el as HTMLElement | undefined
    const inputElement = el?.querySelector('input') || (el instanceof HTMLInputElement ? el : null)
    inputElement?.focus()
  }, 80)
}

const getNextAvailableTime = (): string => {
  const now = new Date()
  let nextHour = now.getHours()
  let nextMinute: number
  if (now.getMinutes() <= 0) {
    nextMinute = 0
  } else if (now.getMinutes() <= 30) {
    nextMinute = 30
  } else {
    nextMinute = 0
    nextHour = (nextHour + 1) % 24
  }
  return `${nextHour.toString().padStart(2, '0')}:${nextMinute.toString().padStart(2, '0')}`
}

const getTodayDate = (): CalendarDate => {
  const now = new Date()
  return new CalendarDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

async function fetchPlanData(planId: number) {
  try {
    planLoading.value = true
    planError.value = null
    const response = await getPlan(planId)
    if (response && response.code === 0 && response.data) {
      plan.value = response.data
    } else {
      planError.value = response?.message || '获取计划数据失败'
    }
  } catch (error) {
    console.error('获取计划数据出错:', error)
    planError.value = '获取计划数据出错'
  } finally {
    planLoading.value = false
  }
}

async function fetchTaskData(planId: number) {
  try {
    tasksLoading.value = true
    tasksError.value = null
    const queryParam: TaskQueryParam = { planId }
    const response = await getTaskList(queryParam)
    if (response && response.code === 0 && response.data) {
      const tasks = response.data
      awaitTaskList.value = tasks.filter((task) => Number(task.status) === 0)
      schedulingTaskList.value = tasks.filter((task) => Number(task.status) === 2)
      finishedTaskList.value = tasks.filter((task) => Number(task.status) === 5 || Number(task.status) === 1)
    } else {
      tasksError.value = response?.message || '获取任务数据失败'
      awaitTaskList.value = []
      schedulingTaskList.value = []
      finishedTaskList.value = []
    }
  } catch (error) {
    console.error('获取任务数据出错:', error)
    tasksError.value = '获取任务数据出错'
    awaitTaskList.value = []
    schedulingTaskList.value = []
    finishedTaskList.value = []
  } finally {
    tasksLoading.value = false
  }
}

async function fetchRecurringRules(planId: number) {
  try {
    const response = await getRecurringTaskList({ planId })
    if (response && response.code === 0 && Array.isArray(response.data)) {
      recurringRules.value = response.data
    } else {
      recurringRules.value = []
    }
  } catch (error) {
    console.error('获取循环规则失败:', error)
    recurringRules.value = []
  }
}

const WEEKDAY_LABELS = ['', '一', '二', '三', '四', '五', '六', '日']

function formatRecurringSummary(rule: RecurringTask): string {
  const interval = Math.max(1, Number(rule.repeatInterval) || 1)
  let repeatDesc = ''
  if (rule.repeatType === 1) {
    repeatDesc = interval === 1 ? '每天' : `每${interval}天`
  } else if (rule.repeatType === 2) {
    repeatDesc = '工作日'
  } else if (rule.repeatType === 3) {
    const days = (rule.repeatDays || '')
      .split(',')
      .map((d) => WEEKDAY_LABELS[Number(d.trim())] || '')
      .filter(Boolean)
      .map((d) => `周${d}`)
      .join('、')
    repeatDesc = interval === 1 ? `每${days}` : `每${interval}周(${days})`
  } else if (rule.repeatType === 4) {
    const parts = (rule.repeatDays || '')
      .split(',')
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean)
      .map((t) => (t === 'L' ? '月末' : `${t}号`))
      .join('、')
    repeatDesc = interval === 1 ? `每月${parts}` : `每${interval}月(${parts})`
  }

  const cycleDesc =
    rule.generateCycle === 1 ? '按天生成' : rule.generateCycle === 3 ? '按月生成' : '按周生成'

  const pieces = [repeatDesc]
  if (rule.scheduleTimeOfDay) pieces.push(rule.scheduleTimeOfDay)
  pieces.push(cycleDesc)
  return pieces.filter(Boolean).join(' · ')
}

function openCreateRecurringRule() {
  if (!props.planId) return
  editingRecurringRule.value = null
  recurringModalOpen.value = true
}

function openEditRecurringRule(rule: RecurringTask) {
  editingRecurringRule.value = rule
  recurringModalOpen.value = true
}

async function handleRecurringRuleSaved() {
  if (!props.planId) return
  await Promise.all([fetchRecurringRules(props.planId), fetchTaskData(props.planId)])
}

async function handleToggleRecurringRule(rule: RecurringTask) {
  if (!rule.id || !props.planId) return
  try {
    const response = await toggleRecurringTask(rule.id)
    if (response && response.code === 0) {
      const nextStatus = Number(response.data?.status ?? 0)
      const generated = response.data?.generatedCount ?? 0
      if (nextStatus === 1 && generated > 0) {
        toast.success(`已启用规则，并生成 ${generated} 条当前周期实例`)
      } else {
        toast.success(nextStatus === 1 ? '已启用循环规则' : '已暂停循环规则')
      }
      await Promise.all([fetchRecurringRules(props.planId), fetchTaskData(props.planId)])
    } else {
      toast.error(response?.message || '切换规则状态失败')
    }
  } catch (error) {
    console.error('切换循环规则状态失败:', error)
    toast.error('切换规则状态出错')
  }
}

async function handleGenerateRecurringNow(rule: RecurringTask) {
  if (!rule.id || !props.planId) return
  try {
    const response = await generateRecurringTaskNow(rule.id)
    if (response && response.code === 0) {
      const count = response.data ?? 0
      toast.success(count > 0 ? `已生成 ${count} 条新实例` : '当前周期实例已齐全')
      await Promise.all([fetchRecurringRules(props.planId), fetchTaskData(props.planId)])
    } else {
      toast.error(response?.message || '立即生成失败')
    }
  } catch (error) {
    console.error('立即生成循环任务失败:', error)
    toast.error('立即生成出错')
  }
}

function requestDeleteRecurringRule(rule: RecurringTask) {
  deleteRecurringTarget.value = rule
  deleteFutureInstances.value = true
}

async function confirmDeleteRecurringRule() {
  const target = deleteRecurringTarget.value
  if (!target?.id || !props.planId) return
  try {
    deletingRecurring.value = true
    const response = await deleteRecurringTask(target.id, deleteFutureInstances.value)
    if (response && response.code === 0) {
      toast.success('循环规则已删除')
      deleteRecurringTarget.value = null
      await Promise.all([fetchRecurringRules(props.planId), fetchTaskData(props.planId)])
    } else {
      toast.error(response?.message || '删除循环规则失败')
    }
  } catch (error) {
    console.error('删除循环规则失败:', error)
    toast.error('删除循环规则出错')
  } finally {
    deletingRecurring.value = false
  }
}

async function reloadAll(planId: number) {
  await Promise.all([fetchPlanData(planId), fetchTaskData(planId), fetchRecurringRules(planId)])
}

function startAddTask() {
  if (!props.planId) return
  newTaskTitle.value = ''
  addTaskModalOpen.value = true
  focusNewTaskInput()
}

function cancelAddTask() {
  addTaskModalOpen.value = false
  newTaskTitle.value = ''
}

async function createTask() {
  if (!newTaskTitle.value.trim()) {
    toast.error('请输入任务名称')
    return
  }
  if (!props.planId) {
    toast.error('没有选中的计划')
    return
  }

  try {
    addingTask.value = true
    const response = await addTask({
      planId: props.planId,
      title: newTaskTitle.value.trim(),
    })

    if (response && response.code === 0) {
      toast.success('任务创建成功')
      cancelAddTask()
      await fetchTaskData(props.planId)
    } else {
      toast.error('创建任务失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('创建任务出错:', error)
    toast.error('创建任务出错')
  } finally {
    addingTask.value = false
  }
}

async function toggleTaskComplete(task: Task) {
  if (!task.id || !props.planId) return
  const status = Number(task.status ?? 0)
  const isFinished = status === 5 || status === 1

  try {
    const response = isFinished ? await cancelTask(task.id) : await completeTask(task.id)
    if (response && response.code === 0) {
      toast.success(isFinished ? (task.scheduleTime ? '已还原为日程中' : '已恢复为未完成') : '任务已完成')
      await reloadAll(props.planId)
      emit('planUpdated')
    } else {
      toast.error((isFinished ? '取消完成' : '完成任务') + '失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('切换任务状态出错:', error)
    toast.error('更新任务状态出错')
  }
}

async function updateExistingTask() {
  if (!editTaskTitle.value.trim()) {
    toast.error('请输入任务名称')
    return
  }
  if (!editingTask.value?.id) return

  try {
    updatingTask.value = true
    const response = await updateTask({
      id: editingTask.value.id,
      title: editTaskTitle.value.trim(),
    })
    if (response && response.code === 0) {
      toast.success('任务更新成功')
      cancelEditTask()
      if (props.planId) {
        await fetchTaskData(props.planId)
      }
    } else {
      toast.error('更新任务失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('更新任务出错:', error)
    toast.error('更新任务出错')
  } finally {
    updatingTask.value = false
  }
}

function startEditTask(task: Task) {
  editingTask.value = task
  editTaskTitle.value = task.title
}

function cancelEditTask() {
  editingTask.value = null
  editTaskTitle.value = ''
}

function startScheduleTask(task: Task) {
  schedulingTask.value = task
  if (task.scheduleTime) {
    const existing = new Date(task.scheduleTime * 1000)
    scheduleDate.value = new CalendarDate(
      existing.getFullYear(),
      existing.getMonth() + 1,
      existing.getDate(),
    )
    scheduleTime.value = `${existing.getHours().toString().padStart(2, '0')}:${existing.getMinutes().toString().padStart(2, '0')}`
  } else {
    scheduleDate.value = getTodayDate()
    scheduleTime.value = getNextAvailableTime()
  }
}

function cancelScheduleTask() {
  schedulingTask.value = null
  scheduleDate.value = undefined
  scheduleTime.value = ''
}

async function submitSchedule() {
  if (!schedulingTask.value?.id || !scheduleDate.value || !scheduleTime.value) {
    toast.error('请选择日期和时间')
    return
  }

  try {
    submittingSchedule.value = true
    const [hourStr, minuteStr] = scheduleTime.value.split(':')
    const jsDate = new Date(
      scheduleDate.value.year,
      scheduleDate.value.month - 1,
      scheduleDate.value.day,
      parseInt(hourStr, 10),
      parseInt(minuteStr, 10),
      0,
      0,
    )
    const scheduleTimeStamp = Math.floor(jsDate.getTime() / 1000)

    const response = await scheduleTask({
      id: schedulingTask.value.id,
      title: schedulingTask.value.title,
      scheduleTime: scheduleTimeStamp,
    })

    if (response && response.code === 0) {
      toast.success('任务日程安排成功')
      cancelScheduleTask()
      if (props.planId) {
        await fetchTaskData(props.planId)
      }
    } else {
      toast.error('安排任务日程失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('安排任务日程出错:', error)
    toast.error('安排任务日程出错')
  } finally {
    submittingSchedule.value = false
  }
}

function requestDeleteTask(task: Task) {
  if (!task.id || !props.planId) return
  deleteTaskTarget.value = task
}

async function startTransferTask(task: Task) {
  if (!task.id || !props.planId) return
  transferTaskTarget.value = task
  selectedTargetPlanId.value = null
  transferSearchKeyword.value = ''
  transferPlansLoading.value = true
  try {
    const response = await getPlanList({})
    if (response && response.code === 0 && Array.isArray(response.data)) {
      transferPlans.value = response.data
    } else {
      transferPlans.value = []
      toast.error('加载目标计划失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('加载目标计划出错:', error)
    transferPlans.value = []
    toast.error('加载目标计划出错')
  } finally {
    transferPlansLoading.value = false
  }
}

function cancelTransferTask() {
  transferTaskTarget.value = null
  transferPlans.value = []
  transferSearchKeyword.value = ''
  selectedTargetPlanId.value = null
}

async function confirmTransferTask() {
  const target = transferTaskTarget.value
  const targetPlanId = selectedTargetPlanId.value
  if (!target?.id || !targetPlanId || !props.planId) return

  const targetPlan = transferPlans.value.find((p) => p.id === targetPlanId)
  const targetPlanTitle = targetPlan?.title || '目标计划'

  try {
    transferringTask.value = true
    const response = await transferTask(target.id, targetPlanId)
    if (response && response.code === 0) {
      toast.success(`已转移至「${targetPlanTitle}」`)
      cancelTransferTask()
      await reloadAll(props.planId)
      emit('planUpdated')
    } else {
      toast.error(response?.message || '转移任务失败')
    }
  } catch (error) {
    console.error('转移任务出错:', error)
    toast.error('转移任务出错')
  } finally {
    transferringTask.value = false
  }
}

async function confirmDeleteTask() {
  const target = deleteTaskTarget.value
  if (!target?.id || !props.planId) return

  try {
    deletingTask.value = true
    const response = await deleteTask(target.id)
    if (response && response.code === 0) {
      toast.success('任务已删除')
      deleteTaskTarget.value = null
      await reloadAll(props.planId)
      emit('planUpdated')
    } else {
      toast.error('删除任务失败: ' + (response?.message || '未知错误'))
    }
  } catch (error) {
    console.error('删除任务出错:', error)
    toast.error('删除任务出错')
  } finally {
    deletingTask.value = false
  }
}

function viewSchedule(task: Task) {
  if (!task.scheduleTime || !task.id) {
    toast.error('该任务尚未安排日程或缺少任务ID')
    return
  }
  const day = new Date(task.scheduleTime * 1000)
  day.setHours(0, 0, 0, 0)
  const dayStartSeconds = Math.floor(day.getTime() / 1000)

  router.push({
    name: 'ScheduleMode',
    params: { taskId: String(task.id) },
    query: { date: String(dayStartSeconds) },
  })
}

watch(
  () => props.planId,
  async (newPlanId) => {
    if (newPlanId) {
      await reloadAll(newPlanId)
    } else {
      plan.value = null
      recurringRules.value = []
      awaitTaskList.value = []
      schedulingTaskList.value = []
      finishedTaskList.value = []
    }
  },
  { immediate: true },
)

watch(categoriesVersion, () => {
  if (props.planId) {
    fetchPlanData(props.planId)
  }
})
</script>
