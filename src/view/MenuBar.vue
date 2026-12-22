<template>
  <div class="w-full h-full flex flex-col bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
    <!-- 顶部 Logo 与折叠按钮 -->
    <div
      class="h-[56px] flex items-center flex-shrink-0 border-b border-slate-100"
      :class="props.collapsed ? 'justify-center px-2' : 'justify-between px-4'"
    >
      <div v-if="!props.collapsed" class="flex items-center min-w-0">
        <img src="@/assets/logo.png" alt="Logo" class="h-7 w-7 flex-shrink-0" />
        <span class="ml-2 text-xl font-semibold text-slate-900 truncate">Keylime</span>
      </div>
      <Button
        variant="ghost"
        size="icon"
        class="h-8 w-8 text-slate-500 hover:text-slate-900 flex-shrink-0"
        :title="props.collapsed ? '展开侧边栏' : '收起侧边栏'"
        @click="toggleSidebar"
      >
        <PanelLeftOpen v-if="props.collapsed" class="w-4 h-4" />
        <PanelLeftClose v-else class="w-4 h-4" />
      </Button>
    </div>

    <!-- 分类与模式导航 -->
    <div class="flex-1 overflow-y-auto overflow-x-hidden">
      <ul :class="props.collapsed ? 'p-2 space-y-2' : 'p-3 space-y-1.5'">
        <li>
          <Button
            variant="ghost"
            :class="[
              'w-full cursor-pointer hover:bg-slate-100',
              props.collapsed ? 'justify-center px-0 h-10' : 'justify-start h-10 px-3 text-sm',
              allActive ? 'bg-slate-100 text-slate-900 font-medium' : 'text-slate-600',
            ]"
            title="全部计划"
            @click="selectAll"
          >
            <HomeIcon :class="['w-5 h-5 flex-shrink-0', props.collapsed ? '' : 'mr-2.5']" />
            <span v-if="!props.collapsed" class="truncate">全部计划</span>
          </Button>
        </li>

        <li>
          <div class="h-[1px] bg-slate-100 my-2" />
        </li>

        <template v-if="categoriesLoading">
          <li class="flex items-center justify-center py-4">
            <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-slate-400" />
            <span v-if="!props.collapsed" class="ml-2 text-xs text-slate-500">加载中...</span>
          </li>
        </template>
        <template v-else-if="categories.length === 0">
          <li v-if="!props.collapsed" class="text-center py-3">
            <span class="text-xs text-slate-400">暂无分类</span>
          </li>
        </template>
        <template v-else>
          <li v-for="cat in categories" :key="cat.id">
            <Button
              variant="ghost"
              :class="[
                'w-full cursor-pointer hover:bg-slate-100',
                props.collapsed ? 'justify-center px-0 h-10' : 'justify-start h-10 px-3 text-sm',
                selectedCategoryId === cat.id ? 'bg-slate-100 text-slate-900 font-medium' : 'text-slate-600',
              ]"
              :title="cat.name"
              @click="selectCategory(cat.id)"
            >
              <FolderIcon :class="['w-5 h-5 flex-shrink-0', props.collapsed ? '' : 'mr-2.5']" />
              <span v-if="!props.collapsed" class="truncate">{{ cat.name }}</span>
            </Button>
          </li>
        </template>

        <li>
          <div class="h-[1px] bg-slate-100 my-2" />
        </li>

        <li>
          <Button
            variant="ghost"
            :class="[
              'w-full cursor-pointer hover:bg-slate-100',
              props.collapsed ? 'justify-center px-0 h-10' : 'justify-start h-10 px-3 text-sm',
              scheduleActive ? 'bg-slate-100 text-slate-900 font-medium' : 'text-slate-600',
            ]"
            title="日程视图"
            @click="selectSchedule"
          >
            <CalendarCheck :class="['w-5 h-5 flex-shrink-0', props.collapsed ? '' : 'mr-2.5']" />
            <span v-if="!props.collapsed" class="truncate">日程视图</span>
          </Button>
        </li>
      </ul>
    </div>

    <!-- 底部用户信息 -->
    <div class="border-t border-slate-100 flex-shrink-0" :class="props.collapsed ? 'p-2 flex justify-center' : 'p-3'">
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <button
            type="button"
            class="flex items-center rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            :class="props.collapsed ? 'justify-center h-10 w-10' : 'w-full px-2 py-2'"
            :title="userInfo.username || '账户'"
          >
            <img
              v-if="userInfo.gravatar && !avatarFailed"
              :src="userInfo.gravatar"
              class="w-8 h-8 rounded-full border border-slate-200 flex-shrink-0 object-cover"
              alt="avatar"
              @error="avatarFailed = true"
            />
            <div
              v-else
              class="w-8 h-8 rounded-full bg-green-100 text-green-700 font-semibold text-sm flex items-center justify-center flex-shrink-0"
            >
              {{ userInitial }}
            </div>

            <template v-if="!props.collapsed">
              <div class="flex-1 min-w-0 ml-2.5 text-left">
                <div class="font-medium text-sm text-slate-900 truncate">{{ userInfo.username || '用户' }}</div>
                <div v-if="userInfo.email" class="text-xs text-slate-400 truncate">{{ userInfo.email }}</div>
              </div>
              <EllipsisVertical class="w-4 h-4 text-slate-400 flex-shrink-0 ml-1" />
            </template>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent :align="props.collapsed ? 'start' : 'end'" side="top" class="w-40">
          <DropdownMenuItem @click="goToProfile" class="cursor-pointer">
            <SettingsIcon class="w-4 h-4 mr-2" />
            设置与账户
          </DropdownMenuItem>
          <DropdownMenuItem @click="handleLogout" class="cursor-pointer text-red-600 focus:text-red-600">
            <LogOutIcon class="w-4 h-4 mr-2" />
            退出登录
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Button } from '@/components/ui/button'
import {
  FolderIcon,
  HomeIcon,
  CalendarCheck,
  EllipsisVertical,
  SettingsIcon,
  LogOutIcon,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-vue-next'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { clearLocalInfo, logout, getUserInfo, type User } from '@/api'
import { useCategories } from '@/composables/useCategories'
import { useLayoutMode } from '@/composables/useLayoutMode'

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

const userInfo = ref<User>({})
const avatarFailed = ref(false)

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
