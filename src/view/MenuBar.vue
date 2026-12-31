<template>
  <div class="w-full h-full flex flex-col bg-background rounded-2xl border border-border/80 shadow-2xs overflow-hidden">
    <!-- 顶部 Logo 与折叠按钮（统一 56px 水平基线） -->
    <div
      class="h-14 flex items-center flex-shrink-0 border-b border-border-subtle"
      :class="props.collapsed ? 'justify-center px-2' : 'justify-between px-4'"
    >
      <div v-if="!props.collapsed" class="flex items-center min-w-0">
        <img src="@/assets/logo.png" alt="Logo" class="h-7 w-7 flex-shrink-0" />
        <span class="ml-2 text-lg font-semibold tracking-tight text-foreground truncate">Keylime</span>
      </div>
      <Button
        variant="ghost"
        size="icon"
        class="h-8 w-8 text-muted-foreground hover:text-foreground flex-shrink-0 cursor-pointer"
        :title="props.collapsed ? '展开侧边栏' : '收起侧边栏'"
        @click="toggleSidebar"
      >
        <PanelLeftOpen v-if="props.collapsed" class="w-4 h-4" />
        <PanelLeftClose v-else class="w-4 h-4" />
      </Button>
    </div>

    <!-- 分类与模式导航 -->
    <div class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
      <ul :class="props.collapsed ? 'p-2 space-y-1.5' : 'p-3 space-y-1'">
        <li>
          <Button
            variant="ghost"
            :class="[
              'w-full cursor-pointer transition-colors',
              props.collapsed ? 'justify-center px-0 h-10' : 'justify-start h-10 px-3 text-sm',
              allActive
                ? 'bg-brand-soft text-brand hover:bg-brand-soft hover:text-brand font-medium'
                : 'text-muted-foreground hover:bg-subtle hover:text-foreground',
            ]"
            title="全部计划"
            @click="selectAll"
          >
            <HomeIcon :class="['w-4 h-4 flex-shrink-0', props.collapsed ? '' : 'mr-2.5']" />
            <span v-if="!props.collapsed" class="truncate">全部计划</span>
          </Button>
        </li>

        <li>
          <div class="h-px bg-border-subtle my-2" />
        </li>

        <li v-if="!props.collapsed" class="flex items-center justify-between px-3 pt-1 pb-0.5">
          <span class="text-xs font-medium text-muted-foreground">计划分类</span>
          <button
            type="button"
            class="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground transition-colors cursor-pointer"
            title="管理分类"
            aria-label="管理分类"
            @click="categoryManageOpen = true"
          >
            <SlidersHorizontal class="w-3.5 h-3.5" />
          </button>
        </li>

        <template v-if="categoriesLoading">
          <li class="flex items-center justify-center py-4">
            <Loader2 class="animate-spin h-4 w-4 text-brand" />
            <span v-if="!props.collapsed" class="ml-2 text-xs text-muted-foreground">加载中...</span>
          </li>
        </template>
        <template v-else-if="categories.length === 0">
          <li v-if="!props.collapsed" class="text-center py-3">
            <span class="text-xs text-muted-foreground">暂无分类</span>
          </li>
        </template>
        <template v-else>
          <li v-for="cat in categories" :key="cat.id">
            <Button
              variant="ghost"
              :class="[
                'w-full cursor-pointer transition-colors',
                props.collapsed ? 'justify-center px-0 h-10' : 'justify-start h-10 px-3 text-sm',
                selectedCategoryId === cat.id
                  ? 'bg-brand-soft text-brand hover:bg-brand-soft hover:text-brand font-medium'
                  : 'text-muted-foreground hover:bg-subtle hover:text-foreground',
              ]"
              :title="cat.name"
              @click="selectCategory(cat.id)"
            >
              <span
                :class="[
                  'w-2 h-2 rounded-full flex-shrink-0',
                  getCategoryDotClass(cat.id),
                  props.collapsed ? '' : 'mr-2.5',
                ]"
              />
              <span v-if="!props.collapsed" class="truncate flex-1 text-left">{{ cat.name }}</span>
            </Button>
          </li>
        </template>

        <li>
          <div class="h-px bg-border-subtle my-2" />
        </li>

        <li>
          <Button
            variant="ghost"
            :class="[
              'w-full cursor-pointer transition-colors',
              props.collapsed ? 'justify-center px-0 h-10' : 'justify-start h-10 px-3 text-sm',
              scheduleActive
                ? 'bg-brand-soft text-brand hover:bg-brand-soft hover:text-brand font-medium'
                : 'text-muted-foreground hover:bg-subtle hover:text-foreground',
            ]"
            title="日程视图"
            @click="selectSchedule"
          >
            <CalendarCheck :class="['w-4 h-4 flex-shrink-0', props.collapsed ? '' : 'mr-2.5']" />
            <span v-if="!props.collapsed" class="truncate">日程视图</span>
          </Button>
        </li>
      </ul>
    </div>

    <!-- 底部番茄钟全局入口 -->
    <div
      class="border-t border-border-subtle flex-shrink-0"
      :class="props.collapsed ? 'p-2 flex justify-center' : 'px-3 py-2.5'"
    >
      <SidebarPomodoro :collapsed="props.collapsed" />
    </div>

    <!-- 底部用户信息 -->
    <div class="border-t border-border-subtle flex-shrink-0" :class="props.collapsed ? 'p-2 flex justify-center' : 'p-3'">
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <button
            type="button"
            class="flex items-center rounded-lg hover:bg-subtle transition-colors cursor-pointer"
            :class="props.collapsed ? 'justify-center h-10 w-10' : 'w-full px-2 py-2'"
            :title="userInfo.username || '账户'"
          >
            <img
              v-if="userInfo.gravatar && !avatarFailed"
              :src="userInfo.gravatar"
              class="w-8 h-8 rounded-full border border-border flex-shrink-0 object-cover"
              alt="avatar"
              @error="avatarFailed = true"
            />
            <div
              v-else
              class="w-8 h-8 rounded-full bg-brand-soft text-brand font-semibold text-sm flex items-center justify-center flex-shrink-0"
            >
              {{ userInitial }}
            </div>

            <template v-if="!props.collapsed">
              <div class="flex-1 min-w-0 ml-2.5 text-left">
                <div class="font-medium text-sm text-foreground truncate">{{ userInfo.username || '用户' }}</div>
                <div v-if="userInfo.email" class="text-xs text-muted-foreground truncate">{{ userInfo.email }}</div>
              </div>
              <EllipsisVertical class="w-4 h-4 text-muted-foreground flex-shrink-0 ml-1" />
            </template>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent :align="props.collapsed ? 'start' : 'end'" side="top" class="w-44">
          <DropdownMenuItem class="cursor-pointer" @select.prevent="cycleThemeMode">
            <Monitor v-if="themeMode === 'system'" class="w-4 h-4 mr-2" />
            <Sun v-else-if="themeMode === 'light'" class="w-4 h-4 mr-2" />
            <Moon v-else class="w-4 h-4 mr-2" />
            <span>主题：{{ themeModeLabel }}</span>
          </DropdownMenuItem>
          <DropdownMenuItem @click="goToProfile" class="cursor-pointer">
            <SettingsIcon class="w-4 h-4 mr-2" />
            设置与账户
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            @click="handleLogout"
            class="cursor-pointer text-rose-600 focus:text-rose-600 dark:text-rose-400 dark:focus:text-rose-400"
          >
            <LogOutIcon class="w-4 h-4 mr-2" />
            退出登录
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>

    <CategoryManageModal v-model:open="categoryManageOpen" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Button } from '@/components/ui/button'
import {
  HomeIcon,
  CalendarCheck,
  EllipsisVertical,
  SettingsIcon,
  LogOutIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Loader2,
  Monitor,
  Sun,
  Moon,
  SlidersHorizontal,
} from 'lucide-vue-next'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { clearLocalInfo, logout, getUserInfo, type User } from '@/api'
import { cleanupPushSubscriptionOnLogout } from '@/composables/useWebPush'
import { useCategories } from '@/composables/useCategories'
import { useLayoutMode } from '@/composables/useLayoutMode'
import { useTheme } from '@/composables/useTheme'
import { getCategoryDotClass } from '@/constants/ui'
import SidebarPomodoro from '@/components/custom/SidebarPomodoro.vue'
import CategoryManageModal from '@/components/custom/CategoryManageModal.vue'

interface Props {
  collapsed?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  collapsed: false,
})

const router = useRouter()
const route = useRoute()
const { toggleSidebar } = useLayoutMode()
const { categories, categoriesLoading, loadCategories, resetCategories } = useCategories()
const { themeMode, themeModeLabel, cycleThemeMode } = useTheme()

const userInfo = ref<User>({})
const avatarFailed = ref(false)
const categoryManageOpen = ref(false)

const userInitial = computed(() => {
  return (userInfo.value.username || 'K').slice(0, 1).toUpperCase()
})

const allActive = computed(() => {
  return route.name === 'PlanMode' && !route.query.categoryId
})

const selectedCategoryId = computed(() => {
  if (route.name !== 'PlanMode' || !route.query.categoryId) return null
  const num = Number(route.query.categoryId)
  return Number.isNaN(num) ? null : num
})

const scheduleActive = computed(() => {
  return route.name === 'ScheduleMode'
})

onMounted(async () => {
  userInfo.value = getUserInfo()
  await loadCategories()
  if (route.name === 'Panel') {
    router.replace({ name: 'PlanMode' })
  }
})

function selectAll() {
  router.push({ name: 'PlanMode' })
}

function selectCategory(id: number) {
  router.push({
    name: 'PlanMode',
    query: { categoryId: String(id) },
  })
}

function selectSchedule() {
  router.push({ name: 'ScheduleMode' })
}

function goToProfile() {
  router.push({ name: 'ProfileMode' })
}

async function handleLogout() {
  try {
    await cleanupPushSubscriptionOnLogout()
    await logout()
  } catch (error) {
    console.error('Logout error:', error)
  } finally {
    clearLocalInfo()
    resetCategories()
    router.replace({ name: 'Auth' })
  }
}
</script>
